+++
title = 'Tasklet 遇到 OOM 怎么办？'
date = 2026-12-30T17:29:39+09:00
draft = false
categories = ['java']
tags = ['spring-batch', 'mybatis']
description = '用 200 万条模拟会员资料实测 MyBatis 全量映射的堆占用，比较 Tasklet 手动分批和 Spring Batch Chunk 的耗时、事务与失败重启。'
+++

会员管理后台有个很普通的需求。每天营业结束后，把会员主档同步到门店使用的会员资料页。有人换了门店，有人换了专属顾问，还有人注销了账号。

这次用来做实验的两张表各有 200 万条记录，其中只有 1,001 位会员的资料需要更新。结果第一条 `UPDATE` 还没发出去，任务就报了 `OutOfMemoryError: Java heap space`。

刚看到代码时，我的注意力也在那个逐条比对、逐条写库的 `for` 循环上。翻过异常栈才发现，MyBatis 还在把查询结果映射成 Java 对象，程序根本没走到循环。

我想弄清楚两件事。每个对象只有 9 个字符串字段，装下 200 万条记录到底要多少内存？如果都改成每批处理 500 条，值得把整个 Tasklet 拆成 Chunk 吗？

## 先算一笔 200 万条记录的内存账

下面是简化后的会员资料。为了省去 getter 和构造方法，我用 Java 的 `record` 表示实体，保留了全部 9 个 `String` 字段。

```java
public record Member(
    String memberNo,
    String storeCode,
    String advisorCode,
    String displayName,
    String inactive,
    String createdAt,
    String createdBy,
    String modifiedAt,
    String modifiedBy
) {}
```

原来的处理分两步。第一个 `for` 循环把目标表里的会员按编号放进 Map，第二个循环遍历来源主档 `incoming`，逐条比对并写库。字段转换和业务判断封装在 `rules` 里。

```java
List<Member> profiles = mapper.allProfiles();
Map<String, Member> byNo = new HashMap<>();
for (Member member : profiles) {
    byNo.put(member.memberNo().trim(), member);
}

for (Map.Entry<String, Change> entry : incoming.entrySet()) {
    String no = entry.getKey();
    Change row = entry.getValue();
    Member member = rules.toMember(row);

    if (byNo.containsKey(no)) {
        Member old = byNo.get(no);
        if (row.closed() || rules.hasChanged(row, old)) {
            mapper.update(member);
        }
    } else if (rules.fullSync() || !row.joinedOn().isBefore(rules.cutoff())) {
        mapper.insert(member);
    }
}
```

查一次 Map 确实便宜。代价在前面，`mapper.allProfiles()` 的返回类型是 `List<Member>`。MyBatis 每映射完一行，就把对象放进结果列表。读到第 200 万行时，第 1 行的对象依然有引用，GC 也不能回收。

我先只测这段代码读取 **目标表** 的开销，暂时不加载来源数据。在 `-Xmx128m` 下，全量查询还没返回就耗尽了堆。为了看清后面的内存变化，我把上限调到 `-Xmx3g`，在每个阶段保留相关引用，触发 Full GC 后读取堆使用量。

| 采样位置 | GC 后已用堆 | 较上一步增加 |
| --- | ---: | ---: |
| 查询前 | 5.1 MiB | — |
| 取得 200 万条记录的 List | 508.5 MiB | 503.4 MiB |
| 保留 List，建好 Map | 587.3 MiB | 78.8 MiB |

这笔开销可以拆成三部分。

- **实体本身。** 在这次开启压缩指针的 64 位 HotSpot 上，一个 `Member` 浅大小为 48 字节。光是 200 万个对象就要约 91.6 MiB，还没计入任何字符串内容。
- **字符串和列表。** 实体里的 9 个字段存放的是引用。姓名、编号、时间等字符串对象及其底层数组也需要空间，`ArrayList` 还要用引用数组保存每一行。字符串长度、编码和重复值的复用情况都会影响结果。
- **Map 的索引。** `byNo.put()` 保存的是已有会员对象的引用。新增的主要开销来自哈希桶数组和每个键值对的节点。以本次 JDK 的普通 `HashMap` 为例，200 万个约 32 字节的节点就占了约 61 MiB，另有约 16 MiB 的桶数组。

