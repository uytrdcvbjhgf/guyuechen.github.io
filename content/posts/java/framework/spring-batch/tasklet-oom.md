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

原来的 `MemberTasklet` 里有两张 Map。`incoming` 是今天收到的会员主档，`byNo` 是从目标表查出来的旧资料。两边都用会员编号做键。

下文的业务类都放在同一个包里，省略包名和已有的 MyBatis 映射。`Change` 表示一条来源记录，`MemberRules` 封装字段转换和业务判断。先记住 `ProfileMapper` 的两个方法。

| 方法 | 返回值 | 用途 |
| --- | --- | --- |
| `loadIncoming()` | `Map<String, Change>` | 按会员编号整理今天收到的资料 |
| `allProfiles()` | `List<Member>` | 读取目标表里的所有会员 |

```java
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.batch.core.StepContribution;
import org.springframework.batch.core.scope.context.ChunkContext;
import org.springframework.batch.core.step.tasklet.Tasklet;
import org.springframework.batch.repeat.RepeatStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class MemberTasklet implements Tasklet {
    private final ProfileMapper mapper;
    private final MemberRules rules;

    @Autowired
    public MemberTasklet(ProfileMapper mapper, MemberRules rules) {
        this.mapper = mapper;
        this.rules = rules;
    }

    @Override
    public RepeatStatus execute(
            StepContribution contribution,
            ChunkContext context) {
        Map<String, Change> incoming = mapper.loadIncoming();

        // 先把目标表里的会员全部读出来
        List<Member> profiles = mapper.allProfiles();
        Map<String, Member> byNo = new HashMap<>();
        for (Member member : profiles) {
            byNo.put(member.memberNo().trim(), member);
        }

        // 再逐条比对来源资料
        for (Map.Entry<String, Change> entry : incoming.entrySet()) {
            String no = entry.getKey();
            Change row = entry.getValue();
            Member member = rules.toMember(row);

            if (byNo.containsKey(no)) {
                Member old = byNo.get(no);
                if (row.closed() || rules.hasChanged(row, old)) {
                    mapper.update(member);
                }
            } else if (rules.fullSync()
                    || !row.joinedOn().isBefore(rules.cutoff())) {
                mapper.insert(member);
            }
        }

        return RepeatStatus.FINISHED;
    }
}
```

查一次 Map 确实便宜。代价在前面，`mapper.allProfiles()` 的返回类型是 `List<Member>`。MyBatis 每映射完一行，就把对象放进结果列表。读到第 200 万行时，第 1 行的对象依然有引用，GC 也不能回收。

我先跳过 `loadIncoming()`，单独测量 **目标表** 的读取开销。在 `-Xmx128m` 下，`mapper.allProfiles()` 还没返回就耗尽了堆。我把上限调到 `-Xmx3g`，在每个阶段保留相关引用，触发 Full GC 后读取堆使用量。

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

先假设今天收到的主档只有 1,001 条，目标表却有 200 万条。改动最少的办法，就是保留 `mapper.loadIncoming()` 和原来的 `incoming.entrySet()` 循环，删掉 `mapper.allProfiles()`。

以前进入循环之前，200 万位会员的旧资料就得全部准备好。现在循环每收集 500 位会员，才去查这 500 个编号对应的旧资料。最后剩下的 1 条单独处理。

### 保留原来的循环

还是改原来的 `MemberTasklet.java`，Step 配置和构造器都保持不变。顺着原来的 `for` 循环往下看，改动集中在三个地方。

- `execute()` 每收集 500 条记录，调用一次 `processBatch()`。
- `loadExisting()` 通过新增的 `mapper.findByNos(nos)` 只取当前这批会员的旧资料。
- `saveMember()` 保留原来循环里的新增和更新条件。

