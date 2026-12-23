+++
title = '用惯了 IntelliJ IDEA，只能用 Eclipse 时怎么快速上手？'
date = 2026-12-23T18:32:52+09:00
draft = false
categories = ['java']
tags = ['java', 'idea', 'eclipse', 'maven']
description = '从导入 Maven 多模块工程到追踪一次方法调用，顺手解决 Eclipse 里成片的红叉。'
+++

用惯了 IntelliJ IDEA，换到客户准备好的封闭开发环境，只能用日文版 Eclipse。导入工程，等了好久，左边一排红叉。最让我困惑的是，命令行里 Maven 明明已经 `BUILD SUCCESS`，Eclipse 却报了九万多条错误。

后来我在「Maven → 注釈処理」里换了一个选项，等工作区重新构建完，错误就只剩几百条了。再按路径一看，剩下的全在测试目录。

如果再给我一台这样的机器，我会按下面的顺序来。全程用现成的 Git、JDK、Maven 和 Eclipse，快捷键按 Windows 默认键位写。

## 先把工作台收拾成自己熟悉的样子

我习惯左边找文件，中间看代码，底部看编译和运行结果。切到 Java 透视图（Perspective），把视图标签拖到顺手的位置就行。

| 位置 | 保留的视图 | 用途 |
| --- | --- | --- |
| 左边 | パッケージ・エクスプローラー | 看包、源码目录和 Maven 依赖 |
| 中间 | Java 编辑器 | 双击标签页最大化，再双击还原 |
| 底部 | 問題、コンソール、JUnit | 分别看编译错误、运行日志和测试结果 |

我先关掉了常驻的 Outline 和 Git 仓库视图。想看当前类的方法，按 `Ctrl + O` 就够了。关掉的视图随时可以从「ウィンドウ → ビューの表示 → その他…」找回来。

这里我走过一个弯路。装了静态分析插件的 Eclipse 里，可能有两个都叫「問題」的窗口。要找编译错误，打开「一般 → 問題」，认准「説明、リソース、パス、タイプ」这几列。点进窗口按 `Ctrl + M` 放大，再按一次还原。

## 一个 Git 仓库，为什么左边有几十个工程？

在 IDEA 里我习惯打开仓库根目录，再看各个 Module。Eclipse 的 Workspace 可以同时容纳多个 Project。一个仓库里有几十个 `pom.xml`，导入后就可能在左边看到几十个并列的工程。

第一次检出时可以直接指定一个短目录名。远端仓库名里有日文，复制来的 URL 又经过百分号编码，本地目录名很容易变得特别长。

```powershell
git clone "仓库地址" C:\work\demo
cd C:\work\demo
git status -sb
mvn -v
```

先看分支和工作目录，再核对 Maven 使用的 JDK。Eclipse 里对应的入口是「ウィンドウ → 設定 → Java → インストール済みの JRE」。项目要求 Java 21 的话，再看工程下的 JRE 系统库是否也指向 Java 21。

我这次还碰到了大量绿色的 `deleted`，同时同名目录又被列在 `Untracked files` 下面。遇到这种情况，先用 `git diff --cached --shortstat` 看暂存区，用 `git diff --shortstat` 看未暂存的改动。直接清理未跟踪文件有可能把仍在磁盘上的源码删掉。

我先用 `git fetch origin` 和 `git branch -vv` 核对了最新的跟踪分支。因为是刚搭的环境，没有自己的改动和提交要留，我才把本地恢复到远端版本，再用 `git clean -nd` 预览剩下的未跟踪文件。**先弄清楚哪些文件属于自己，再决定删什么。**

### 先确认项目从哪里开始构建

根目录没有 `pom.xml` 时，先读 README 和项目提供的构建脚本。父 POM 可以管理依赖版本，只有声明了子模块的聚合 POM 才能按模块关系把它们一起构建起来。

我这里用的是团队提供的批处理。它依次安装父 POM、共通模块和业务模块。漏掉这一步，单独编译业务模块时就可能找不到内部的 `SNAPSHOT` 包。看到脚本打印 `finish` 也别急着关窗口，先确认每个模块的日志里有没有 `BUILD FAILURE`。

在 Eclipse 里选择「ファイル → インポート → Maven → 既存 Maven プロジェクト」，根目录选仓库。等它扫描出各个 POM，确认需要的工程都已选中，再完成导入。

- `F5` 刷新磁盘上发生变化的文件。
- `Alt + F5` 更新 Maven 工程配置，作用接近 IDEA 的 Reload All Maven Projects。
- 只想看负责的模块时，用 Working Set（ワーキング・セット）筛选。直接关闭工程可能让其他模块失去工作区里的依赖。

## 最有用的一个选项，JDT APT

在「問題」里按「タイプ」排序，我看到了大量相似的报错。

```text
No implementation was created for OrderConverter
due to having a problem in the erroneous element ...
```

这里的 `OrderConverter` 是一个示例。用过 MapStruct 的人应该很熟悉这种接口。

```java
@Mapper(componentModel = "spring")
public interface OrderConverter {
    OrderDto toDto(Order order);
}
```

