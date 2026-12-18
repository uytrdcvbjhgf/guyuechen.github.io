+++
title = '不联网，怎么给 Tera Term 换配色和日文字体？'
date = 2026-12-18T10:18:22+09:00
draft = false
categories = ['ops']
tags = ['teraterm', 'windows']
description = '用日文 Windows 自带的等宽字体和一份手写 INI 调整 Tera Term。附配色预览、4.x 和 5.x 的设置手顺，以及不连服务器的验证方法。'
+++

最近要在封闭环境里用 Tera Term。客户已经装好了软件，我想改的只有两样东西。一个是看久了不太习惯的黑底白字，另一个是读日文日志时用的等宽字体。

在自己的电脑上，下载一套主题再装个编程字体就行。到了现场，手边只有记事本和 Windows 自带的字体。要是只能凭记忆手敲一行，我会记这六个数。

```ini
VTColor=197,200,198,29,31,33
```

这是主配置里的一行。前三个数是文字的 RGB，后三个数是背景的 RGB。字体从 **ＭＳ ゴシック，12 pt** 开始试。即使不能改文件，也可以在窗口里直接填这两组数。

## 先看效果，再决定要改多少

切换下面三档，留意 `logs/` 这一段蓝字。

<style>
#tt-colors {margin: 1rem 0 1.3rem; font-size: .9em}
#tt-colors input {position: absolute; width: 1px; height: 1px; clip-path: inset(50%)}
#tt-colors label {display: inline-block; cursor: pointer; border: 1px solid var(--border); border-radius: 8px; padding: .35em .7em; margin: 0 .2em .7em 0; font-size: .92em}
#tt-colors input:checked + label {background: var(--primary); color: var(--theme); border-color: var(--primary)}
#tt-colors input:focus-visible + label {outline: 2px solid currentColor; outline-offset: 3px}
#tt-colors .screen {padding: 1.15em; border-radius: 10px; color: #c5c8c6; background: #1d1f21; font: clamp(13px, 3.4vw, 16px)/1.85 Consolas, "MS Gothic", monospace; overflow-x: auto; white-space: nowrap; --dir: #4040c0; --ok: #00c000; --err: #c00000}
#tt-colors .screen div:nth-child(2) {margin-bottom: .85em}
#tt-original:checked ~ .screen {background: #000; color: #fff}
#tt-night:checked ~ .screen {--dir: #81a2be; --ok: #b5bd68; --err: #e07b77}
#tt-colors .dir {color: var(--dir)}
#tt-colors .ok {color: var(--ok)}
#tt-colors .err {color: var(--err)}
</style>

<div id="tt-colors" role="radiogroup" aria-label="Tera Term 配色对比">
<input type="radio" name="tt-look" id="tt-original"><label for="tt-original">黑底白字</label>
<input type="radio" name="tt-look" id="tt-normal"><label for="tt-normal">只改普通色</label>
<input type="radio" name="tt-look" id="tt-night" checked><label for="tt-night">再调 ANSI</label>
<div class="screen" lang="ja">
<div>$ ls</div>
<div><span class="dir">logs/</span> &nbsp; <span class="dir">conf/</span> &nbsp; readme.txt</div>
<div>09:00 &nbsp; <span class="ok">OK</span> &nbsp; ファイル読込</div>
<div>09:01 &nbsp; <span class="err">NG</span> &nbsp; 件数不一致</div>
<div>09:02 &nbsp; -- &nbsp; 処理終了</div>
</div>
</div>

这里用同一段虚构输出模拟颜色变化。普通字色由 `VTColor` 决定。假如 `ls` 指定用 ANSI 蓝色显示目录，改完 `VTColor`，目录名还是原来的蓝色。第三档把调色板里的蓝色也调亮了。纯文本里的 `OK` 和 `NG` 本身不会触发着色。

**只想换掉黑底白字，调完窗口颜色就可以跳到字体设置。** 想把目录名和提示色一起调好，再按版本选一份配置。

## 不碰配置文件，先在当前窗口试色

以下操作都在本机完成。找一个未连接的 Tera Term 窗口，出现「新しい接続」时点「キャンセル」。现场如果用颜色区分本番、検証等环境，先保留约定的识别色。只允许临时调整时，跳过保存步骤。

1. 打开「設定 → ウィンドウ…」（Setup → Window）。
2. 在「カラー」里，把「属性」选为「標準」（Normal）。
3. 点「文字」（Text），把「赤・緑・青」依次设为 `197 / 200 / 198`。
4. 点「背景」（Background），依次设为 `29 / 31 / 33`，点「OK」。

这组灰黑底参考了 Tomorrow Night。想试试别的风格，也可以直接在同一个窗口换下面的数值。

| 配色 | 文字 RGB | 背景 RGB |
| --- | --- | --- |
| 深灰，本文示例 | 197, 200, 198 | 29, 31, 33 |
| 深蓝，偏冷 | 216, 222, 233 | 46, 52, 64 |
| 暖白，适合光线充足的房间 | 56, 58, 66 | 248, 246, 239 |