如果来源数据也提前装进了另一张大 Map，两个集合还会同时占着堆。把后面的循环改成多线程，或者对已经查完的 List 做 `subList`，都绕不开全量映射时的内存开销。

## 在 Tasklet 里手动分批

把输入缩小到 1,001 条，分批逻辑就很好验证了。前两批各处理 500 条，最后一批只处理 1 条。

要控制堆占用，两边的数据都得分批处理。来源端按需读取会员，目标端只查当前这一批的旧值。这样处理到第 501 条时，前 500 条的比对结果就可以释放了。如果还保留着全量的 `incoming`，只把目标表改成分批查询，来源端的内存开销仍然存在。

下面用 `MemberSource.openAfter(last)` 表示从指定会员编号之后按需读取，空字符串表示从头开始。实验底层用 MyBatis 按编号分段取数。两种写法共用同一份固定快照，会员编号已规范化、唯一且排序稳定。直接对全量 List 调用 `iterator()` 仍然会保留整张列表。

```java
private static final int BATCH_SIZE = 500;

@Override
public RepeatStatus execute(
        StepContribution contribution,
        ChunkContext context) {
    Iterator<Change> input = source.openAfter("");
    List<Change> batch = new ArrayList<>(BATCH_SIZE);

    while (input.hasNext()) {
        batch.add(input.next());

        if (batch.size() == BATCH_SIZE) {
            writeBatch(batch);
            batch.clear();
        }
    }

    if (!batch.isEmpty()) {
        writeBatch(batch);
    }

    return RepeatStatus.FINISHED;
}
```

我会特意给最后那个 `if` 写一个测试。拿 1,000 条数据跑，少了这几行也能通过。换成 1,001 条，最后一位会员就被漏掉了。

`writeBatch` 同步完成这一批的比对和写入，返回后才能安全地清空列表。保留 Tasklet 时，它可以是类里的私有方法。后面改成 Chunk 时，我把这个方法搬进了独立的 Writer，具体实现放在下面。

