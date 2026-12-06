+++
title = 'Unicornの今後体制についての相談'
date = 2026-12-05T22:46:49+09:00
draft = false
categories = ['diary']
tags = ['diary']
author = '鄭睿雯'
description = 'MZH Equity DU配下のUnicorn領域について、PM代行・TL育成とATCP/ATCI 活用による今後の体制を相談するメモです。'
robotsNoIndex = true
searchHidden = true
ShowPostNavLinks = false
ShowToc = false
hideMeta = true
disableShare = true
comments = false

[_build]
list = 'never'
render = 'always'
publishResources = true
+++

小林さんと齋藤さんへ

MZH Equity DU 配下のUnicorn 領域の今後体制について、一つの案としてご相談させてください。

Unicornは、デリバティブ取引システムの維持管理と、IT 所管化（老朽化したシステムの刷新・開発）を主に担う領域です。この領域の安定した運営を続けながら、今後の開発を支える体制も育てていきたいと考えています。

現 PMの異動に伴う体制の見直しを機に、**私が段階的にPM 代行を担い、技術面を支える次のTL 候補を育てる体制**を検討できないかと考えています。まずは小さく試し、プロジェクトの安定性、品質、コストを確認しながら進める案です。

私自身も、今後はマネジメントの経験を積み、より広い範囲でチームに貢献したいと考えています。今回の体制変更が、その役割に挑戦する機会になるか、ご意見をいただきたいです。

## 現在の体制と、今後確認したいこと

**AS-IS：現在の体制**

現在はPM1 名、TL2 名、Member4 名の計 7 名という認識です。BP2 名はMember4 名に含まれます。図では、TLごとの個別の担当分けは省略しています。

```mermaid
%%{init: {"themeCSS": ".edgeLabel rect { fill: #ffffff !important; opacity: 1 !important; }", "themeVariables": {"edgeLabelBackground": "#ffffff"}, "flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 32, "curve": "linear"}}}%%
flowchart TB
    A_DU["MZH Equity DU"] --> A_U["Unicorn"]
    A_U --> A_PM["PM ×1"]
    A_PM --> A_TL1["TL：鄭"]
    A_PM --> A_TL2["TL：もう1名"]
    A_TL1 --> A_M["Member ×4<br/>うちBP ×2"]
    A_TL2 --> A_M
```

現 PMのコスト増を背景に、他プロジェクトへの異動が予定されていると伺っています。その場合、現在のPM 業務を誰が引き継ぐか、責任と判断の範囲を整理する必要があります。一方、この領域を理解しているPM 級の方を新たにアサインすることは難しく、後任 PMの着任は現時点では見込みにくいとも伺っています。

また、PM 枠の見直しにより、人員配置や育成に使える相応の予算余地が生まれる可能性があります。ただし、異動後の予算がそのまま本プロジェクトで使えるとは限らないため、実際の予算枠と使途は確認したいです。

**TO-BE：役割移行・育成後の目標体制案**

Dingさんの採用・配属が実現し、引継ぎ、日本語と業務の習得、実績の確認を経た場合の目標像です。私がPM 代行に軸足を移し、Dingさんともう1 名のTLが技術・開発面を支える体制を考えています。

```mermaid
%%{init: {"themeCSS": ".edgeLabel rect { fill: #ffffff !important; opacity: 1 !important; }", "themeVariables": {"edgeLabelBackground": "#ffffff"}, "flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 32, "curve": "linear"}}}%%
flowchart TB
    B_DU["MZH Equity DU"] --> B_U["Unicorn"]
    B_U --> B_PM["PM代行：鄭"]
    B_PM --> B_DING["新TL：Ding<br/>育成・引継ぎ後"]
    B_PM --> B_TL["もう1名のTL"]
    B_DING --> B_M["Member ×4<br/>うちBP ×2"]
    B_TL --> B_M
```

Memberは現行人数を基準に表示しています。Dingさんの追加・入替の扱い、ATCP/ATCI 活用時の人数や担当範囲は未確定であり、予算と業務量に応じて別途相談したいです。

## PM 代行と、次のTL 候補を組み合わせる案

**私がPM 代行の役割を段階的に引き受ける。** まずは進捗・課題・リスクの管理、顧客や関係者との調整、工数・コストの把握など、引き継ぐ業務を具体的に決めたいです。重要な判断や承認を誰が行うかも明確にし、小林さん・齋藤さんに確認いただきながら担当範囲を広げる形を考えています。

その際、私が現在担当しているTL 業務を、そのまま兼務し続けることは避けたいです。もう1 名のTLと役割分担を確認しながら、技術面を引き継ぐ人材を育て、マネジメントと技術の両方が機能する体制にしたいです。

