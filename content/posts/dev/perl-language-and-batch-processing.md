+++
title = 'Perl：从语言机制到 CSV 批处理'
date = 2026-12-04T08:30:27+09:00
draft = false
categories = ['automation']
tags = ['perl', 'automation']
description = '通过可运行的 CSV 汇总脚本，理解 Perl 的变量与上下文、引用、正则、文件编码、模块和错误处理，并用实际输入验证批处理的退出码与失败边界。'
+++

一个程序每天读取一份 CSV，检查数量字段，按团队和物料汇总，再把结果交给另一个程序。真正需要弄清楚的事情包括：输入是什么编码、带逗号的字段怎么解析、`0` 为什么会被判断为假、坏数据能否跳过，以及调用方怎样知道这次处理是否完整成功。

Perl 很适合用这样的任务来学习。它的字符串、正则表达式、数组和哈希可以直接配合文件与操作系统接口使用，几行代码就能产生结果；随着规则增加，变量上下文、隐式转换和错误处理也会直接影响结果是否正确。

本文以 **Perl 5 的语言机制和一个可运行的 CSV 批处理脚本** 为主线。目标是能够阅读常见脚本，解释关键表达式的含义，并独立运行、修改和排查一个小程序。示例使用通用数据，不涉及具体项目的内部业务。

## Perl 为什么常出现在文件处理和批处理里

Perl 由 Larry Wall 在 1987 年发布，最初与 UNIX 环境中的文本处理、报表生成和系统管理工作密切相关。Perl 5 从 1994 年开始发展，至今仍是大量既有脚本使用的语言。学习资料中的 **Raku** 曾以 Perl 6 的名称发展，后来独立命名；它与这里使用的 Perl 5 有不同的语言和运行环境。

Perl 是动态类型语言。运行 `perl script.pl` 时，解释器先处理编译阶段，再执行程序；语法错误往往会在正常业务代码运行前暴露。项目中通常能看到 `.pl` 脚本、`.pm` 模块，以及加载模块的 `use` 语句。

它常承担以下工作：

| 工作 | 常见技术内容 |
| --- | --- |
| 日志与文本提取 | 正则匹配、字段提取、计数、筛选 |
| 文件交换与报表 | CSV 解析、编码转换、字段校验、格式输出 |
| 批处理中的一个步骤 | 命令行参数、标准输入输出、退出码 |
| 系统之间的数据衔接 | 文件读写、调用外部程序、使用数据库或网络模块 |

这些能力可以组合，但代码简短不等于规则简单。Perl 允许很多简写，同一表达式还可能受上下文影响。维护时最值得坚持的是：**明确数据结构、明确编码、明确错误的处理结果。**

## 先让解释器和依赖可确认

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

下方命令示例使用 Bash。Windows 上可以直接通过 `perl summarize.pl ...` 调用脚本；重定向、退出码读取等操作则要按所用终端调整。在旧代码环境里，先核对版本和依赖，再决定采用哪种写法。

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

## 调用外部程序时，退出码仍是接口的一部分

脚本经常需要调用另一个程序。可以优先用多参数形式的 `system` 分开传递程序名和参数，减少自己拼接 shell 字符串带来的引用与转义问题。涉及管道、重定向以及不同操作系统的参数处理时，仍要明确使用哪个执行机制。

`system` 会等待子进程结束，它的返回状态需要区分启动失败、信号终止和子进程返回失败。POSIX 下常通过 `$? >> 8` 取正常退出的退出码，但启动失败时返回 `-1`，不能一律右移后就当成业务返回值。需要捕获输出时，应选择适合的管道或进程接口。

对于自己的批处理程序，最好让正常结果、诊断日志、退出码承担不同职责：标准输出给使用者或上游读取结果，标准错误报告异常，退出码表示调用方应该如何判断这次执行。

## 怎样阅读和调试一份现有 Perl 脚本

拿到代码后，可以沿着这个顺序阅读：**启动参数 → 加载模块 → 输入边界 → 主要数据结构 → 业务变换 → 输出与退出码**。遇到难懂的一行简写，先拆成变量赋值，再确认每个表达式所在的上下文。

```bash
perl -I./local/lib/perl5 -c summarize.pl
perl -I./local/lib/perl5 -d summarize.pl --input records.csv --output summary.csv
```

`-c` 检查编译是否通过，但仍会执行 `use`、`BEGIN` 等编译阶段代码，不能当成完全无副作用的静态扫描。`-d` 启动交互式调试器；常用命令包括 `n` 单步越过、`s` 进入函数、`p` 查看表达式、`x` 查看复杂结构、`c` 继续、`q` 退出。

调试本例时，可以在调试器中用 `b summarize.pl:行号` 设置断点，检查 `$row`、`$reason` 和 `%totals`。先确认一条输入记录为什么被接受或拒绝，再追最终汇总结果，通常比只看最终数字更容易定位问题。

本文实际运行检查了正常数据、空文件、仅表头、错误表头、非法数量与空字段、带逗号和跨行的字段、日文 UTF-8、BOM、未闭合引号、解析失败时保留旧报表、同一输入重复执行，以及输入输出指向同一文件和缺少文件等情况。这里只描述已验证的 Linux 环境结果，Windows 环境仍应运行同样的样例核对文件和编码行为。

## 学完以后应能解释的问题

可以用下面几个问题检查是否真正理解了这条主线：

1. 为什么数组叫 `@items`，读取一个元素时却写 `$items[0]`？
2. 为什么 `my $count = @items` 得到数量，而 `my @copy = @items` 得到元素？
3. 为什么对数量字段用 `||` 设置默认值可能产生错误？
4. 为什么 `use utf8` 不能代替文件句柄上的编码设置？
5. 为什么带引号的 CSV 不能直接用逗号拆分？
6. 为什么这次输出文件存在，仍不能证明这次批处理成功？

能回答这些问题，并用不同输入解释脚本的结果，就可以继续独立修改校验规则、汇总维度和输出格式。

## 参考资料

- [Perl 官方语言概览：perlintro](https://perldoc.perl.org/perlintro)
- [Perl 运算符与上下文：perlop](https://perldoc.perl.org/perlop)
- [Perl 正则表达式：perlre](https://perldoc.perl.org/perlre)
- [Perl Unicode 支持：perlunicode](https://perldoc.perl.org/perlunicode)
- [Text::CSV 的用法与诊断码](https://metacpan.org/pod/Text::CSV)
- [Perl 交互式调试器：perldebug](https://perldoc.perl.org/perldebug)