```java
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.batch.core.StepContribution;
import org.springframework.batch.core.scope.context.ChunkContext;
import org.springframework.batch.core.step.tasklet.Tasklet;
import org.springframework.batch.repeat.RepeatStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class MemberTasklet implements Tasklet {
    private static final int BATCH_SIZE = 500;

    private final ProfileMapper mapper;
    private final MemberRules rules;

    @Autowired
    public MemberTasklet(ProfileMapper mapper, MemberRules rules) {
        this.mapper = mapper;
        this.rules = rules;
    }

    @Override
    public RepeatStatus execute(
            StepContribution contribution,
            ChunkContext context) {
        Map<String, Change> incoming = mapper.loadIncoming();
        List<Change> batch = new ArrayList<>(BATCH_SIZE);

        for (Map.Entry<String, Change> entry : incoming.entrySet()) {
            batch.add(entry.getValue());

            if (batch.size() == BATCH_SIZE) {
                processBatch(batch);
                batch.clear();
            }
        }

        // 最后不足 500 条的部分也要处理
        if (!batch.isEmpty()) {
            processBatch(batch);
        }

        return RepeatStatus.FINISHED;
    }

    private void processBatch(List<Change> batch) {
        Map<String, Existing> byNo = loadExisting(batch);

        for (Change row : batch) {
            Existing old = byNo.get(row.memberNo());
            saveMember(row, old);
        }

        mapper.flush();
    }

    private Map<String, Existing> loadExisting(List<Change> batch) {
        List<String> nos = new ArrayList<>(batch.size());
        for (Change row : batch) {
            nos.add(row.memberNo());
        }

        Map<String, Existing> byNo = new HashMap<>();
        for (Existing old : mapper.findByNos(nos)) {
            byNo.put(old.memberNo().trim(), old);
        }
        return byNo;
    }

    private void saveMember(Change row, Existing old) {
        if (old == null) {
            if (rules.fullSync()
                    || !row.joinedOn().isBefore(rules.cutoff())) {
                mapper.insert(rules.toMember(row));
            }
        } else if (row.closed() || rules.hasChanged(row, old)) {
            mapper.update(rules.toMember(row));
        }
    }
}
```

这里假设会员编号已经统一格式，`entry.getKey()` 和 `row.memberNo()` 相同。`Existing` 只带回编号、门店、顾问、显示名和停用状态。`rules.hasChanged()` 比较后四项。确定需要写库时，再调用 `rules.toMember()` 创建完整的会员对象。

以刚才的 1,001 条为例，`processBatch()` 会收到三次调用。

| 循环走到哪里 | 本次传给 `processBatch()` 的记录 | 返回后做什么 |
| --- | ---: | --- |
| 第 500 条 | 500 条 | 清空 `batch`，继续收集 |
| 第 1,000 条 | 500 条 | 清空 `batch`，继续收集 |
| 循环结束 | 1 条 | 处理完毕，返回 `FINISHED` |

拿 1,000 条数据做测试，很容易把最后那个 `if` 漏掉。我会再补一个 1,001 条的用例，明确检查最后一位会员有没有被写入。

### 如果来源主档也有 200 万条呢？

要注意 `batch.clear()` 清掉的是这 500 条引用。**原来的 `incoming` 还在。** 上面的最小改动解决了目标表全量加载的问题，适合来源数据能放进内存的场景。

如果来源也有 200 万条，可以让 Mapper 每次直接返回一批来源记录。下面只替换同一个类里的 `execute()`，三个私有方法继续复用。

```java
import java.util.List;

import org.springframework.batch.core.StepContribution;
import org.springframework.batch.core.scope.context.ChunkContext;
import org.springframework.batch.core.step.tasklet.Tasklet;
import org.springframework.batch.repeat.RepeatStatus;
import org.springframework.stereotype.Component;

@Component
public class MemberTasklet implements Tasklet {
    // ... 保留原来的字段、构造器和三个私有方法

    @Override
    public RepeatStatus execute(
            StepContribution contribution,
            ChunkContext context) {
        String lastNo = "";

        while (true) {
            List<Change> batch = mapper.readNext(lastNo, BATCH_SIZE);
            if (batch.isEmpty()) {
                return RepeatStatus.FINISHED;
            }

            processBatch(batch);
            lastNo = batch.get(batch.size() - 1).memberNo();
        }
    }
}
```