**その技術面の候補として、今回紹介しているDingさんを検討いただきたいです。** 丁士玉さん（テイ シギョク／Shiyu Ding）は、Java・Spring Bootに加え、CI/CD、Kubernetes、運用改善などの経験があり、英語で技術開発チームをリードできる方です。詳しい経歴は、[こちらの自己推薦書](https://guyuechen.icu/posts/others/ding-shiyu-self-recommendation-ja/)にまとめています。

採用・配属が実現する場合、まずは技術調査、実装、レビュー、開発・運用手順の改善などから担当いただき、業務知識とプロジェクトの進め方を身につけてもらう形を考えています。私が担当している技術業務も、実際の対応状況を見ながら段階的に引き継ぎます。

Dingさんの日本語は現在 N3 相当で、顧客との調整や日本語での説明は今後伸ばしていく必要があります。そのため、当初は私や既存 TLが業務・コミュニケーション面を支え、技術面で力を発揮してもらいたいです。日本語と業務理解が進み、チーム内での実績が確認できた段階で、長期的なTL 候補として役割を広げられればと考えています。

役割移行は、次の流れで進めることを考えています。既存 TLにも立ち上がりや技術レビューの支援をいただき、各段階で負荷と対応力を確認したいです。

```mermaid
%%{init: {"themeCSS": ".edgeLabel rect { fill: #ffffff !important; opacity: 1 !important; }", "themeVariables": {"edgeLabelBackground": "#ffffff"}, "flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 38, "curve": "linear"}}}%%
flowchart TB
    C_PREP["準備<br/>鄭：PM業務とTL業務を整理<br/>Ding：担当範囲を確認"]
    C_PREP -->|権限と支援範囲を合意| C_MOVE["役割移行<br/>鄭：PM代行を担当<br/>Ding：技術業務を引継ぎ"]
    C_MOVE -->|既存TLと連携して育成| C_GROW["育成・評価<br/>日本語・業務理解を強化<br/>品質・実績を確認"]
    C_GROW -->|対応力に応じて役割を拡大| C_TARGET["目標体制<br/>鄭：マネジメントを主担当<br/>Ding：新TLを担当"]
```

## ATCP/ATCI 活用につなげる

この役割分担が安定すれば、次の段階としてATCP/ATCI 活用を検討できると考えています。ATCPはフィリピン、ATCIはインドの開発拠点を想定しています。

私がOnshore&#x73FE;場側で顧客との調整や業務上の優先順位を整理し、新 TLを担うDingさんが英語で技術的な説明、作業の具体化、レビュー、進捗確認を行う形です。新 TLがATCP/ATCIの開発メンバー全体と直接連携できることで、作業の分担と技術面の意思疎通を進めやすくしたいです。

```mermaid
%%{init: {"themeCSS": ".edgeLabel rect { fill: #ffffff !important; opacity: 1 !important; }", "themeVariables": {"edgeLabelBackground": "#ffffff"}, "flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 36, "curve": "linear"}}}%%
flowchart TB
    D_PM["Onshore現場側<br/>PM代行：鄭"] -->|方針・優先順位| D_TL["新TL：Ding<br/>英語で技術統括"]
    D_TL <-->|英語で連携| D_ATCP["ATCP<br/>メンバー全体"]
    D_TL <-->|英語で連携| D_ATCI["ATCI<br/>メンバー全体"]
    D_ATCP --> D_WORK["分担・標準化<br/>開発・テストを実施"]
    D_ATCI --> D_WORK
    D_WORK --> D_COST["品質を維持し<br/>総コストの低減へ"]
```

図のATCP/ATCIメンバーは、それぞれ活用する開発メンバーのまとまりを示しており、人数や配置を確定するものではありません。もう1 名のTLやOnshore&#x73FE;場側メンバーとの分担も含めて調整したいです。

まずは切り出しやすい開発・テスト作業から試し、仕様の伝わり方、成果物の品質、Onshore&#x73FE;場側のレビュー負荷を確認してから範囲を広げたいです。利用可能な体制、顧客との契約条件、情報・環境へのアクセスについても、事前確認が必要と考えています。

## コスト改善と、DU 内での横展開

目指したいのは、**チームの対応力と品質を高めながら、全体として効率のよい体制にすること**です。

PM 枠の見直しで生まれる余地を、技術人材の確保と役割移行に活用し、さらに標準化・自動化やATCP/ATCI 活用につなげることで、中長期的にはコスト改善も期待できると考えています。

ただし、Dingさんの追加・入替の扱い、PM 代行とTLの役割変更、育成・引継ぎ・レビューにかかる工数によって総コストは変わります。Onshore&#x73FE;場側の調整工数や手戻りも含めて確認し、品質、納期、処理量と合わせて効果を判断したいです。

この体制が機能すれば、今後のEUCの所管化・開発案件に向けて、**業務と顧客調整を担う管理側、技術を支えるTL、実装を担う開発メンバーが協力する、小規模チームの育成モデル**として整理できるのではないかと考えています。

役割分担、引継ぎ資料、レビューの進め方、品質確認の基準、海外拠点との連携方法を残すことで、特定の個人だけに依存せず、別の案件でも使える形にしたいです。各案件の事情に合わせて調整しながら、MZH Equity DU 内で同じような開発チームを育てていく土台になればと思っています。

## ご相談したいこと

まずは、以下について小林さん・齋藤さんのご意見を伺いたいです。

- 私がPM 代行に挑戦する体制を検討できるか。また、最初に任せていただける業務と判断範囲はどこまでか。
- 私の現在のTL 業務を整理し、既存 TLと協力して次の担当者を育てる進め方が可能か。
- Dingさんを技術面の補強と将来のTL 候補として検討できるか。必要な評価や受入条件は何か。
- PM 異動後に使える予算枠と、引継ぎ・育成に充てられる工数をどう考えるか。
- 試行する場合、どの時点で、どの観点から体制の継続や見直しを判断するか。

最初からすべての役割を固定するのではなく、まずは範囲を決めて試し、結果を見ながら調整できればと思っています。Unicornの維持管理とIT 所管化を安定して進めながら、自分を含めたメンバーも成長できるようにし、その先でMZH Equity DU 全体にも活かせる体制につなげたいです。

お時間のある際に、一度ご相談させていただけますと幸いです。

鄭睿雯
