+++
title = 'Spring Batch Tasklet 遇到 OOM 怎么办？'
date = 2026-12-30T17:29:39+09:00
draft = false
categories = ['java']
tags = ['spring-batch', 'mybatis']
description = '用 200 万条模拟会员资料实测 MyBatis 全量映射的堆占用，比较 Tasklet 手动分页和 Spring Batch Chunk 的耗时、事务与失败重启。'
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

原来为了快速判断会员是否存在，先把目标表查出来，按会员编号建一张 Map。这样遍历来源数据时，每条都能直接查到旧值。

```java
List<Member> profiles = mapper.allProfiles();

Map<String, Member> byNo = profiles.stream()
    .collect(Collectors.toMap(
        member -> member.memberNo().trim(),
        Function.identity(),
        (first, last) -> last
    ));

for (Change row : incoming) {
    Member old = byNo.get(row.memberNo());
    applyChange(row, old);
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
- **Map 的索引。** `Function.identity()` 复用了已有的会员对象。新增的主要开销来自哈希桶数组和每个键值对的节点。以本次 JDK 的普通 `HashMap` 为例，200 万个约 32 字节的节点就占了约 61 MiB，另有约 16 MiB 的桶数组。

如果来源数据也提前装进了另一张大 Map，两个集合还会同时占着堆。把后面的循环改成多线程，或者对已经查完的 List 做 `subList`，都绕不开全量映射时的内存开销。

## 把 500 条的限制放进 MyBatis 查询

会员资料页上有个很好的线索。判断资料是否需要更新，只关心门店、顾问、显示名和停用状态。创建时间、创建人、修改时间、修改人这四列，只有最终写库时才用得上。

我把两种方案的查询和比对逻辑做成完全相同的实现。先从主档按编号取 500 条，再拿这批编号去目标表查旧值。下面是 Mapper 接口节选。

```java
public interface ProfileMapper {
    List<Change> nextPage(
        @Param("after") String after,
        @Param("size") int size
    );

    List<Existing> findByNos(@Param("nos") List<String> nos);

    void insert(Member member);

    void update(Member member);

    @Flush
    List<BatchResult> flush();
}
```

对应的 Mapper XML 如下。`Change` 和 `Existing` 是在 MyBatis 中注册的类型别名，构造参数与查询列顺序一致，示例使用 H2 的分页语法。

```xml
<select id="nextPage" resultType="Change">
    SELECT member_no,
           store_code,
           advisor_code,
           display_name,
           closed,
           joined_on
    FROM member_feed
    WHERE member_no &gt; #{after}
    ORDER BY member_no
    LIMIT #{size}
</select>

<select id="findByNos" resultType="Existing">
    SELECT member_no,
           store_code,
           advisor_code,
           display_name,
           inactive
    FROM member_profile
    WHERE member_no IN
    <foreach collection="nos" item="no"
             open="(" separator="," close=")">
        #{no}
    </foreach>
</select>
```

这里有几个前提。输入是固定快照，会员编号是补齐到 8 位的数字字符串，在两张表中都已规范化、唯一且有索引。读完 `00000500`，下次就从大于它的第一个编号继续。两种方案都沿用已有表结构。

原来的 `trim()` 和重复时保留最后一条值得专门检查。如果真实数据中 `"123"` 和 `"123 "` 代表同一位会员，要先确认数据库的匹配规则和重复记录的取舍顺序，否则分页可能改变同步结果。

### 一批只查一次旧值

```java
public void syncPage(List<? extends Change> rows) {
    if (rows.isEmpty()) {
        return;
    }

    List<String> nos = rows.stream()
        .map(Change::memberNo)
        .toList();

    Map<String, Existing> byNo = mapper.findByNos(nos).stream()
        .collect(Collectors.toMap(
            Existing::memberNo,
            Function.identity()
        ));

    for (Change row : rows) {
        Existing old = byNo.get(row.memberNo());

        if (old == null) {
            if (fullSync || !row.joinedOn().isBefore(cutoff)) {
                mapper.insert(toMember(row));
            }
        } else if (row.closed() || hasChanged(row, old)) {
            mapper.update(toMember(row));
        }
    }

    mapper.flush();
}
```

为了突出数据怎么读、怎么写，这里省略了字段赋值和写入 SQL。`toMember` 根据注销状态设置停用标志，`hasChanged` 比较前面提到的四列。只有确实需要写库时才生成完整的 `Member` 和审计信息，更新时保留原来的创建人和创建时间。

这里保留了原来的注销规则。只要来源标记为已注销，已有记录就会再更新一次。历史注销会员很多时，这部分写入值得单独统计。

有个业务条件容易在优化时被改掉。入会日期只用来判断是否新增。假如为了少查几行，直接在来源 SQL 里加上 `joined_on >= #{cutoff}`，一位五年前入会、今天注销的会员就会被漏掉。

