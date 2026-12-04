+++
title = 'Perl：从语言机制到简易批处理实现'
date = 2026-12-04T08:30:27+09:00
draft = false
categories = ['automation']
tags = ['perl', 'automation']
description = '从 Perl 与 Raku 的历史、ksh 调用链和 Spring Batch 选型比较出发，学习旧脚本的阅读调试、核心语法及可运行的简易批处理。'
+++

在一些 UNIX 项目里，批处理的入口是一份 `.ksh` 文件：它准备路径、调用 `.pl` 子脚本处理数据，然后读取退出码。返回 `0` 就继续，返回非零值就记录日志并终止。Perl 子脚本可能只负责文件整形、字段校验，或者调用接口发送短信、邮件。

这样的程序链并不复杂，却会引出两个值得理解的问题：**当初为什么要在 shell 中调用 Perl？现在新建批处理时，为什么团队又可能优先选择 Spring Batch？**

先从 Perl 的历史和语言关系讲起，再比较不同的批处理实现方式，随后沿着 `.ksh → .pl → 退出码` 阅读和调试代码。后半部分再进入 Perl 5 语法及完整示例，便于把语法放回实际使用场景中理解。

## Perl 的发展历程：Perl 5 与原 Perl 6 是什么关系

### 从早期版本到两条独立发展的语言路线

| 时间 | 发生了什么 | 阅读资料时怎样理解 |
| --- | --- | --- |
| 1987 年 | Larry Wall 发布 Perl 1 | 起源与文本处理、报表生成及 UNIX 工具协作密切相关 |
| 1988–1991 年 | Perl 2、3、4 先后发布 | 属于早期演进阶段，通常不是今天新学脚本时选择的版本 |
| 1994 年 | Perl 5 发布 | 后来持续演进，形成大量脚本、CPAN 模块及应用 |
| 2000 年 | 启动 Perl 6 的重新设计 | 不只是给 Perl 5 增加几个新特性，而是重新设计语言 |
| 2015 年 12 月 | 发布首个稳定的 Perl 6 语言规范 6.c 及对应 Rakudo 实现 | 可以在旧资料中看到 Perl 6、Rakudo、6.c 等名称 |
| 2019 年 10 月 | Perl 6 改名为 Raku | 从此应把 Perl 与 Raku 看作有共同历史、独立发展的姐妹语言 |

**Perl 5 仍在持续演进；Raku 不是要求既有 Perl 5 项目迁往的“下一个大版本”。** Raku 官方 FAQ 也明确说明，它不以取代 Perl 为目标。两者语法、模块生态和运行环境不同，不能换一个解释器就把原脚本直接运行起来。

Perl 5.8、5.10、5.16、5.40 等是 Perl 5 内部不同的版本号。这里的 `5.10` 不是十进制小数 `5.1`，不能按小数大小比较。另一方面，Raku 的语言规范版本与 Rakudo 编译器的发布版本也不同，例如资料中的语言版本 `6.d` 与 Rakudo 的年月版本号属于不同层次。

### Perl 5 与 Raku 的差异、优势和代价

| 方面 | Perl 5 | Raku（原 Perl 6） |
| --- | --- | --- |
| 运行环境 | 常见命令为 `perl`，大量旧脚本使用 `.pl`、`.pm` | 常见实现为 Rakudo，命令为 `raku`，常用 `.raku`、`.rakumod` |
| 数据与类型 | 动态类型、标量／列表上下文、引用等机制很重要 | 支持可选类型约束、函数签名、多重分派，以及类与角色等语言机制 |
| 文本解析 | 正则表达式与 CPAN 的文件、协议解析模块很常见 | regex 与 grammar 组合适合表达较复杂的语法和解析规则 |
| Unicode | 需要清楚区分字节、字符与输入输出编码 | 对 Unicode 字素等有较强的语言级支持；字节协议仍须明确处理 |
| 并发 | 可以使用进程、线程及相关模块，具体方案取决于任务 | 提供 Promise、Supply、`react` 等异步和并发抽象 |
| 既有资产 | 维护现成 Perl 5 脚本、使用 CPAN 依赖时衔接直接 | 可以通过互操作工具接入部分 Perl 5 等生态，但不是直接兼容全部模块 |
| 学习与选型成本 | 需理解上下文、隐式转换、简写和历史代码风格 | 需学习新的语法与生态，并确认目标环境的运行时、依赖和维护能力 |

Perl 5 也在发展现代语言特性，并有面向对象等相关生态；表中的区别不能理解成“只有 Raku 能写结构化程序”。同样，Raku 有更多内建抽象，也不代表所有任务都天然更快。启动时间、吞吐量和内存应针对实际程序测量。

### 哪些地方能见到它们

**Perl 5 的典型场景**包括长期维护的 UNIX 文件处理脚本、数据转换工具、运维工具、邮件处理和已有 Web 应用。例如 Apache SpamAssassin 的 Perl 生态，以及 Bugzilla 的 Perl 实现，都是可查证的具体例子。选择 Perl 5 时，现有 CPAN 模块、目标机器上的解释器和团队的维护经验往往比语言名称更重要。

