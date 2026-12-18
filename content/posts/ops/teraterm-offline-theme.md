+++
title = '给封闭环境里的终端快速换个新主题'
date = 2026-12-18T10:18:22+09:00
draft = false
categories = ['ops']
tags = ['teraterm', 'windows']
description = '在 Tera Term 5 里手动设置 Night 配色、9 pt 等宽字体和初始窗口大小。'
+++

现场已装好 Tera Term 5。打开「設定 → 設定フォルダ」，找到当前使用的 `TERATERM.INI`，备份后用记事本修改以下三处。已有的段名和键名直接复用。

## 配色

我在 Theme Editor 里预览正常，点完「OK」却又变回了黑底白字。后来直接在 `TERATERM.INI` 的 `[BG]` 段指定主题文件，重启后配色就保留了。

```ini
[BG]
BGEnable=1
BGThemeFile=C:\Work\Night.INI
```

把示例路径换成 `Night.INI` 的完整路径。没有现成的主题文件，就用记事本把下面的配色另存为 `Night.INI`，文件类型选「すべてのファイル」。

<details>
<summary>展开 Night.INI 完整配色（深灰底、浅灰字）</summary>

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

</details>

## 字体

在这台终端上看 Linux 命令和日志，我试下来 **9 pt（`-12`）** 最合适。以 Cascadia Mono 为例，在 `[Tera Term]` 段修改 `VTFont`。

```ini
VTFont=Cascadia Mono,0,-12,0
```

如果日文显示不全，可以换成 `VTFont=ＭＳ ゴシック,0,-12,128`。

## 初始窗口大小

同样在 `[Tera Term]` 段设置 `TerminalSize`，先写列数，再写行数。下面以 **120 列 × 40 行** 为例。

```ini
TerminalSize=120,40
SaveVTWinPos=off
```

`SaveVTWinPos=off` 让 Tera Term 退出时不再记住临时调整的窗口大小和位置。保存文件，重新启动 Tera Term 即可。