如果改完后粗体字背后还留着一块纯黑，检查「常に標準の背景色を使う」（Always use Normal text's BG）。勾上后，粗体、闪烁和 URL 等属性会沿用普通文字的背景色。

## 用记事本手写一份配色

先从「ヘルプ → Tera Term について」看版本，再打开「設定 → その他の設定…」（Additional settings）。**有「テーマ」标签就用独立主题文件，没有就用现有设置的副本。** Tera Term 从 5.2 开始提供这个标签。

网上有些配色插件把好几套主题写在一起，用 `Theme_1`、`VTColor_1`、`Theme_2` 区分。这里直接用 Tera Term 自带的功能，一个文件放一套配色，键名不带编号。

| 文件 | 识别标记 | 从哪里读取 |
| --- | --- | --- |
| 独立主题 `Night.ini` | `[Color Theme]` | テーマ → Theme Editor |
| 个人主配置 `MyTerm.ini` | `[Tera Term]` | 設定 → 設定の読み込み |

### 5.2 及以后，单独保存 Night.ini

先看安装目录里有没有 `theme\color`。有的话，里面的 `Dracula.ini`、`Solarized Dark.ini` 也可以直接用下面的步骤预览。想自己调颜色，就在允许保存个人设置的目录里新建 `Night.ini`。

在记事本里选择「名前を付けて保存」，文件类型选「すべてのファイル」，确认扩展名没有变成 `.ini.txt`。保存为 UTF-8 无 BOM 即可。用日文输入法手敲时，尤其要留意逗号和等号都用半角。

```ini
[Color Theme]
Theme=Night
VTColor=1,1,197,200,198,29,31,33
BoldColor=1,1,240,198,116,29,31,33
BlinkColor=1,1,224,123,119,29,31,33
ReverseColor=1,1,29,31,33,197,200,198
URLColor=1,1,138,190,183,29,31,33
VTUnderlineColor=1,1,138,190,183,29,31,33

ANSIColor=1
Back=29,31,33
Red=255,154,146
Green=196,218,134
Yellow=255,216,146
Blue=164,202,247
Magenta=218,182,231
Cyan=159,223,214
Fore=235,237,235

DarkBack=119,127,136
DarkRed=224,123,119
DarkGreen=181,189,104
DarkYellow=240,198,116
DarkBlue=129,162,190
DarkMagenta=178,148,187
DarkCyan=138,190,183
DarkFore=197,200,198
```

和文章开头相比，`VTColor` 前面多了一组 `1,1,`。在独立主题文件里保留这两个标志位，后面照旧填文字和背景两组 RGB。

这份文件把 16 色拆成一行一种。手敲时漏掉一个逗号，也容易定位。比如目录名太暗，就找 `Blue` 和 `DarkBlue`。实际用到哪个蓝色，取决于终端的颜色模式和程序发来的色号。程序直接指定 RGB 值时，调这张 16 色表就不起作用了。

1. 在「設定 → その他の設定… → テーマ」里勾选「Enable」，打开「Theme Editor」。
2. 进入「プレビュー/ファイル」（Preview/File），点「読み込み」（Load），选 `Night.ini`。
3. 点「Preview」看效果。不满意用「Undo」撤回，满意就点「OK」确认。
4. 希望下次启动也生效，就在「テーマ」页的「Startup」选择「固定テーマ（テーマファイル指定）」，指定同一份 `Night.ini`。确认后按后文的步骤保存个人设置。

**主题编辑器里的「保存」只管主题。** 字体和启动时要加载的文件路径都保存在 Tera Term 的主配置里。两份文件要分开保存。

### 4.x 或没有「テーマ」标签，用个人配置副本

1. 打开「設定 → 設定フォルダ…」，记下当前「Tera Term 設定ファイル」的完整路径。现场的启动快捷方式可能指定了另一份 INI。
2. 在允许保留个人配置的前提下，把当前配置复制为同目录下的 `MyTerm.ini`。目录只读时，直接用前面的窗口设置即可。
3. 用记事本打开副本，找到已有的 `[Tera Term]` 段，按键名替换下面几项。保留文件原编码和其他设置。

```ini
VTColor=197,200,198,29,31,33
VTBoldColor=240,198,116,29,31,33
VTBlinkColor=224,123,119,29,31,33
VTReverseColor=29,31,33,197,200,198
URLColor=138,190,183,29,31,33
```

手敲时可以先只换第一行。主配置的 `VTColor` 正好六个数，独立主题里开头的 `1,1,` 在这里要去掉。粗体色的键名也从 `BoldColor` 变成了 `VTBoldColor`。

4. 保存副本，回到未连接的窗口，用「設定 → 設定の読み込み…」（Restore setup）选择 `MyTerm.ini`。
5. 想把深蓝色也调亮，打开「設定 → その他の設定… → 表示」（Visual），在「ANSI color」里调蓝色。可以先试 `129 / 162 / 190`，再看目录名是否清楚。

主配置里的 `ANSIColor` 每四个数是一组，依次为色号、红、绿、蓝。别用独立主题里的 `ANSIColor=1` 覆盖这行。只改一两个颜色时，直接在「表示」里选色最省事。

