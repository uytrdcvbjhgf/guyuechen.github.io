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
# Eclipse 初期設定手順（Java・Maven）

対象環境は Windows、Eclipse 2025-03 日本語版、JDK 21、Maven 3.9 系。

## 1. ソースの取得と確認

- 初回は短い作業パスを指定してクローンする。「リポジトリURL」は実際の URL に置き換える。
- 取得済みの場合はリポジトリのルートで `git status -sb` 以降を実行する。

```powershell
git clone "リポジトリURL" C:\work\demo
cd C:\work\demo
git status -sb
git fetch origin
git branch -vv
git rev-list --left-right --count 'HEAD...@{u}'
mvn -v
```

- 作業ブランチと追跡先を確認する。同期済みの場合は `0 0` と表示される。
- 大量の削除と未追跡ファイルが同時に表示された場合は、`git diff --cached --shortstat` と `git diff --shortstat` で差分を確認する。
- ローカルの変更やコミットをすべて破棄してよい場合に限り、追跡先を確認して `git reset --hard '@{u}'` で復元する。
- 未追跡ファイルは `git clean -nd` で対象を確認し、すべて不要な場合のみ `git clean -fd` で削除する。

## 2. 初回ビルド

1. `mvn -v` で使用する JDK が 21 であることを確認する。
2. Eclipse を閉じ、リポジトリのルートでプロジェクト指定の一括ビルド用 BAT を変更せずに実行する。
3. 親 POM、共通モジュール、業務モジュールの順にローカルリポジトリへインストールする処理が完了するまで待つ。
4. 各モジュールのログで `BUILD SUCCESS` を確認する。失敗時は処理順が最も早い失敗ログから調べる。

ログがルートの `mvn_*.log` に出力される場合は、PowerShell で成功件数と失敗したモジュールを確認する。成功件数が対象モジュール数と一致すること。

```powershell
(Select-String -Path .\mvn_*.log -Pattern 'BUILD SUCCESS' -List).Count
Select-String -Path .\mvn_*.log -Pattern 'BUILD FAILURE' -List
```

初回ビルドでは各モジュールで以下に相当する処理を行う。

```powershell
mvn clean install "-Dmaven.test.skip=true" "-Dmaven.javadoc.skip=true"
```

ルートに集約用 POM がない場合は、ルートで上記コマンドを直接実行せず、指定の BAT を使用する。

## 3. Eclipse の設定とインポート

「ウィンドウ → 設定」で以下を確認する。

- 「Java → インストール済みの JRE」で JDK 21 の登録先を確認する。
- 「Maven → ユーザー設定」で settings.xml とローカルリポジトリの参照先を確認する。
- 「Maven → 注釈処理」で「JDT APT を自動的に構成する」を選択し、「適用して閉じる」を押す。

「ファイル → インポート → Maven → 既存 Maven プロジェクト」でリポジトリのルートを指定し、対象の全モジュールを取り込む。
参照されるプロジェクトは開いたままにする。表示を絞る場合はワーキング・セットを使う。

取り込み済みの場合は、対象プロジェクトを選択し、`F5` でリフレッシュ後、`Alt + F5` で Maven プロジェクトを更新する。

## 4. エラーの確認

「ウィンドウ → ビューの表示 → その他 → 一般 → 問題」を開き、ビルド完了後に「タイプ」と「パス」を確認する。

| 現象 | 確認・対応 |
| --- | --- |
| Missing artifact（社内モジュール） | 依存先のビルドログとローカルリポジトリ内のバージョンを確認する。 |
| MapStruct の No implementation was created | JDT APT の設定を確認し、Maven プロジェクトを更新する。解消しない場合はエラーに記載された型とファクトリー・パスを確認する。 |
| 「Java 6 プロセッサー」と表示される | 注釈処理の分類名。JDK 21 の設定は変更しない。 |
| 「型に解決できません」 | `Ctrl + Shift + T` で対象の型を検索し、依存関係と生成ソースを確認する。 |

## 5. テストの扱い

- 初回ビルドの `-Dmaven.test.skip=true` はテストのコンパイルと実行を両方スキップする。
- `src/main/java` のエラーがないことを確認し、`src/test/java` の既存エラーは修正対象のモジュールごとに確認する。
- テストのコンパイルだけを確認する場合は、対象の pom.xml があるディレクトリで `mvn test-compile "-Dmaven.test.skip=false"` を実行する。
- ローカル DB が必要なテストは接続先を確認し、環境を準備してから実行する。
````