这种改法保留了原来的事务边界。[TaskletStep](https://docs.spring.io/spring-batch/reference/5.2/step/tasklet.html) 会把每次 `execute()` 调用包在事务里。这里所有批次都在同一次调用中执行。只要写入都参与这个事务，运行时异常向外抛出时就能整轮回滚。

**每处理 500 条清空一次列表，和每 500 条提交一次事务，是两件事。** 如果业务要求整批生效，这段循环很合适。写入量大时，还要关注长事务持有锁的时间和回滚开销。

## 改用 Chunk，把读取和写入分开

换成 [Chunk](https://docs.spring.io/spring-batch/reference/5.2/step/chunk-oriented-processing.html) 后，可以从 Step 配置里直接看出谁来读、凑够多少条提交一次、谁来写。

```java
@Bean
Step syncMembers(
        JobRepository repository,
        PlatformTransactionManager tx,
        MemberReader reader,
        MemberWriter writer) {
    return new StepBuilder("syncMembers", repository)
        .<Change, Change>chunk(500, tx)
        .reader(reader)
        .writer(writer)
        .build();
}
```

Reader 每次交出一条数据。Spring Batch 收集到 500 条，就调用一次 Writer，写入成功后提交事务。读到末尾时，即使只剩一条，也会交给 Writer。

### MemberReader 负责读取和保存进度

```java
@Component
@StepScope
public class MemberReader implements ItemStreamReader<Change> {
    private static final String KEY = "member.last";

    private final MemberSource source;
    private Iterator<Change> input;
    private String last;

    public MemberReader(MemberSource source) {
        this.source = source;
    }

    @Override
    public void open(ExecutionContext context) {
        last = context.getString(KEY, "");
        input = source.openAfter(last);
    }

    @Override
    public Change read() {
        if (!input.hasNext()) {
            return null;
        }

        Change row = input.next();
        last = row.memberNo();
        return row;
    }

    @Override
    public void update(ExecutionContext context) {
        context.putString(KEY, last);
    }

    @Override
    public void close() {
        input = Collections.emptyIterator();
    }
}
```

这里用 [ItemStreamReader](https://docs.spring.io/spring-batch/reference/5.2/readers-and-writers/item-stream.html) 保存进度。`last` 只跟着 `read()` 实际交出的会员编号前进。提交时，框架会把进度持久化，重启时 `open()` 就能从上次成功的位置继续。

举个例子。假设数据源已经预读了 500 条，Step 每 200 条提交一次。第一次提交时应该保存第 200 条的编号。如果记下的是第 500 条，重启时就可能漏掉中间的 300 条。

### MemberWriter 负责比对、新增和更新

把比对逻辑放在 Writer 里有个直接的好处。Writer 拿到整批会员编号，可以一次查回所有旧值。如果在 `ItemProcessor` 里逐条查询，同一批就可能发出 500 次查询。

```java
@Component
public class MemberWriter implements ItemWriter<Change> {
    private final ProfileMapper mapper;
    private final MemberRules rules;

    public MemberWriter(ProfileMapper mapper, MemberRules rules) {
        this.mapper = mapper;
        this.rules = rules;
    }

    @Override
    public void write(Chunk<? extends Change> chunk) {
        writeBatch(chunk.getItems());
    }

    private void writeBatch(List<? extends Change> rows) {
        if (rows.isEmpty()) {
            return;
        }

        List<String> nos = new ArrayList<>(rows.size());
        for (Change row : rows) {
            nos.add(row.memberNo());
        }

        Map<String, Existing> byNo = new HashMap<>();
        for (Existing old : mapper.findByNos(nos)) {
            byNo.put(old.memberNo().trim(), old);
        }

        for (Change row : rows) {
            Existing old = byNo.get(row.memberNo());

            if (old == null) {
                if (rules.fullSync()
                        || !row.joinedOn().isBefore(rules.cutoff())) {
                    mapper.insert(rules.toMember(row));
                }
            } else if (row.closed() || rules.hasChanged(row, old)) {
                mapper.update(rules.toMember(row));
            }
        }

        mapper.flush();
    }
}
```

这里的 `Existing` 只保留会员编号和比对用的四个字段。`MemberRules` 封装同步模式、截止日期、字段比较和实体转换。与原来的循环相比，这里还推迟了 `toMember` 的调用。只有确定要新增或更新时，才创建完整的会员对象和审计字段。

| 目标表中的会员 | 来源资料 | Writer 的处理 |
| --- | --- | --- |
| 不存在 | 全量同步，或入会日期不早于截止日 | 新增，已注销的会员同时标记为停用 |
| 不存在 | 增量同步，且入会日期早于截止日 | 跳过 |
| 已存在 | 已注销 | 更新为停用，沿用原有的注销处理规则 |
| 已存在 | 未注销，门店、顾问、显示名或停用状态有变化 | 更新，保留创建人和创建时间 |
| 已存在 | 未注销，四个字段都没变 | 跳过 |

有个条件很容易在重构时放错位置。**入会日期只影响新增。** 一位五年前入会、今天刚注销的会员，仍要走更新分支。如果在 Reader 里统一过滤掉早于截止日的会员，他的账号就会继续显示为在用。

实验中，MyBatis 使用 `ExecutorType.BATCH`，`mapper.flush()` 是带 `@Flush` 注解的 Mapper 方法，负责执行这一批积攒的 SQL，提交仍由 Spring 管理。批任务专用的 `SqlSessionFactory` 设置了 [`localCacheScope=STATEMENT`](https://mybatis.org/mybatis-3/configuration.html#settings)，避免长事务里的一级缓存一直引用之前的查询结果。

拆完以后，漏读一条就去检查 Reader 保存的位置，会员状态不对就单独测试 Writer 的判断。凑满一批、清空列表和处理最后一批都交给了框架。

## 200 万条数据，实际跑下来差多少

下面保留了原始对照实验的测量结果。实验程序和文中示例用的是同一套批量比对规则。为方便阅读，示例用普通循环构建 Map，把读取封装成迭代器，并将 Chunk 的写入逻辑抽成了独立的 Writer。

测试使用 Java 21、Spring Batch 5.2.2、MyBatis 3.5.19、MyBatis-Spring 3.0.4 和嵌入式 H2 2.3.232 文件数据库。两种方案都是单线程，来源表和目标表各 200 万行，前 1,001 行的显示名发生变化。两边都要读完 4,000 批，最终各更新 1,001 行。

### 分批后的堆占用

两种方案都设置 `-Xmx128m`。在第 1、2,000 和 4,000 批刚建好 Map、尚未把写操作加入队列时，我保留当前批次的引用，触发 Full GC 后采样。

| 方案 | 第 1 批 | 第 2,000 批 | 第 4,000 批 |
| --- | ---: | ---: | ---: |
| 手动分批 Tasklet | 14.1 MiB | 12.7 MiB | 13.1 MiB |
| Chunk | 17.0 MiB | 9.6 MiB | 9.6 MiB |

全量读取建好 Map 时约 **587 MiB**，分批后的这几个采样点约 **10～17 MiB**。这些数字包含 Spring、MyBatis 和同一 JVM 里的 H2 缓存，反映的是 GC 后仍在用的堆。运行中分配临时对象时，实际峰值还会更高。

为了单独测量业务对象的大小，我取出同样三批数据，用 Java Instrumentation 逐个统计来源列表、编号列表和旧值 Map 能引用到的对象，共享对象只算一次。每批 500 条，合计约 **259～266 KiB**。这个数字只涵盖这三组数据，不包含框架、数据库缓存和待执行的写操作。

这也是分批处理能控制内存的原因。每批处理完，上一批的来源数据、比对结果和待写参数就可以释放。即使一共读了 200 万条，同时需要保留的业务数据也只有一批左右。如果把所有变更又追加到一个全局 List 里，仍然可能 OOM。

### 执行时间

计时单独跑，关闭主动触发 GC 的采样。每次用相同的数据库初始副本和一个新 JVM，从启动 Job 到执行结束计时。

| 方案 | 第一次 | 第二次 | 第三次 | 中位数 |
| --- | ---: | ---: | ---: | ---: |
| 手动分批 Tasklet | 25.49 秒 | 28.64 秒 | 25.76 秒 | 25.76 秒 |
| Chunk | 27.68 秒 | 31.54 秒 | 31.47 秒 | 31.47 秒 |

本来我以为两种写法的耗时会很接近。实测两者都在半分钟左右，但 Chunk 的中位耗时多了约 **5.7 秒**，比手动分批长约 **22%**。Chunk 每批都要提交事务、保存进度。只跑三次，还不足以把这几秒的差距全部归到某一个环节。

两种方案使用相同的读取、比对和写入逻辑。这个实验以读取为主，只有约 0.05% 的记录发生变化。换成远程数据库，或者需要更新几十万条记录时，网络往返、提交次数和锁等待都可能改变结果。

### 在第 1,001 条上故意失败

我又把来源范围缩到前 1,001 条，第三批只剩最后一位会员。在批量 SQL 已经 flush、事务还没提交时抛出 `IllegalStateException`，再用相同的作业参数重启。

| 观察项 | 手动分批 Tasklet | Chunk |
| --- | --- | --- |
| 失败后已更新 | 0 条 | 1,000 条 |
| 重启后第一条 | 第 1 条 | 第 1,001 条 |
| 重新读取 | 1,001 条 | 1 条 |
| 最终已更新 | 1,001 条 | 1,001 条 |

实验里，业务写入和持久化的 `JobRepository` 使用同一数据源和事务管理器，重启的是同一个 `JobInstance`，输入快照也没有改变。前两个 Chunk 提交时，读取进度跟着持久化了。手动分批的 Tasklet 没有持久化读取位置，重启时从头开始。

## 我会选哪一种

以这个允许分批生效、每天运行的会员同步任务为例，我会这样打分。星级反映我的选型偏好，综合推荐里我更看重日常维护和故障恢复。

| 评价维度 | 手动分批 Tasklet | Chunk |
| --- | --- | --- |
| 控制堆占用 | ★★★★★ | ★★★★★ |
| 本次同步速度 | ★★★★★ | ★★★★☆ |
| 改动范围小 | ★★★★★ | ★★★☆☆ |
| 流程可读性 | ★★★★☆ | ★★★★★ |
| 失败后续跑 | ★★☆☆☆ | ★★★★★ |
| **综合推荐** | **★★★★☆** | **★★★★★** |

如果会员资料必须整批生效，失败时一条都不能留下，我会保留这个手动分批的 Tasklet。它解决了全量映射的内存问题，也保留了原来的回滚语义。

对于允许分批提交的长期任务，**我更倾向于 Chunk**。两种写法都要重新验证新增、变更、注销和恢复。既然这部分测试都要做，我愿意多写一个 Reader，再补上失败重启测试。以后有一天，任务跑到第 3,999 批才出错，前面已经做完的工作就可以保留下来。