<details>
<summary>需要整套 16 色时，展开查看 MyTerm.ini 里的对应写法</summary>

在 `[Tera Term]` 段里替换原有的 `ANSIColor` 整行。下面从 0 到 15 共 16 组，组与组之间加了空格方便核数，实际文件中间不要换行。

```ini
ANSIColor=0,29,31,33, 1,255,154,146, 2,196,218,134, 3,255,216,146, 4,164,202,247, 5,218,182,231, 6,159,223,214, 7,235,237,235, 8,119,127,136, 9,224,123,119, 10,181,189,104, 11,240,198,116, 12,129,162,190, 13,178,148,187, 14,138,190,183, 15,197,200,198
```

保存后重新读取 `MyTerm.ini`。这一步放在字体调整之前，避免重新读取时把刚选好的字体也换回去。

</details>

## 日文 Windows 上，字体怎么选

打开「設定 → フォント」。如果还有一层子菜单，选「フォント…」。如果打开的是设置页，在「VTウィンドウフォント」下点「選択…」。「ダイアログフォント」管的是对话框里的字。

| 平时看的内容 | 字体 | 建议起点 |
| --- | --- | --- |
| 日文日志、半角英数和全角假名混排 | ＭＳ ゴシック（MS Gothic） | 12 pt |
| 汉字笔画容易挤在一起 | BIZ UDゴシック（BIZ UDGothic） | 12 pt |
| 主要看英文代码、路径和数字 | Consolas | 11～12 pt |

我会先试 **ＭＳ ゴシック**。下拉列表里那个多了一个 P 的「ＭＳ Ｐゴシック」是比例字体，排固定宽度的表格时容易对不齐。BIZ UD 也选不带 P 的版本。它属于 Windows 的日文补充字体，现场机器上有就用。Consolas 适合看英数字，遇到日文要确认有没有缺字或错位。

## 保存到个人配置

调好后用「設定 → 設定の保存…」（Save setup），保存到允许使用的个人主配置 `MyTerm.ini`。如果对话框默认显示的是客户准备的 `TERATERM.INI`，记得先改文件名。个人副本也可能带有连接历史等现场信息，留在规定的环境内。

下次按原来的方式启动，先看「設定フォルダ」里实际加载的是哪一份。**另存为新文件不会自动改变启动入口。** 如果仍然指向原配置，可以在连接前用「設定の読み込み…」载入个人副本。需要还原时，同样从这里读回原配置，或关掉测试窗口，按原来的入口重新打开。

## 不连服务器，怎么知道调好了

用记事本在本地写一份 `check.log`，换行用 Windows 的 CRLF，文件编码与当前终端的接收编码保持一致。下面三行每个字段都占四个半角字符的宽度。

```text
|AB12|O0Il|0001|
|東京|日付|0002|
|A1号|半角|0003|
```

在未连接的窗口里点「ファイル → ログを再生…」（Replay Log），选择自己写的 `check.log`。回放会另开窗口，原窗口里临时调好的颜色和字体不会自动带过去。只做临时调整的话，可以先回放，再在回放窗口里试色和换字体。

如果现场允许从命令行启动 Tera Term，也可以在本机的命令提示符里同时指定个人配置和回放文件。下面三个路径都要换成本机的实际路径。

```bat
"C:\Tools\TeraTerm\ttermpro.exe" /F="C:\Work\MyTerm.ini" /R="C:\Work\check.log"
```

`/F` 指向主配置 `MyTerm.ini`，`/R` 指向本地测试文件。独立主题 `Night.ini` 的路径由主配置里的「Startup」指定。

我会看两处。第一行能不能分清字母 O、数字 0、大写 I 和小写 l，三行的竖线能不能上下对齐。如果日文整段变成乱码，先核对测试文件编码。只有个别字变成方框，再换日文字体试试。

这份纯文本可以检查普通字色、背景和字体。要看 ANSI 色，需要带颜色控制序列的输出，光把日志级别写成 `ERROR` 是看不到红色的。

## 官方手册

- Tera Term 5 的[主题文件格式](https://teratermproject.github.io/manual/5/ja/setup/theme.html#ColorTheme)、[主题设置](https://teratermproject.github.io/manual/5/ja/menu/setup-additional-theme.html)和[主题编辑器](https://teratermproject.github.io/manual/5/ja/menu/setup-additional-visual-theme.html)
- Tera Term 4 的[窗口设置](https://teratermproject.github.io/manual/4/ja/menu/setup-window.html)、[字体设置](https://teratermproject.github.io/manual/4/ja/menu/setup-font.html)和[主配置字段](https://teratermproject.github.io/manual/4/ja/setup/teraterm-ini.html#VTColor)
- Tera Term 的[命令行参数](https://teratermproject.github.io/manual/5/ja/commandline/teraterm.html#f)和[版本变更记录](https://teratermproject.github.io/manual/5/ja/about/history.html#teraterm_5.2)
- Microsoft 的 [Windows 10 字体清单](https://learn.microsoft.com/en-us/typography/fonts/windows_10_font_list)和 [Windows 11 字体清单](https://learn.microsoft.com/en-us/typography/fonts/windows_11_font_list)