### 别让上一页留在 MyBatis 会话里

如果从第 4 批起，所有会员资料都没有变化，会发生什么？查询照常执行，却再也没有 `UPDATE` 来清理一级缓存。这个例子里，剩下的 3,997 批恰好都是这种情况。

MyBatis 默认的 [一级缓存范围](https://mybatis.org/mybatis-3/configuration.html#settings) 是 `SESSION`。同一个事务里复用同一个 `SqlSession`，每页的查询参数又不同，旧页就可能被缓存一直引用。尤其是一次 `execute()` 处理所有页的长事务，即使每页的 Java 方法已经返回，堆占用仍有可能随着页数增长。

我把这个批任务专用的 `SqlSessionFactory` 配置为 `localCacheScope=STATEMENT`，让本地缓存只服务于当前语句。查询和写入使用同一个 [批处理 SqlSessionTemplate](https://mybatis.org/spring/sqlsession.html)。

```java
@Bean
ProfileMapper profileMapper(
        @Qualifier("batchSqlSessionFactory") SqlSessionFactory factory) {
    SqlSessionTemplate session = new SqlSessionTemplate(
        factory,
        ExecutorType.BATCH
    );
    return session.getMapper(ProfileMapper.class);
}
```

这个 Mapper 只注册一次，避免包扫描再给它绑定默认执行器。每批末尾调用带 `@Flush` 的 `mapper.flush()`，把积攒的写操作发给数据库。它不会替你清理只读页的一级缓存。**flush 执行批量 SQL，事务何时提交仍由 Spring 决定。**

## 保留 Tasklet，在 execute 里手动分页

改动最少的做法，是保留现有 Step 和 Tasklet，把原来的全量查询换成下面这个循环。`syncPage` 可以直接作为 Tasklet 的私有方法。

```java
private static final int PAGE_SIZE = 500;

@Override
public RepeatStatus execute(
        StepContribution contribution,
        ChunkContext context) {
    String last = "";

    while (true) {
        List<Change> page = mapper.nextPage(last, PAGE_SIZE);
        if (page.isEmpty()) {
            return RepeatStatus.FINISHED;
        }

        syncPage(page);
        last = page.get(page.size() - 1).memberNo();
    }
}
```

这段代码的优点是很容易跟踪。打一个断点，就能看到读到了哪个会员、这一页有哪些变更。除了 Mapper 的调整，分页和比对逻辑可以留在原来的类里。

这里还保留了原来的事务边界。[TaskletStep](https://docs.spring.io/spring-batch/reference/5.2/step/tasklet.html) 对每次 `execute()` 调用开启事务。上面的 4,000 页都在同一次调用里处理。只要写入都参与这个事务，异常向外抛出时就能整轮回滚。

这对要求整批生效的业务很有价值。代价是事务要一直保持到最后一页，写入量大时还得关注锁的持有时间和数据库的回滚开销。

## 改用 Chunk，让 Step 说明处理流程

换成 [Chunk](https://docs.spring.io/spring-batch/reference/5.2/step/chunk-oriented-processing.html) 后，我希望维护这段代码的人先看到下面这几行。

```java
@Bean
Step syncMembers(
        JobRepository repository,
        PlatformTransactionManager tx,
        MemberReader reader,
        MemberSync sync) {
    return new StepBuilder("syncMembers", repository)
        .<Change, Change>chunk(500, tx)
        .reader(reader)
        .writer(chunk -> sync.syncPage(chunk.getItems()))
        .build();
}
```

Reader 提供会员资料，Step 每收集 500 条就把它们交给 Writer，成功后提交事务。最后只剩一条，也会正常写出。

我把 `syncPage` 移到了 `MemberSync` 中，保留批量查询旧值的写法。如果把这一步放进逐条执行的 `ItemProcessor`，每条都查一次目标表，500 条就要发 500 次查询。Writer 拿到的是整批编号，只需查一次。

### 重启时，Reader 怎么知道从哪里继续？

为了让两种方案执行同样的分页 SQL，我用 [ItemStreamReader](https://docs.spring.io/spring-batch/reference/5.2/readers-and-writers/item-stream.html) 包了一层前面的 MyBatis Mapper。下面的 Reader 按 Step 创建实例，供单线程 Step 使用。

```java
@Component
@StepScope
public class MemberReader implements ItemStreamReader<Change> {
    private static final int PAGE_SIZE = 500;
    private static final String KEY = "member.last";

    private final ProfileMapper mapper;
    private Iterator<Change> page;
    private String last;

    public MemberReader(ProfileMapper mapper) {
        this.mapper = mapper;
    }

    @Override
    public void open(ExecutionContext context) {
        last = context.getString(KEY, "");
        page = Collections.emptyIterator();
    }

    @Override
    public Change read() {
        if (!page.hasNext()) {
            page = mapper.nextPage(last, PAGE_SIZE).iterator();
            if (!page.hasNext()) {
                return null;
            }
        }

        Change row = page.next();
        last = row.memberNo();
        return row;
    }

    @Override
    public void update(ExecutionContext context) {
        context.putString(KEY, last);
    }

    @Override
    public void close() {
        page = Collections.emptyIterator();
    }
}
```

这里有两个 500。`PAGE_SIZE` 决定一次从数据库取多少行，`chunk(500, tx)` 决定通常读多少条就提交一次。两者可以设成不同的值。

比如 Reader 一次查出 500 条，Step 每 200 条提交一次。第一次提交时，应该保存第 200 条的编号。如果刚查完就记下第 500 条的编号，此时任务失败，重启就可能跳过 300 条。所以 `last` 只在 `read()` 交出一条记录时才前进。

这样拆完，代码总行数确实增加了。好处是排查漏读可以直接看 Reader，排查会员状态不一致可以只测 `MemberSync`，想知道一次提交多少条就看 Step 配置。

## 200 万条数据，实际跑下来差多少

测试使用 Java 21、Spring Batch 5.2.2、MyBatis 3.5.19、MyBatis-Spring 3.0.4 和嵌入式 H2 2.3.232 文件数据库。两种方案都是单线程，来源表和目标表各 200 万行，前 1,001 行的显示名发生变化。两边都要读完 4,000 批，最终各更新 1,001 行。

### 分页后的堆占用

两种方案都设置 `-Xmx128m`。在第 1、2,000 和 4,000 批刚建好 Map、尚未把写操作加入队列时，我保留当前页的引用，触发 Full GC 后采样。

| 方案 | 第 1 批 | 第 2,000 批 | 第 4,000 批 |
| --- | ---: | ---: | ---: |
| 手动分页 Tasklet | 14.1 MiB | 12.7 MiB | 13.1 MiB |
| Chunk | 17.0 MiB | 9.6 MiB | 9.6 MiB |

全量读取建好 Map 时约 **587 MiB**，分页后的这几个采样点约 **10～17 MiB**。这些数字包含 Spring、MyBatis 和同一 JVM 里的 H2 缓存，反映的是 GC 后仍在用的堆。运行中分配临时对象时，实际峰值还会更高。

单独看一页的业务数据，又是另一笔账。我取出同样三页，用 Java Instrumentation 逐个统计来源列表、编号列表和旧值 Map 能引用到的对象，共享对象只算一次。每页 500 条，合计约 **259～266 KiB**。这个数字只涵盖这三组数据，不包含框架、数据库缓存和待执行的写操作。

这也是分批处理能控制内存的原因。每批处理完，上一批的来源数据、比对结果和待写参数就可以释放。即使一共读了 200 万条，同时需要保留的业务数据也只有一批左右。如果把所有变更又追加到一个全局 List 里，仍然可能 OOM。

### 执行时间

计时单独跑，关闭主动触发 GC 的采样。每次用相同的数据库初始副本和一个新 JVM，从启动 Job 到执行结束计时。

| 方案 | 第一次 | 第二次 | 第三次 | 中位数 |
| --- | ---: | ---: | ---: | ---: |
| 手动分页 Tasklet | 25.49 秒 | 28.64 秒 | 25.76 秒 | 25.76 秒 |
| Chunk | 27.68 秒 | 31.54 秒 | 31.47 秒 | 31.47 秒 |

本来我以为两种写法的耗时会很接近。实测两者都在半分钟左右，但 Chunk 的中位耗时多了约 **5.7 秒**，比手动分页长约 **22%**。Chunk 每批都要提交事务、保存进度。只跑三次，还不足以把这几秒的差距全部归到某一个环节。

两种方案都执行了相同的分页查询、批量比对和写入。这个实验以读取为主，只有约 0.05% 的记录发生变化。换成远程数据库，或者需要更新几十万条记录时，网络往返、提交次数和锁等待都可能改变结果。

### 在第 1,001 条上故意失败

我又把来源范围缩到前 1,001 条，第三批只剩最后一位会员。在批量 SQL 已经 flush、事务还没提交时抛出 `IllegalStateException`，再用相同的作业参数重启。

| 观察项 | 手动分页 Tasklet | Chunk |
| --- | --- | --- |
| 失败后已更新 | 0 条 | 1,000 条 |
| 重启后第一条 | 第 1 条 | 第 1,001 条 |
| 重新读取 | 1,001 条 | 1 条 |
| 最终已更新 | 1,001 条 | 1,001 条 |

实验里，业务写入和持久化的 `JobRepository` 使用同一数据源和事务管理器，重启的是同一个 `JobInstance`，输入快照也没有改变。前两个 Chunk 提交时，读取进度跟着持久化了。Tasklet 的 `last` 只存在于局部变量里，重启自然要从头开始。

## 我会选哪一种

以这个允许分批生效、每天运行的会员同步任务为例，我会这样打分。星级反映我的选型偏好，综合推荐里我更看重日常维护和故障恢复。

| 评价维度 | 手动分页 Tasklet | Chunk |
| --- | --- | --- |
| 控制堆占用 | ★★★★★ | ★★★★★ |
| 本次同步速度 | ★★★★★ | ★★★★☆ |
| 改动范围小 | ★★★★★ | ★★★☆☆ |
| 流程可读性 | ★★★★☆ | ★★★★★ |
| 失败后续跑 | ★★☆☆☆ | ★★★★★ |
| **综合推荐** | **★★★★☆** | **★★★★★** |

如果会员资料必须整批生效，失败时一条都不能留下，我会保留这个手动分页的 Tasklet。它解决了全量映射的内存问题，也保留了原来的回滚语义。

对于允许分批提交的长期任务，**我更倾向于 Chunk**。两种写法都要重新验证新增、变更、注销和恢复。既然这部分测试都要做，我愿意多写一个 Reader，再补上失败重启测试。以后有一天，任务跑到第 3,999 批才出错，前面已经做完的工作就可以保留下来。