`readNext(lastNo, 500)` 是这里约定的 MyBatis 方法。第一次传空字符串，从头取最多 500 条。假如这批最后一位会员的编号是 `00000500`，下次就从大于这个编号的第一条开始。读不到数据时返回空列表。整个任务使用同一份固定的主档，会员编号唯一且顺序稳定。

**每批处理 500 条，和每批提交一次事务，是两件事。** [TaskletStep](https://docs.spring.io/spring-batch/reference/5.2/step/tasklet.html) 会把一次 `execute()` 调用包在事务里。这两个写法都在一次调用里处理完全部数据。只要写入都参与这个事务，运行时异常向外抛出时就能整轮回滚。

## 改用 Chunk，把读取和写入分开

手动分批时，`execute()` 要自己管理每批数据的读取和处理。换成 [Chunk](https://docs.spring.io/spring-batch/reference/5.2/step/chunk-oriented-processing.html) 后，把这部分交给 Spring Batch。原来的逻辑可以按下面的方式搬过去。

| 原来在 Tasklet 里的代码 | 改用 Chunk 后放在哪里 |
| --- | --- |
| 从主档取数据，记住读到了哪位会员 | `MemberReader` |
| 凑满 500 条，处理最后不足 500 条的部分 | `Step` 的 `chunk(500, tx)` |
| 查旧值、判断新增或更新、执行批量写入 | `MemberWriter` |

### Spring 怎么把 Reader 和 Writer 接到 Step 上？

先看 `MemberJobConfig.java`。假设项目已经启用 Spring Batch，MyBatis 的 `ProfileMapper` 和已有的 `MemberRules` 都是 Spring Bean，下面三个类也在组件扫描范围内。

```java
import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
public class MemberJobConfig {
    private final MemberReader reader;
    private final MemberWriter writer;

    @Autowired
    public MemberJobConfig(MemberReader reader, MemberWriter writer) {
        this.reader = reader;
        this.writer = writer;
    }

    @Bean
    public Step syncMembers(
            JobRepository repository,
            PlatformTransactionManager tx) {
        return new StepBuilder("syncMembers", repository)
            .<Change, Change>chunk(500, tx)
            .reader(reader)
            .writer(writer)
            .build();
    }

    @Bean
    public Job memberJob(
            JobRepository repository,
            @Qualifier("syncMembers") Step step) {
        return new JobBuilder("memberJob", repository)
            .start(step)
            .build();
    }
}
```

Spring 扫描到下面两个类的 `@Component`，注册 `MemberReader` 和 `MemberWriter`。创建 `MemberJobConfig` 时，它会调用标有 `@Autowired` 的构造器，把这两个 Bean 传进来。`.reader(reader)` 和 `.writer(writer)` 再把它们交给同一个 Step。

这里特意写出了 `@Autowired`。一个类只有一个构造器时，Spring 也能自动注入。`@Bean` 方法上的 `repository`、`tx` 和 `step` 参数同样由容器提供。已有 Job 的项目可以沿用原来的 Job，只替换对应的 Step。

### MemberReader 负责读取和保存进度

下面是 `MemberReader.java`。它继续调用 Tasklet 用过的 `mapper.readNext()`。区别在于，Tasklet 直接把一批交给 `processBatch()`，Reader 则在每次 `read()` 时只交出一位会员。

```java
import java.util.List;

import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.item.ExecutionContext;
import org.springframework.batch.item.ItemStreamReader;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
@StepScope
public class MemberReader implements ItemStreamReader<Change> {
    private static final int READ_SIZE = 500;
    private static final String KEY = "member.lastNo";

    private final ProfileMapper mapper;
    private List<Change> buffer = List.of();
    private int index;
    private String lastNo;

    @Autowired
    public MemberReader(ProfileMapper mapper) {
        this.mapper = mapper;
    }

    @Override
    public void open(ExecutionContext context) {
        lastNo = context.getString(KEY, "");
        buffer = List.of();
        index = 0;
    }

    @Override
    public Change read() {
        if (index == buffer.size()) {
            buffer = mapper.readNext(lastNo, READ_SIZE);
            index = 0;
            if (buffer.isEmpty()) {
                return null;
            }
        }

        Change row = buffer.get(index);
        index++;
        lastNo = row.memberNo();
        return row;
    }

    @Override
    public void update(ExecutionContext context) {
        context.putString(KEY, lastNo);
    }

    @Override
    public void close() {
        buffer = List.of();
    }
}
```

`buffer` 存当前取回的一批资料，`index` 指向下一条要交出的记录。`read()` 返回 `null` 时，Spring Batch 就知道输入已经读完。

Reader 有自己的读取位置，所以加了 `@StepScope`。配置类里拿到的是代理，实际 Reader 实例按每次 Step 执行创建。通过 [ItemStreamReader](https://docs.spring.io/spring-batch/reference/5.2/readers-and-writers/item-stream.html) 的 `update()` 和 `open()`，框架能在提交时保存位置，重启时再恢复。

这里的两个 500 可以不同。假如 Reader 一次取回 500 条，Step 每 200 条提交一次，第一次提交时就应该保存第 200 条的编号。如果提前记下第 500 条，重启时可能漏掉中间的 300 条。

### MemberWriter 负责比对、新增和更新

最后看 `MemberWriter.java`。`write()` 接到的 `chunk.getItems()` 就相当于原来传给 `processBatch()` 的列表。旧值查询和新增、更新的判断都可以沿用。

```java
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.batch.item.Chunk;
import org.springframework.batch.item.ItemWriter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class MemberWriter implements ItemWriter<Change> {
    private final ProfileMapper mapper;
    private final MemberRules rules;

    @Autowired
    public MemberWriter(ProfileMapper mapper, MemberRules rules) {
        this.mapper = mapper;
        this.rules = rules;
    }

    @Override
    public void write(Chunk<? extends Change> chunk) {
        if (chunk.isEmpty()) {
            return;
        }

        Map<String, Existing> byNo = loadExisting(chunk.getItems());

        for (Change row : chunk) {
            Existing old = byNo.get(row.memberNo());
            saveMember(row, old);
        }

        mapper.flush();
    }

    private Map<String, Existing> loadExisting(List<? extends Change> batch) {
        List<String> nos = new ArrayList<>(batch.size());
        for (Change row : batch) {
            nos.add(row.memberNo());
        }

        Map<String, Existing> byNo = new HashMap<>();
        for (Existing old : mapper.findByNos(nos)) {
            byNo.put(old.memberNo().trim(), old);
        }
        return byNo;
    }

    private void saveMember(Change row, Existing old) {
        if (old == null) {
            if (rules.fullSync()
                    || !row.joinedOn().isBefore(rules.cutoff())) {
                mapper.insert(rules.toMember(row));
            }
        } else if (row.closed() || rules.hasChanged(row, old)) {
            mapper.update(rules.toMember(row));
        }
    }
}
```

我把查旧值的动作留在 Writer 里，因为它已经拿到了整批会员编号，一次就能查全。如果放到 `ItemProcessor` 里逐条查，同一批就可能发出 500 次查询。Writer 的 `byNo` 是局部变量，写完这一批就不再持有它，也不需要像 Reader 那样保存进度。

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

**表里的 Tasklet 使用了来源也分批读取的写法。** 如果保留最初的 `mapper.loadIncoming()`，堆里还会保留整个来源 Map，不能直接套用下面的堆占用数据。

以下是原始对照实验的测量结果。实验使用相同的批量比对逻辑，直接在测试程序中组装 Step。上面的示例补全了 Spring 注入和类结构，便于对照已有项目。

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