**Raku 的典型使用方向**包括用 grammar 编写格式解析器、命令行工具、利用其类型与并发机制构建应用。生态中的 [Cro](https://cro.raku.org/) 提供基于 Raku 的响应式服务相关库。这些是能力和生态实例，不意味着 Raku 在企业批处理中已经具有与 Perl 5 相同的采用规模；也没有必要根据版本数字推断哪一种更流行。

对于一份由 `.ksh` 调用的 `.pl` 文件，扩展名只能提供线索。要看调用命令、文件首行的解释器声明，以及实际解释器的 `-v` 输出。由 `perl xxx.pl` 启动、使用 `Text::CSV` 等 CPAN 模块的脚本，通常可以沿 Perl 5 的方向核实；旧 Raku 代码也可能使用 `.pl`，不能只看后缀下结论。

**本文保留一篇主文，完整示例只使用 Perl 5。** 这样先把旧脚本最常见的一条阅读路线讲完整，避免把 Perl 5 的语法和 Raku 的语法混在同一份可执行代码里。Raku 若成为实际学习或选型目标，适合再单独展开 grammar、类型与并发等专题。

## `.ksh` 为什么会把一部分任务交给 Perl

shell 适合启动程序、安排顺序、设置环境变量、连接输入输出和检查退出码。处理逻辑一旦涉及较多字段规则、字符串匹配、多层汇总结构或协议模块，Perl 往往能更直接地组织这些内容。

例如 `.ksh` 负责“调用转换程序，成功后继续”，而 `.pl` 负责“解析文件、检查字段、转换格式”。Perl 还可以借助模块或外部服务接口处理邮件、短信等任务；这些业务能力来自对应的协议、库和服务，并非语言本身自动提供。

这种组合的优势主要在于：

- **与已有 UNIX 工具链衔接方便。** 参数、文件、标准输入输出与退出码就能形成清楚的进程接口。
- **小任务的实现成本较低。** 现有环境若已有解释器和依赖，可以直接运行脚本，文本处理逻辑也容易快速表达。
- **能复用既有脚本和模块。** 已验证的格式处理规则、CPAN 依赖和运维经验都有价值。
- **可以按处理职责拆分。** shell 组织步骤，Perl 承担具体转换，调用方不必理解脚本内部每一行。

代价同样需要看到：动态类型和上下文会增加部分阅读成本；缺乏统一风格的简写会影响交接；依赖版本与字符编码需要维护；若状态、重试、恢复点和执行记录都靠各脚本自行约定，任务增多后容易出现不一致。

这些问题并非 Perl 无法解决。Perl 也能写模块、测试和状态管理。选型时真正需要估算的是：**为了当前任务所需的可靠性和维护方式，还要自行补充多少机制。**

## 传统 Perl 批处理与 Spring Batch 怎样比较

### 先区分语言、可执行包和批处理框架

Java 可以完成文件解析、正则处理、HTTP 调用、邮件和短信接口访问等任务。已有 Java 技术栈的团队，完全可以用它实现原来由 Perl 承担的逻辑。

但要分清三个层次：

| 层次 | 例子 | 解决的问题 |
| --- | --- | --- |
| 编程语言与运行时 | Perl、Java／JVM | 如何表达和执行处理逻辑 |
| 启动方式与程序交付 | `perl task.pl`、`java -jar task.jar` | 如何启动一个程序；具体 JAR 是否可直接启动取决于打包方式 |
| 批处理框架 | Spring Batch | 如何组织作业和步骤、记录执行状态、管理事务与恢复等 |

普通 Java JAR 提供程序的交付与启动方式，采用 Spring Batch 后，程序内部才有相应的 Job、Step 和执行管理机制。至于哪一天、什么时间、前一个任务结束后要不要启动这个程序，则通常由外部调度系统安排。

### JP1/AJS、ksh 与 Spring Batch 怎样协作

在日本的企业系统里，可以见到 **JP1/AJS → ksh → Java JAR → Spring Batch Job／Step** 这样的调用链。JP1 是日立的系统运维管理产品体系，其中负责作业调度的产品是 **JP1/Automatic Job Management System 3（JP1/AJS3）**。它常见于日本项目，但并不是只能在日本使用的系统。

以“接收文件 → 转换数据 → 写入数据库 → 生成报表”为例，职责可以这样分配：

| 层次 | 负责什么 | 在这个例子中做什么 |
| --- | --- | --- |
| JP1/AJS 的作业网络（ジョブネット） | 执行日历、启动条件、作业间的先后依赖、执行监视和异常后的操作 | 安排日终作业，在接收任务完成后启动转换任务，监视后续任务是否结束 |
| 执行主机上的 `.ksh` | 准备环境变量、目录、日志与参数，启动程序，取得并返回进程退出码 | 设置处理日期、输入路径与 Java 参数，执行 `java -jar ...`，将结果传回调度系统 |
| Java／JVM 与 Spring Batch | JVM 运行应用；框架组织应用内的 Job、Step、读写、事务和执行状态 | 校验文件、分批写入数据库，并按配置记录处理状态与恢复点 |
| 具体业务代码 | 实现字段转换、校验、汇总和外部接口调用 | 决定一条记录是否合法、怎样转成目标格式 |

在常见的 JP1/AJS 管理端与执行代理部署中，管理端安排作业，执行代理在目标主机上启动指定的脚本或命令。因此，JP1 不需要理解 JAR 内部每一行 Java；它管理作业之间的关系，应用负责本次作业内部的处理。

**JP1 的作业网络与 Spring Batch 的 Step 流程可以同时存在。** 前者可以连接多个程序、主机和不同技术栈；后者组织一个批处理应用内部的步骤。一份 JP1 作业可以启动包含多个 Step 的 Spring Batch Job，不要求两边的步骤一一对应。

如果原有链路是 **JP1/AJS → ksh → Perl**，将其中的转换程序改成 Spring Batch JAR 后，外层调度定义与 shell 的调用接口往往仍然保留。这也是现代 Java 批处理与传统 shell 同时出现在项目中的原因。

结果还要沿调用链返回：**Job 结果 → Java 进程退出码 → ksh 退出码 → JP1 的结束状态判定。** shell 应及时保存子进程状态，并按约定返回；JP1 如何区分正常、警告或异常结束，要核对该作业的判定规则，不能把“所有非零值必定都由 JP1 判成同一种异常”当作固定规则。

调度器重新执行整份 shell，与 Spring Batch 按检查点恢复，是两个层次的动作。重新启动时使用什么 Job 参数、是否对应原来的 JobInstance、已经写入或发送的结果怎样处理，都需要应用与运维约定。调度器发起了重跑，并不代表应用自动具备正确的恢复语义。

最后，JP1 启动作业时的用户、`PATH`、工作目录和环境变量，也可能与开发者登录后手工运行时不同。结合测试应验证完整的调度调用链，不能只检查手动执行 `java -jar` 或 `perl` 是否成功。

### 从同一个任务的需求出发比较

| 维度 | `.ksh` ＋ Perl 子脚本 | Spring Batch 应用 |
| --- | --- | --- |
| 小型文件转换 | 脚本和模块即可表达，初始结构较轻 | 可以实现，但完整框架可能超过这个任务本身的需要 |
| 作业和步骤组织 | 由 shell 与各脚本约定 | 提供 Job、Step、流程与相应执行模型 |
| 数据读写 | 按模块或自定义函数实现 | 提供 Reader、Processor、Writer 等抽象与集成 |
| 执行状态与恢复 | 需要自己保存状态，并设计怎样重新运行 | 使用相应 JobRepository 和检查点机制时，可支持执行记录与重启；仍需正确配置和实现 |
| 事务边界 | 依赖自行选择的数据库接口和实现 | 支持 Tasklet、chunk 等处理方式，事务边界可以按框架模型组织 |
| 跳过和重试 | 由脚本按自己的规则处理 | 可以配置相应策略，但哪些错误允许跳过或重试仍是应用决定 |
| 团队维护 | 小而稳定的脚本容易维护；变大后需要主动组织模块和测试 | 对已熟悉 Java／Spring 的团队，类型、依赖、测试与工程规范更容易统一 |
| 运行成本 | 小进程常便于快速启动，具体仍取决于模块和工作量 | 需考虑 JVM、应用初始化及相关组件；长任务中启动成本可能并不重要 |

如果任务只是少量文件整形，约定“正常返回 `0`，其他返回值就终止”往往已经够用。如果任务需要大量数据库读写、可记录的执行状态、分段事务、受控重试和失败恢复，Spring Batch 的价值会更明显。

例如每处理一批数据就提交一次事务，可以减少单个事务的范围；但恢复点必须与输入读取状态、写入结果保持一致，不能只因为使用了框架就认为任何位置都能无损重跑。

### 为什么新批处理可能统一采用 Spring Batch

对于已经以 Java 为主要开发语言的团队，统一使用 Spring Batch 可以复用依赖管理、测试工具、日志规范、公共组件和维护经验。新增任务达到一定规模时，统一工程方式通常比每个脚本分别设计执行记录和重试逻辑更有利于扩展。

不过，现有 Perl 程序的价值包括多年积累的输入边界、异常规则和结果格式。迁移时，需要把这些行为变成可以对照的测试，再逐步替换；仅将 `.pl` 改写为 `.jar`，并不能自动保留所有边界行为。

对短信、邮件等外部副作用尤其如此：**数据库事务不能自动撤回已经发送的消息，框架重试也不等于业务天然幂等。** 需要依据接口能力设计幂等键、发送状态或其他重复处理策略。

### Job 成功与进程退出码仍需接起来

Spring Batch 的 Job／Step 状态、框架中的 `ExitStatus`，以及 `.ksh` 看到的进程整数退出码，是不同层次的信息。通过哪个启动器、哪种 Spring Boot 集成或显式退出逻辑把它们映射起来，需要按使用的版本确认。

不能仅看到 `java -jar ...` 已启动，就认定 Job 失败时 shell 一定收到非零值。新实现也应验证“成功时 `$?` 是多少，失败时 `$?` 是多少”，让现有外层判断继续有效。

更深入的框架内容可以结合站内 [Spring Batch 简介](/posts/java/framework/spring-batch/introduction/) 阅读；这里先关注它与轻量脚本在职责和成本上的区别。

## 怎样阅读和调试一份现有 Perl 脚本

### 先读调用方，再追脚本内部

先打开调用它的 `.ksh`，确认使用哪个解释器、传入哪些参数、工作目录是什么、日志和输出写在哪里，以及返回值怎样控制后续步骤。路径和模块来自环境变量时，也要确认它们在实际启动环境中的值。

随后沿着 **启动参数 → 加载模块 → 输入边界 → 主要数据结构 → 业务变换 → 输出与退出码** 追踪 `.pl`。遇到难懂的一行简写，先拆成变量赋值，再确认表达式所在的上下文。

先记住这三个进程接口：标准输出传正常结果或运行摘要；标准错误传诊断日志；退出码告诉调用者这次执行是否成功。日志写着“已发送请求”，也未必等于短信或邮件已送达，仍要看接口返回及实际业务约定。

### Linux 上“直接运行”为什么仍需要解释器

**普通 Perl 5 源脚本在 Linux、UNIX 和 Windows 上运行，都需要 Perl 解释器。** 有些 Linux 环境已经装好了 Perl，因此使用者不必再安装；但精简系统或容器也可能没有它，不能把“以前直接运行过”理解为操作系统原生认识 Perl 语法。

直接输入 `perl task.pl` 时，是 `perl` 程序读取并执行脚本。若输入的是 `./task.pl`，Linux 和常见 UNIX 系统通常根据脚本第一行的 **shebang（`#!`）** 找到解释器。可以用下面的小程序验证，保存为 `hello.pl`：

```perl
#!/usr/bin/env perl
use strict;
use warnings;
print "Perl $^V\n";
```

在 Bash 中运行：

```bash
command -v perl
perl -v
perl hello.pl
chmod u+x hello.pl
./hello.pl
```

`perl hello.pl` 显式指定解释器，不要求脚本具有可执行权限。`./hello.pl` 则需要可执行权限，以及有效的 `#!` 行；示例中的 `/usr/bin/env perl` 根据 `PATH` 查找 Perl，受控环境也可以使用已确认的解释器绝对路径。两种启动方式最终都运行了 Perl 解释器。

Perl 会先进行编译阶段，再执行代码，通常无需像 Java 那样先交付一个单独构建的 JAR。这是“无需手工预编译交付”和“无需解释器”之间的区别。能够在服务器上直接使用 `perl -d` 调试，同样说明那里已有 Perl 运行环境。

### 确认解释器和依赖

先查看自己实际使用的环境：

```bash
perl -v
perl -V
perl -MText::CSV -e 'print "$Text::CSV::VERSION\n"'
```

`-v` 查看版本；`-V` 查看更完整的编译、配置和模块搜索路径信息。最后一条命令会加载本文使用的 CSV 模块并输出版本，未安装时会报告 `Can't locate Text/CSV.pm`。

`Text::CSV` 来自 CPAN，是需要另外安装的依赖。可以使用当前 Perl 环境提供的 CPAN 客户端：

```bash
cpan Text::CSV
```

如果已经安装了 `cpanm`，也可以将依赖放在当前工作目录，避免依赖系统目录的写入权限：

```bash
cpanm --local-lib ./local Text::CSV
perl -I./local/lib/perl5 -MText::CSV -e 'print "$Text::CSV::VERSION\n"'
```

`-I` 把指定目录加入模块搜索路径 `@INC`。`Text::CSV` 可以选择可用的后端；本文实际验证使用 **Linux、Perl 5.40.1、Text::CSV 2.06 和 Text::CSV_PP 后端**。后文主要采用常见 Perl 5 语法，使用了 Perl 5.10 起支持的 `//`，没有采用较新的函数签名语法。

本文标注 `bash` 的命令应在 Bash 中执行，标注 `powershell` 的命令则用于 Windows PowerShell／PowerShell。不要把 shell 的 `$?`、PowerShell 的 `$LASTEXITCODE` 或环境变量设置写法直接混用。

### 在 Windows 上配置本地开发与调试环境

“Windows 开发与 UT，Linux 结合测试与生产”是一种常见分工，不过 Linux 也可以作为开发环境。关键是本地验证之后，交付物能在目标解释器、依赖与操作系统约定下正确工作。

可以根据任务选择两条路线：

| 路线 | 怎样使用 | 适合先验证什么 |
| --- | --- | --- |
| Windows 原生 Perl | 安装 [Strawberry Perl](https://strawberryperl.com/)，用 VS Code 等编辑器编写，在 PowerShell 中执行 `perl` | 纯 Perl 的字段校验、数据转换、模块与单元测试 |
| Windows ＋ WSL 2 | 在 Windows 上运行 Linux 发行版，用其中的 Perl、ksh 和模块；也可用 VS Code 的 WSL 连接编辑 | 包含 `.ksh`、Linux 命令、权限和路径约定的调用链 |

**原生 Windows 路线。** Strawberry Perl 提供解释器及相关开发工具。按项目要求选择合适版本，安装后重新打开终端，先确认实际调用的程序；有多个 Perl 时，尤其不要把不同安装的模块混在一起：

```powershell
Get-Command perl
where.exe perl
perl -v
perl -V
cpan Text::CSV
perl -MText::CSV -e 'print $Text::CSV::VERSION'
```

如果 `perl` 没有找到，先检查安装目录是否加入 `PATH`。上面用 `cpan` 将依赖安装到当前解释器对应的环境；项目需要隔离依赖时，可使用前面的本地模块目录方式。不要把 Windows 中安装好的二进制模块目录直接复制到 Linux：含 XS／本机库的模块应为目标操作系统和 Perl 构建单独安装。

用编辑器保存 UTF-8 源码；面向 Linux 的脚本，特别是带 shebang 的文件，使用 LF 换行。将后文的 `summarize.pl` 和样例 `records.csv` 放到工作目录后，可以在 PowerShell 中检查编译、运行与调试：

```powershell
perl -c .\summarize.pl
perl .\summarize.pl --input .\records.csv --output .\summary.csv
$batchExit = $LASTEXITCODE
Write-Output "exit=$batchExit"
Get-Content -Encoding utf8 .\summary.csv
perl -d .\summarize.pl --input .\records.csv --output .\summary.csv
```

`$LASTEXITCODE` 是刚结束的外部程序的整数退出码；PowerShell 的 `$?` 是布尔成功状态，不等于 Bash／ksh 的数值 `$?`。终端里的 `perl -d` 可以直接使用，不需要先配置某个 IDE 插件；后面介绍的单步、断点和变量查看方式同样适用。

**WSL 2 路线。** 如果需要连同 `.ksh` 一起调试，WSL 2 更接近 Linux 的使用方式。符合微软要求的 Windows 版本，可以在管理员 PowerShell 中按官方指引安装，并在需要时重启：

```powershell
wsl --install
wsl -l -v
```

进入所安装发行版的终端后，确认其中的 `perl -v` 和 `ksh`，缺少时使用该发行版的包管理器安装，再按本文的 Bash／ksh 示例操作。这里运行的是 **Linux 环境中的 Perl**，不是 Windows 的 `perl.exe`；依赖也应安装在该 Linux 环境里。WSL 并不保证与生产发行版、版本和配置完全一致，项目已有标准 Linux 开发环境时应优先对齐。

### 用 Test::More 做本地单元测试

先把规则变成可独立调用的函数，再用固定输入检查返回值，比每次手工修改整份文件更容易复现问题。以数量范围 `0` 到 `999999999` 的校验为例，建立下面的目录：

```text
perl-batch/
  lib/Batch/Quantity.pm
  t/quantity.t
  summarize.pl
  records.csv
```

将数量规则写入 `lib/Batch/Quantity.pm`：

```perl
package Batch::Quantity;
use strict;
use warnings;
use Exporter 'import';
our @EXPORT_OK = qw(valid_quantity);

sub valid_quantity {
    my ($value) = @_;
    return 0 unless defined $value;
    return $value =~ /\A(?:0|[1-9][0-9]{0,8})\z/ ? 1 : 0;
}

1;
```

再将测试保存为 `t/quantity.t`。`Test::More` 和运行测试的 `prove` 在常见完整 Perl 发行版中已提供；若项目使用裁剪环境，先确认它们可用：

```perl
use strict;
use warnings;
use Test::More;
use Batch::Quantity qw(valid_quantity);

for my $value ('0', '1', '999999999') {
    ok(valid_quantity($value), "accept $value");
}
for my $value ('', '-1', '1.5', '01', '1000000000', "2\n") {
    ok(!valid_quantity($value), "reject [$value]");
}
ok(!valid_quantity(undef), 'reject undefined');
done_testing();
```

在项目根目录运行；下面两条命令既可用于 PowerShell，也可用于 Linux 终端：

```text
perl -Ilib t/quantity.t
prove -lvr t
```

第一条直接运行这份测试；第二条用 `prove` 组织测试，`-l` 把 `lib` 加入模块搜索路径，`-v` 显示详细结果，`-r` 递归查找目录中的测试。预期全部 10 项断言通过；失败时测试进程会返回非零值。在 PowerShell 中，可紧接着用 `$LASTEXITCODE` 核对结果。

这里示范了从规则中抽出模块并做 UT 的组织方式；后文完整的 `summarize.pl` 仍保持可独立运行的单文件形式。真实项目中，可以将相同规则统一到模块后，再从脚本调用，避免维护两份规则。

纯函数的 UT 不需要真实数据库，也不需要实际发短信或邮件。外部接口应通过替身控制成功、失败和超时场景；对完整脚本再核对输入文件、输出文件、标准错误与退出码，这类检查属于脚本级测试，不能仅用“校验函数测试通过”代替。

### 从本地 UT 到 Linux 结合测试，还要确认什么

开发和 UT 完成后，将同一份受版本管理的脚本交付到 Linux，再做结合测试，这个流程是合理的。不过，“复制上去即可运行”有几个前提需要确认：

- **解释器与依赖。** 目标 Perl 是否支持使用的语法，模块版本和本机依赖是否已部署；不能只对齐 `.pl` 文件。
- **文件约定。** 输入编码、LF／CRLF、路径分隔符、文件名大小写、目录权限和临时文件位置是否一致。源码换行与业务数据换行应分别管理，不能随意转换交换文件。
- **运行环境。** shell、工作目录、环境变量、执行用户和时区是否符合约定；Windows 下能找到的命令或路径，在 Linux 下不一定存在。
- **调用与结果。** 通过实际 `.ksh`，以及具备条件时的 JP1 作业，验证正常、坏数据、缺文件和重复执行等情况，检查退出码是否一路传回。

最好在进入共享结合测试前，也能在项目标准的 Linux 开发环境或 CI 中运行同一批测试。Windows 通过 UT，是已经完成的一层验证；目标 Linux 的环境与系统间衔接，则是后续需要验证的另一层。

### 用调试器追一条输入记录

在可运行的本地副本中，可以先检查编译，再使用调试器：

```bash
perl -I./local/lib/perl5 -c summarize.pl
perl -I./local/lib/perl5 -d summarize.pl --input records.csv --output summary.csv
```

`-c` 检查编译是否通过，但仍会执行 `use`、`BEGIN` 等编译阶段代码，不能当成完全无副作用的静态扫描。`-d` 启动交互式调试器；常用命令包括 `n` 单步越过、`s` 进入函数、`p` 查看表达式、`x` 查看复杂结构、`c` 继续、`q` 退出。

调试后文示例时，可以用 `b summarize.pl:行号` 设置断点，用 `x $row` 检查一条解析后的记录、用 `x \%totals` 检查汇总结构，再观察 `$reason` 和最终退出码。先解释一条记录为什么被接受或拒绝，再看总数，通常更容易定位问题。

### `.ksh` 根据 Perl 的退出码继续或终止

下面的 `run_batch.ksh` 调用后文的 `summarize.pl`。外层将所有非零值统一当作 NG：即使子脚本返回 `2` 时生成了部分汇总，也不继续消费这份不完整结果。

```ksh
#!/bin/ksh
set -u

if [ "$#" -ne 3 ]; then
    printf 'Usage: ksh run_batch.ksh SCRIPT INPUT OUTPUT\n' >&2
    exit 1
fi

perl_script=$1
input_file=$2
output_file=$3

perl "$perl_script" --input "$input_file" --output "$output_file" \
    > "${output_file}.run.log" 2> "${output_file}.error.log"
perl_exit=$?

if [ "$perl_exit" -ne 0 ]; then
    printf 'NG: perl_exit=%s; see %s.error.log\n' \
        "$perl_exit" "$output_file" >&2
    exit "$perl_exit"
fi

printf 'OK: report=%s; continue next step\n' "$output_file"
# 在这里调用后续步骤。
exit 0
```

准备好后文的 Perl 脚本、依赖和输入文件后，调用方式如下。模块若安装在本地目录，通过 `PERL5LIB` 传给子进程：

```bash
PERL5LIB=./local/lib/perl5 ksh run_batch.ksh summarize.pl records.csv summary.csv
batch_exit=$?
printf 'exit=%s\n' "$batch_exit"
```

关键在于 `perl_exit=$?` 紧跟在 `perl` 调用后面。若先运行一条成功的日志命令，再读取 `$?`，读到的就可能是那条日志命令的成功状态。示例没有启用自动退出选项 `set -e`，而是显式取得状态并记录 NG。

这里“非零即 NG”是外层约定；子脚本仍可以用不同非零值提供诊断信息。后文会说明 `0`、`1`、`2` 的具体含义。示例不会把非零值直接吞掉并返回成功。

### Perl 内部再调用其他程序时

脚本也可能调用另一个外部程序。可以优先用多参数形式的 `system` 分开传递程序名和参数，减少自行拼接 shell 字符串的引用与转义问题。涉及管道、重定向以及不同操作系统的参数处理时，仍要明确使用哪个执行机制。

`system` 会等待子进程结束，Perl 侧取得的返回状态需要区分启动失败、信号终止和子进程正常退出。POSIX 下常通过 `$? >> 8` 取正常退出的退出码；启动失败返回 `-1`，不能一律右移后当成业务值。

**`.ksh` 中直接取得的 `$?`，与 Perl 中 `system` 返回的 POSIX 等待状态，处理方式不同。** 不要把 Perl 的右移写法照搬到 `.ksh` 的退出码判断中。外层和内层的返回值约定都确认清楚，才能解释一次失败在哪一层发生。

## 变量前面的 `$`、`@`、`%` 表示什么

### 标量、数组和哈希

```perl
use strict;
use warnings;

my $team = 'A';
my @items = ('bolt', 'nut');
my %quantity = (bolt => 10, nut => 3);

print "$team\n";
print "$items[0]\n";
print "$quantity{bolt}\n";
```

| 写法 | 含义 |
| --- | --- |
| `$team` | 一个标量值，可以承载字符串、数字、引用等 |
| `@items` | 一个数组，按下标保存元素 |
| `%quantity` | 一个哈希，按字符串键保存值 |
| `$items[0]` | 数组中的一个元素，因此使用 `$` |
| `$quantity{bolt}` | 哈希中的一个值，因此使用 `$` |

符号会随访问的值发生变化。读到 `$items[0]` 时，可以理解为“从数组 `@items` 中取一个标量元素”，而不是另有一个名为 `$items` 的数组。

`my` 声明词法变量，作用域通常到当前代码块结束。旧程序中的 `our` 声明包变量；`local` 则临时改变变量的值，具有动态作用域，并不等同于 `my`。阅读时先确定变量在哪里声明、由谁修改。

### 字符串与数字会转换，运算符仍要选对

Perl 使用 `.` 拼接字符串，使用 `+` 做数值加法。字符串比较通常用 `eq`、`ne`，数值比较用 `==`、`!=`。

```perl
use strict;
use warnings;

my $code = '001';
print 'code=' . $code . "\n";  # code=001
print $code + 1, "\n";        # 2
print "same text\n" if $code eq '001';
print "same number\n" if $code == 1;
```

同一个标量能在不同运算中被解释为不同形式。因此，编号通常应保留为字符串；数量字段应先验证，再参与运算。普通标量的数值计算也不会自动提供十进制金额的精确语义，金额等数据要另外选择合适的表示方法。

单引号字符串一般不进行变量插值，也不会把 `\n` 当成换行；双引号字符串会插值，并处理常见转义。`'team=$team'` 与 `"team=$team"` 得到的文本不同。

## 上下文：读懂 Perl 表达式的关键

### 数组在不同位置可能得到不同结果

```perl
use strict;
use warnings;

my @items = ('bolt', 'nut', 'washer');
my $count = @items;
my @copy = @items;

print "$count\n";        # 3
print join('|', @copy), "\n";
```

给标量赋值时，右侧处于 **标量上下文**，数组产生元素数量；给数组赋值时，右侧处于 **列表上下文**，数组产生各个元素。

这不是一条适用于所有表达式的“自动计数”规则。例如哈希、正则匹配、函数调用都有各自的上下文语义。遇到表达式行为难以解释时，要同时看它左边的接收者和外层调用。

`scalar @items` 可以显式要求数组处于标量上下文。数组下标从 `0` 开始，最后一个下标是 `$#items`，与元素数量相差一。

### `0` 是有效数据，也可能是假值

普通标量中的 `undef`、空字符串、数字 `0` 和字符串 `"0"` 都会在布尔判断中表现为假。判断一个值是否存在，通常应使用 `defined`；判断一个哈希键是否存在，可以使用 `exists`。

```perl
use strict;
use warnings;

my $quantity = '0';
my $wrong = $quantity || 99;
my $right = $quantity // 99;

print "$wrong\n";  # 99：把有效的零替换了
print "$right\n";  # 0：只有 undef 才使用默认值
```

`||` 按真假选取值，`//` 仅在左侧未定义时采用右侧。数量为零、查询没有结果、字段不存在，是不同的数据状态，不能都交给一个 `if ($value)` 处理。

## 条件、循环与函数怎样组织处理逻辑

`if`、`elsif`、`else` 处理条件，`for`、`while` 处理遍历和循环。遍历数组可以直接写 `for my $item (@items)`；遍历哈希常用 `keys`，需要稳定输出顺序时再排序。

```perl
use strict;
use warnings;

sub classify {
    my ($quantity) = @_;
    return 'invalid' unless defined $quantity;
    return 'invalid' unless $quantity =~ /\A[0-9]+\z/;
    return $quantity == 0 ? 'zero' : 'positive';
}

for my $quantity ('0', '12', '-1') {
    print classify($quantity), "\n";
}
```

这里的 `@_` 是当前子程序的参数列表；脚本收到的命令行参数则在 `@ARGV` 中。`unless` 可以理解为条件不成立时执行，示例将它用于提前返回，避免多层嵌套。

Perl 子程序的返回值也可能受调用上下文影响。接口要返回多个具有固定含义的字段时，使用哈希引用往往更容易阅读和扩展。

### `$_`、`grep` 和 `map` 为什么常见

`$_` 是很多操作默认使用的变量。`grep` 按条件筛选元素，`map` 将输入列表转换成输出列表；两者都常见于既有脚本。

```perl
use strict;
use warnings;

my @names = ('  bolt  ', ' ', ' nut ');
my @nonblank = grep { /\S/ } @names;
my @clean = map {
    my $value = $_;
    $value =~ s/\A\s+|\s+\z//g;
    $value;
} @nonblank;
print join('|', @clean), "\n";  # bolt|nut
```

在这里，`grep` 中的正则默认匹配 `$_`，`map` 中代码块的最后一个表达式产生返回值。迭代时的 `$_` 可以是原元素的别名，因此示例先复制到 `$value` 再修改，避免顺手改变输入数组。复杂处理写成普通循环，往往更容易设置断点和记录错误。

## 引用怎样表达多层结构

引用可以放在标量里，用来指向数组、哈希等数据结构。这样就能把一条记录作为一个值传给函数，也能构造多层结构。

```perl
use strict;
use warnings;

my $record = { team => 'A', quantity => 10 };
my $records = [$record];

print $record->{team}, "\n";
print $records->[0]->{quantity}, "\n";

my %totals;
$totals{A}{bolt} = 15;
print $totals{A}{bolt}, "\n";
```

`{ ... }` 在这个位置创建匿名哈希引用，`[ ... ]` 创建匿名数组引用；`->` 用于解引用访问。对已有数组或哈希，可以分别使用 `\@items`、`\%quantity` 取得引用。

最后几行利用了 Perl 自动创建中间结构的行为，通常称为 **autovivification**。`%totals` 的每个团队键下，保存的是另一个哈希引用，因此可以按“团队 → 物料 → 数量”访问。它很方便，但在阅读复杂旧代码时也要留意：某些嵌套访问可能创建原先不存在的结构。

传递引用时，多个变量可以指向同一份数据；通过引用修改数据会被其他持有者观察到。不要把“把引用赋给另一个标量”当成“复制整份结构”。

## 正则适合提取文本，结构化文件需要解析器

匹配用 `=~`，不匹配用 `!~`。常见的 `m/.../` 可以省略 `m`，替换写为 `s/模式/替换/`。

```perl
use strict;
use warnings;

my $line = 'team=A quantity=12';
if ($line =~ /\Ateam=([A-Z]+) quantity=([0-9]+)\z/) {
    my ($team, $quantity) = ($1, $2);
    print "$team:$quantity\n";
}

my $name = '  bolt   large  ';
$name =~ s/\A\s+|\s+\z//g;
$name =~ s/\s+/ /g;
print "$name\n";
```

`(...)` 捕获内容，`$1`、`$2` 读取捕获结果；应及时保存，后续匹配可能改变它们。`\A` 与 `\z` 锚定整个字符串。数量校验采用 `[0-9]`，明确限制为 ASCII 数字；Unicode 环境中的 `\d` 还可能匹配其他数字字符。

`/g` 表示全局处理；`.*` 默认贪婪，`.*?` 则采用非贪婪匹配。匹配外部提供的普通字符串时，可以用 `\Q...\E` 将其中的正则特殊字符按字面处理。正则本身的语义也需要根据输入格式设计，不能仅凭“这次样本碰巧匹配”判断正确。

下面这条 CSV 记录中的逗号属于字段内容：

```csv
A,"bolt, large",2
```

`split /,/` 会把它切成四段；合法 CSV 还可能有双引号转义、字段内换行。因此，示例用 `Text::CSV` 读取记录，正则只负责已经解析出的字段校验。

## 文件、字符编码和模块边界

### 三参数 `open` 与明确的编码

```perl
use strict;
use warnings;
use utf8;

open my $fh, '<:encoding(UTF-8)', 'notes.txt'
    or die "open failed: $!\n";
while (my $line = <$fh>) {
    chomp $line;
    # 在这里处理普通文本的一行。
}
close $fh or die "close failed: $!\n";
```

三参数形式把文件句柄、打开模式和文件名分开。`$!` 描述相关操作系统错误。输出文件的 `>` 模式会截断原内容，`>>` 才是追加。

`use utf8` 声明的是 **Perl 源代码的编码**，不会自动把读入的文件按 UTF-8 解码。文件句柄上的 `:encoding(UTF-8)` 负责输入输出边界的转换；标准输出和标准错误也需要适当编码。

`chomp` 删除当前输入记录分隔符，默认通常是末尾的换行，不等于删除任意空白。Windows 与 UNIX 的文本模式、CRLF 与 LF、UTF-8 与 CP932，需要分别理解。已知文件是 CP932 时应选择对应解码方式，不能只把编码标签换成 UTF-8，更不能在已经解码的文本上反复解码。

### `use`、模块与依赖

`use Text::CSV;` 会在编译阶段加载模块。名称中的 `::` 对应模块命名空间，加载器会在 `@INC` 中查找对应的 `Text/CSV.pm`。

`Getopt::Long` 用来解析命令行参数，属于这里使用的标准发行版模块；`Text::CSV` 则是另外安装的 CPAN 依赖。遇到 `Can't locate ... in @INC`，先确认运行的是哪一个 Perl，以及那个解释器能看到哪些模块目录。

较长的脚本可以把校验、转换等函数整理进自己的 `.pm` 模块，使用 `package` 声明命名空间。传统模块通常在末尾写 `1;`，让加载过程返回真值。旧代码里出现 `$client->method(...)` 时，通常是在调用对象方法；Perl 的传统对象机制建立在包和被 `bless` 关联到类的引用之上。第一轮阅读先找到对象从哪里创建、方法在哪个包中定义，不必立即展开学习所有对象框架。

## 一个完整例子：校验并汇总 CSV

本例输入三个字段：`team`、`item`、`quantity`。按团队和物料汇总数量，并将坏记录写到标准错误。

处理规则明确约定为：

- 输入、输出都是 UTF-8；输入允许 UTF-8 BOM。
- 表头必须是 `team,item,quantity`，数据记录必须有三列。
- 团队、物料不能为空或全为空白；数量允许 `0` 到 `999999999` 的整数。
- 字段校验失败时，记录原因并继续处理其他记录。
- CSV 引号等结构无法解析时，整次处理失败，不再发布本次汇总。
- 每次根据完整输入重新计算并覆盖结果，按键排序输出。

将下面代码保存为 `summarize.pl`：

```perl
use strict;
use warnings;
use utf8;
use open qw(:std :encoding(UTF-8));
use Getopt::Long qw(GetOptions);
use Cwd qw(abs_path);
use Text::CSV;

sub run {
    my ($input, $output, $help);
    GetOptions(
        'input=s'  => \$input,
        'output=s' => \$output,
        'help'     => \$help,
    ) or die "参数解析失败\n";

    if ($help) {
        print "Usage: perl summarize.pl --input records.csv --output summary.csv\n";
        return 0;
    }
    die "必须指定 --input 和 --output\n"
        unless defined($input) && length($input)
            && defined($output) && length($output);
    die "输入和输出不能是同一个文件\n"
        if -e $output && defined(abs_path($input))
            && abs_path($input) eq abs_path($output);

    open my $in, '<:encoding(UTF-8)', $input
        or die "无法打开输入文件: $!\n";
    my $csv = Text::CSV->new({ binary => 1, auto_diag => 0 })
        or die "无法初始化 CSV 解析器\n";
    my $header = $csv->getline($in);
    die "缺少表头或表头无法解析\n" unless defined $header;
    $header->[0] =~ s/\A\x{FEFF}// if defined $header->[0];
    die "表头必须是 team,item,quantity\n"
        unless @$header == 3
            && join(',', @$header) eq 'team,item,quantity';

    my (%totals, $accepted, $rejected);
    $accepted = $rejected = 0;
    my $record = 1;
    while (my $row = $csv->getline($in)) {
        ++$record;
        my $reason;
        if (@$row != 3) {
            $reason = '列数不是 3';
        } else {
            my ($team, $item, $quantity) = @$row;
            if (!defined($team) || $team !~ /\S/
                || !defined($item) || $item !~ /\S/) {
                $reason = 'team 或 item 为空';
            } elsif (!defined($quantity)
                || $quantity !~ /\A(?:0|[1-9][0-9]{0,8})\z/) {
                $reason = 'quantity 必须是 0 到 999999999 的整数';
            } else {
                $totals{$team}{$item}
                    = ($totals{$team}{$item} // 0) + $quantity;
                ++$accepted;
            }
        }
        if (defined $reason) {
            ++$rejected;
            warn "REJECT record=$record: $reason\n";
        }
    }
    my ($code, $message) = $csv->error_diag;
    die "CSV 结构错误 code=$code: $message\n" unless $code == 2012;
    close $in or die "关闭输入文件失败: $!\n";

    open my $out, '>:encoding(UTF-8)', $output
        or die "无法打开输出文件: $!\n";
    my $writer = Text::CSV->new({
        binary => 1, eol => "\n", auto_diag => 2,
    });
    $writer->print($out, ['team', 'item', 'total_quantity']);
    for my $team (sort keys %totals) {
        for my $item (sort keys %{ $totals{$team} }) {
            $writer->print($out, [$team, $item, $totals{$team}{$item}]);
        }
    }
    close $out or die "关闭输出文件失败: $!\n";
    print "accepted=$accepted rejected=$rejected\n";
    return $rejected ? 2 : 0;
}

my $status = eval { run() };
if ($@) {
    warn "FATAL: $@";
    exit 1;
}
exit $status;
```

### 几个值得对照源码理解的点

`GetOptions` 接收到的 `\$input` 是标量引用，因此能够把参数值填回变量。`--help` 输出用法后正常退出；缺少必需参数则由 `die` 终止本次任务。

`$csv->getline($in)` 返回数组引用。这里的循环按 **CSV 记录** 处理，因此一个字段内即使包含换行，也仍然只是一条记录。日志中的 `record=...` 是包含表头在内的逻辑记录号，不是物理行号。

`$totals{$team}{$item} // 0` 对尚未累计的键使用零；已经累计得到的合法零值会被保留。代码不保证大整数合计无限精确，超出目标 Perl 数值范围的任务应采用合适的数值模块或数据库类型。

循环结束后还要检查解析状态。这里使用的 `Text::CSV` 将正常读到结尾表示为诊断码 `2012`；其他解析错误通过 `error_diag` 取得，再报告失败，避免把截断文件误当成正常结束。

`eval { ... }` 捕获 `die` 抛出的异常，`$@` 保存异常信息。外围将它转换成标准错误上的 `FATAL` 和退出码 `1`。`use strict` 能检查部分容易写错的用法，`warnings` 能提示可疑行为，但它们不代替输入规则和错误处理。

### 执行并观察结果

创建 `records.csv`：

```csv
team,item,quantity
A,bolt,10
B,nut,3
A,bolt,5
```

运行。若模块已装在全局可见目录，保留下面的 `-I` 也不影响查找其他目录：

```bash
perl -I./local/lib/perl5 summarize.pl --input records.csv --output summary.csv > run.log 2> rejected.log
batch_exit=$?
printf 'exit=%s\n' "$batch_exit"
cat summary.csv
```

预期退出码为 `0`，`run.log` 中是 `accepted=3 rejected=0`，`rejected.log` 为空，输出为：

```csv
team,item,total_quantity
A,bolt,15
B,nut,3
```

上面的重定向把标准输出写入 `run.log`，把标准错误写入 `rejected.log`。Bash 中应紧接着保存 `$?`，后续命令会覆盖它。在 PowerShell 中运行 Perl 后，用 `$LASTEXITCODE` 读取该外部进程的退出码。

| 退出码 | 本例含义 | 调用方怎样理解 |
| --- | --- | --- |
| `0` | 所有数据记录通过；或者文件只有正确表头 | 本次处理成功 |
| `2` | 至少一条记录被拒绝；汇总只包含通过的记录 | 结果不完整，需要检查拒绝原因 |
| `1` | 缺文件、表头错误、CSV 结构错误、读写失败等 | 本次处理失败，不能当作新结果已成功生成 |

给输入追加 `A,bolt,-1`，这条记录会被拒绝，退出码为 `2`。将数量写成 `0` 则合法，不能因 Perl 的真假判断误拒绝。

### 示例的边界也要讲清楚

脚本在完整解析输入之后才打开输出文件。因此，CSV 结构错误会保留原有报表；它不会把旧文件自动标记成失效，调用方仍须检查退出码，不能仅凭“文件还在”判断本次成功。

本例直接写结果文件。写入中断或磁盘错误仍可能留下不完整文件；需要保留上一份可用结果时，应先写同目录的临时文件、检查关闭成功，再按目标操作系统的文件替换规则发布。这属于下一步增强，示例没有声称实现多文件事务或故障恢复。

汇总数据按“不同团队与物料组合数”占用内存，并非常量内存。输入非常大、键非常多时，需要另外评估内存和存储方案。本例也没有实现重复记录去重：相同记录出现两次就会累计两次。

对同一个固定输入重复运行，本例会重新计算并覆盖结果，因此结果可保持一致；这不代表对数据库写入、消息发送等外部副作用也自动具备幂等性。

完整 Perl 示例的正常数据、空文件、错误表头、非法数量、带引号和跨行的字段、UTF-8、BOM、截断文件、重复运行和文件路径等情况已经运行验证。新增的 `.ksh` 调用示例也已用 **ksh93u+m 1.0.4** 实测正常、部分拒绝、CSV 结构错误与缺文件四种情况，确认只有 `0` 会进入后续步骤。新增的 shebang 示例与 10 项 UT 也在同一 Linux 环境通过，并确认失败断言会返回非零退出码。Windows 安装与 PowerShell 命令依据官方资料整理，未在实际 Windows 主机上执行验证。

## 知识点回顾

**Perl 5 与 Perl 6 是什么关系？**

原 Perl 6 在 2019 年改名为 Raku，现在与 Perl 5 独立发展。可以把它们理解为有共同历史的两门姐妹语言，而不是把 Raku 当成现有 Perl 5 项目必须升级到的下一版。运行旧脚本时，要确认解释器和语法，不能只看 `.pl` 后缀。

**为什么 shell 会调用 Perl？Java 可以替代这些处理吗？**

shell 便于启动程序和控制顺序，Perl 便于表达文件解析、文本转换和汇总规则。Java 也能实现这些处理。选择哪种方式，要看已有环境、依赖、任务复杂度和团队维护方式；新任务采用 Spring Batch，还可以利用框架统一组织状态、事务与恢复，但普通 JAR 并不自动具备这些能力。

**为什么数组叫 `@items`，读取一个元素时却写 `$items[0]`？**

`@items` 表示整个数组，`$items[0]` 表示其中一个标量元素。符号表达的是这次访问的值的形态，因此访问一个数组元素时使用 `$`。

**为什么 `$count = @items` 得到数量，而 `@copy = @items` 得到元素？**

接收者给右侧表达式提供了不同上下文：赋给标量时，数组在标量上下文中产生元素数量；赋给数组时，在列表上下文中产生各个元素。遇到类似表达式，要同时看它本身和它被放在什么位置。

**为什么用 `||` 给数量字段设置默认值可能出错？**

因为 `0` 和字符串 `"0"` 都是假值，`$quantity || 99` 会把有效的零换成 `99`。如果规则只是“未定义时才用默认值”，应使用 `//`；如果需要知道一个哈希键是否存在，则另外使用 `exists`。

**为什么 `use utf8` 不能代替文件编码设置？**

`use utf8` 告诉 Perl 怎样理解源代码里的字符；文件句柄的 `:encoding(UTF-8)` 告诉程序怎样把外部文件的字节转换成字符。可以理解为，一个描述“程序文件怎么写”，另一个描述“数据文件怎么读写”。

**为什么 CSV 不能直接按逗号拆分？**

因为逗号可能位于带引号的字段内部，字段还可能包含换行或转义双引号。解析器先识别 CSV 的记录和字段边界，随后才能对字段进行数量或格式校验；简单的 `split /,/` 无法可靠处理这些边界。

**为什么文件存在，仍不能证明这次批处理成功？**

文件可能是上一次留下的结果，也可能只是本次写了一部分的文件。本例解析失败时会保留旧报表，拒绝部分数据时则会输出只包含合法记录的汇总。因此，必须一起看退出码、日志和当前运行的结果约定。

**`.ksh` 中“非零就终止”，为什么还要区分 `1` 和 `2`？**

对外层来说，两者都可以是 NG；对排错来说，`1` 表示本例整体失败，`2` 表示有数据记录被拒绝。既保留外层简单的流程控制，又保留子脚本提供的失败原因。外层应该按约定传播失败，而不是记录一句日志后返回 `0`。

**换成 Spring Batch 后，失败恢复和短信去重就自动解决了吗？**

没有。框架提供执行记录、检查点和重试等机制，但仍需正确配置输入读取状态、事务边界和幂等策略。已经发出的短信或邮件也不能靠回滚数据库撤回。同时要把 Job 的执行结果正确映射成进程退出码，外层 `.ksh` 才能继续判断 OK／NG。

**Linux 上能直接运行 `.pl`，是不是就不需要解释器？**

仍然需要。可能是显式执行了 `perl task.pl`，也可能由脚本首行的 `#!` 指定解释器。Linux 环境预先安装了 Perl，不等于操作系统直接执行 Perl 源码。

**Windows 完成 UT 后，为什么还要在 Linux 上验证？**

纯函数的逻辑可能相同，但解释器版本、二进制模块、路径、编码、权限和外部命令可能不同。先验证代码规则，再验证目标环境与实际调用链，才能确认交付后的行为一致。

**JP1、ksh 和 Spring Batch 的区别是什么？**

JP1/AJS 安排什么时候、按什么依赖启动哪些作业；ksh 准备环境并启动进程、返回结果；Spring Batch 管理应用内部的 Job／Step、事务和执行状态。三者协作，结果必须正确传回调度层，才能按约定继续或停止。

## 参考资料

- [Perl 的启动方式与 shebang：perlrun](https://perldoc.perl.org/perlrun)
- [Windows 上的 Perl：perlwin32](https://perldoc.perl.org/perlwin32)
- [Strawberry Perl for Windows](https://strawberryperl.com/)
- [微软 WSL 安装说明](https://learn.microsoft.com/en-us/windows/wsl/install)
- [Test::More](https://perldoc.perl.org/Test::More)、[prove 测试运行器](https://perldoc.perl.org/prove)
- [日立 JP1/AJS3：作业调度与执行管理](https://www.hitachi.co.jp/Prod/comp/soft1/jp1/product/jp1/ajs/index.html)
- [Perl 历史：perlhist](https://perldoc.perl.org/perlhist)
- [Raku 官方 FAQ：命名、语言与实现的关系](https://docs.raku.org/language/faq)
- [Raku grammar 文档](https://docs.raku.org/language/grammars)
- [Cro：Raku 的响应式服务生态实例](https://cro.raku.org/)
- [Bugzilla 的项目历史](https://www.bugzilla.org/about/)、[Apache SpamAssassin](https://spamassassin.apache.org/)
- [Spring Batch 简介与框架定位](https://docs.spring.io/spring-batch/reference/spring-batch-intro.html)
- [Spring Batch 的 chunk 处理](https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing.html)
- [Spring Batch 的启动方式与退出码](https://docs.spring.io/spring-batch/reference/job/running.html)
- [Perl 官方语言概览：perlintro](https://perldoc.perl.org/perlintro)
- [Perl 运算符与上下文：perlop](https://perldoc.perl.org/perlop)
- [Perl 正则表达式：perlre](https://perldoc.perl.org/perlre)
- [Perl Unicode 支持：perlunicode](https://perldoc.perl.org/perlunicode)
- [Text::CSV 的用法与诊断码](https://metacpan.org/pod/Text::CSV)
- [Perl 交互式调试器：perldebug](https://perldoc.perl.org/perldebug)
