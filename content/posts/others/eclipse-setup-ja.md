+++
title = 'Eclipse 初期設定手順（Java・Maven）'
date = 2026-12-23T18:32:52+09:00
draft = false
url = '/notes/eclipse-51ca280f7882fc28dbfb/'
categories = ['java']
tags = ['java']
description = ''
robotsNoIndex = true
searchHidden = true
ShowPostNavLinks = false
ShowToc = false
ShowCodeCopyButtons = true
hideMeta = true
disableShare = true
comments = false
comments_disabled = true

[_build]
list = 'never'
render = 'always'
+++

````markdown
# Eclipse 開発環境セットアップ手順

`[PROJECT_NAME]` などの角括弧付きの項目は、実行前に括弧ごと実際の値に置き換える。コマンドは Windows PowerShell で実行する。

## 1. 前提環境

| 項目 | バージョン |
| --- | --- |
| OS | Windows 11 |
| Eclipse | Pleiades 2025-03（Eclipse 4.35） |
| Java | JDK 21 |
| Maven | 3.9 系 |
| Lombok | 1.18 系 |
| MapStruct | 1.6 系 |

## 2. Git リポジトリの取得

Windows のパス長を抑えるため、`[PROJECT_NAME]` には短いローカルフォルダー名を指定する。取得済みの場合は、リポジトリのルートで 2.1 から進める。

```powershell
git clone -b "[BRANCH_NAME]" "[REPOSITORY_URL]" "C:\work\[PROJECT_NAME]"
Set-Location -LiteralPath "C:\work\[PROJECT_NAME]"
```

### 2.1. 長いパスの設定

```powershell
git config --get core.longpaths
```

長いパスに対応する必要がある場合は、対象リポジトリで以下を実行する。

```powershell
git config --local core.longpaths true
```

### 2.2. ブランチと差分の確認

```powershell
git fetch origin
git status -sb
git branch -vv
git rev-list --left-right --count 'HEAD...@{u}'
```

作業ブランチが `[BRANCH_NAME]`、追跡先が `origin/[BRANCH_NAME]` であることを確認する。コミットが同期済みの場合、最後のコマンドは `0 0` を返す。

大量の `deleted` と `Untracked files` が同時に表示された場合は、先に差分を確認する。

```powershell
git diff --cached --shortstat
git diff --shortstat
git ls-files --deleted
```

**復旧が必要な場合のみ**、追跡先を確認し、ローカルの変更と独自コミットを破棄してよい場合に限り `git reset --hard '@{u}'` を実行する。未追跡ファイルは `git clean -nd` で削除対象を確認し、すべて不要な場合のみ `git clean -fd` で削除する。最後に `git status` で状態を確認する。

## 3. Maven 初回ビルド

### 3.1. 実行環境の確認

`mvn -v` を実行し、Java version が 21 であることを確認する。

### 3.2. 全モジュールの一括ビルド

Eclipse を閉じ、リポジトリのルートで既存の一括ビルド用 BAT を実行する。`[BUILD_SCRIPT]` には拡張子を含むファイル名を指定する。

```powershell
& ".\[BUILD_SCRIPT]"
```

依存関係があるため、BAT に定義された実行順序を維持する。初回は各モジュールで次のコマンドに相当する処理を行う。集約用 POM がないルートでの直接実行は不要。

```powershell
mvn clean install "-Dmaven.test.skip=true" "-Dmaven.javadoc.skip=true"
```

### 3.3. 結果の確認

`[LOG_PATTERN]` には今回のビルドログを抽出するパターンを指定する。成功件数が対象モジュール数と一致し、失敗ログがないことを確認する。

```powershell
(Select-String -Path ".\[LOG_PATTERN]" -Pattern 'BUILD SUCCESS' -List).Count
Select-String -Path ".\[LOG_PATTERN]" -Pattern 'BUILD FAILURE' -List
```

複数のモジュールが失敗した場合は、実行順が最も早い失敗ログから調べる。

## 4. Eclipse 初期設定

「ウィンドウ → 設定」を開く。

### 4.1. JDK

「Java → インストール済みの JRE」で JDK 21 の登録先を確認する。

### 4.2. Maven

「Maven → ユーザー設定」で `settings.xml` とローカルリポジトリの参照先を確認する。コマンドラインと同じローカルリポジトリを使用する。既定の場所は `%USERPROFILE%\.m2\repository`。

### 4.3. 注釈処理（重要）

「Maven → 注釈処理」で **「JDT APT を自動的に構成する」** を選択し、「適用して閉じる」を押す。

Maven のビルドが成功しても、Eclipse の増分ビルドでは MapStruct の実装クラスを生成できない場合がある。JDT APT の自動構成を有効にすると、Maven 連携機能が POM から読み取った注釈処理の設定を Eclipse 側にも反映する。

### 4.4. Lombok

「ヘルプ → Eclipse IDE について」で Lombok が読み込まれていることを確認する。必要に応じて `eclipse.ini` の `-javaagent:lombok.jar` などの指定を確認する。

## 5. Maven プロジェクトのインポート

1. 「ファイル → インポート → Maven → 既存 Maven プロジェクト」を開く。
2. リポジトリのルートを指定し、対象の全モジュールを選択する。
3. 「完了」を押し、バックグラウンド処理の完了を待つ。

依存先のプロジェクトは開いたままにする。表示を絞る場合はワーキング・セットを使う。

## 6. Maven プロジェクトの更新

取り込み済みの場合や設定変更後は、パッケージ・エクスプローラーで以下を順に実行する。

| 操作 | ショートカット |
| --- | --- |
| 全プロジェクトを選択 | Ctrl + A |
| リフレッシュ | F5 |
| Maven プロジェクトを更新 | Alt + F5 |

必要に応じて「プロジェクト → クリーン」で対象プロジェクトを再ビルドする。

## 7. エラーの確認

「ウィンドウ → ビューの表示 → その他 → 一般 → 問題」を開き、ビルド完了後に「タイプ」「パス」「説明」を確認する。

| エラー内容 | 確認事項 |
| --- | --- |
| Missing artifact | 依存先のビルドログとローカルリポジトリ内のバージョン |
| No implementation was created | MapStruct が処理できなかった型、JDT APT、ファクトリー・パス |
| 型に解決できません | `Ctrl + Shift + T` で対象の型を検索し、依存関係と生成ソースを確認 |
| シンボルを見つけられません | クラスやメソッドの有無、引数の型、参照先のバージョン |

「Java 6 プロセッサー」は注釈処理の分類名。この表示だけで JDK を変更する必要はない。

## 8. テストコードの扱い

初回ビルドの `-Dmaven.test.skip=true` はテストのコンパイルと実行を両方スキップする。`src/main/java` と `src/test/java` のエラーを分け、修正対象モジュールの既存エラーを作業前に確認する。

リポジトリのルートから、対象モジュールのテストを実行せずにコンパイルする場合は以下を使用する。

```powershell
mvn -f ".\[MODULE_NAME]\pom.xml" test-compile "-Dmaven.test.skip=false"
```

コンパイル時に `cannot find symbol` が出た場合は、型やメソッド、依存関係を確認する。ローカル DB が必要なテストは、接続先を確認し、環境を準備してから実行する。
````