平时只写一个转换方法，编译时 MapStruct 的注解处理器会根据接口和两端的类型生成 `OrderConverterImpl`。如果 `OrderDto` 本身就解析不了，处理器也可能没法生成实现类。报错里提到的 `erroneous element` 往往比接口名更值得先看。

**那为什么命令行能过，编辑器却一片红？**

命令行执行 Maven 构建时，编译插件通常调用 JDK 的 `javac`。在 Eclipse 里按下保存，工作区的增量编译通常由 Eclipse 自己的 Java 编译器 ECJ 完成。两边都要能找到相应的处理器、读到参数，并识别生成的源码。

这次我改的是下面这个位置。

1. 打开「ウィンドウ → 設定 → Maven → 注釈処理」。
2. 从标有 `maven-processor-plugin のみ` 的委托模式，切换到 **「JDT APT を自動的に構成する」**。
3. 点「適用して閉じる」。如果工程配置没有自动刷新，选中相关工程，按 `Alt + F5` 更新。
4. 等「進行状況」里的构建任务结束，再看「問題」。

APT 指注解处理。选中自动配置后，Eclipse 的 Maven 集成插件会根据它能识别的 POM 配置，为 JDT 设置注解处理器路径、参数和生成源码目录。这样，保存文件触发的增量编译也能使用这些配置。

一个共通类型解析失败，几十个引用它的类都可能跟着报错。恢复上游类型的解析后，下游的错误会成批消失。这也解释了为什么改动这么小，前后的数字却差得这么大。

这里有两个容易误判的地方。

- 「Java 6 プロセッサー」是 Eclipse 对这类注解处理器的标记。看到它可以继续使用项目指定的 JDK 21。
- 如果仍有报错，右键工程，打开「プロパティー → Java コンパイラー → 注釈処理 → ファクトリー・パス」，核对处理器。再到 `target/generated-sources/annotations` 等实际输出目录确认有没有生成对应的 Java 文件。团队使用其他处理方式时，以工程配置为准。

## 剩下的红叉要不要管？

我把「パス」这一列拉宽，发现剩下的错误都在 `src/test/java`。回头看团队的初始化脚本，答案就很清楚了。它使用了 `-Dmaven.test.skip=true`，这次构建根本没验证测试代码能不能编译。

| 想确认什么 | 在对应模块的 POM 所在目录执行 |
| --- | --- |
| 主代码能否编译 | `mvn compile` |
| 测试代码能否编译，暂不运行 | `mvn test-compile "-Dmaven.test.skip=false"` |
| 执行一个 JUnit 测试类 | `mvn -Dtest=OrderServiceTest test` |

日文的「XXX を型に解決できません」对应 `XXX cannot be resolved to a type`，跟 IDEA 里的 `Cannot resolve symbol` 很像。先按 `Ctrl + Shift + T` 搜索这个类型，再确认它在哪个模块、哪个源码目录下。

有些测试运行时确实需要本地数据库。但如果 `test-compile` 已经报 `cannot find symbol`，连测试方法都还没开始执行。这时该查的是类型、方法签名和测试依赖。

我最后沿用了团队的初始化方式，记下已有的测试编译错误。轮到自己改某个模块时，先确认相关测试原本能否编译，改完后再验证，免得把自己引入的问题也当成老毛病。

## 拿一个需求练手，顺着接口追到实现

假设要改一段订单校验逻辑。只知道接口名，我会先按 `Ctrl + Shift + T` 搜到它，把光标放在方法上，按 `Ctrl + T` 看实现层次。找到实现后，按 `Ctrl + Alt + H` 看谁调用了它，读完再用 `Alt + ←` 回到刚才的位置。

要验证修改，可以在方法左侧的标尺上双击打断点，右键相关测试类，选「デバッグ → JUnit テスト」。停住后，`F5` 进入方法，`F6` 执行下一行，`F8` 继续跑。在 IDEA 里习惯用 `F8` 单步跳过的人，第一次很容易直接跑到下一个断点。

| 想做的事 | IntelliJ IDEA | Eclipse |
| --- | --- | --- |
| 按类名查找 | `Ctrl + N` | `Ctrl + Shift + T` |
| 按文件名查找 | `Ctrl + Shift + N` | `Ctrl + Shift + R` |
| 跳到声明 | `Ctrl + B` | `F3` |
| 查看实现 | `Ctrl + Alt + B` | `Ctrl + T` 后选择实现 |
| 查找引用 | `Alt + F7` | `Ctrl + Shift + G` |
| 查看当前类的方法 | `Ctrl + F12` | `Ctrl + O` |
| 快速修复 | `Alt + Enter` | `Ctrl + 1` |
| 整理 import | `Ctrl + Alt + O` | `Ctrl + Shift + O` |
| 重命名 | `Shift + F6` | `Alt + Shift + R` |
| 格式化 | `Ctrl + Alt + L` | `Ctrl + Shift + F` |

最后一个快捷键我会晚一点再用。先在「Java → コード・スタイル → フォーマッター」确认团队的格式化配置。接手老代码时，最怕明明只改了一行，打开 Git Diff 却发现整份文件都变了。
