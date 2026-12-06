+++
title = 'Unicornの今後体制について'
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

## 概要

小林さん&齋藤さんへ

MZH Equity DU 配下のUnicorn 領域の今後体制について、一つの案としてご相談させてください。

Unicornは、デリバティブ取引システムの維持管理と、IT 所管化を主に担う領域です。この領域の安定した運営を続けながら、今後の開発を支える体制も育てていきたいと考えています。

現 PMの異動に伴う体制の見直しを機に、**鄭が段階的にPM 代行を担い、技術面を支える次のTL 候補を育てる体制**を検討できないかと考えています。まずは小さく試し、プロジェクトの安定性、品質、コストを確認しながら進める案です。

鄭自身も、今後はマネジメントの経験を積み、より広い範囲でチームに貢献したいと考えています。今回の体制変更が、その役割に挑戦する機会になるか、ご意見をいただきたいです。

## 現状と将来像

**AS-IS：現在の体制**

現在はPM1 名、TL2 名に加え、Memberは業務量に応じた人数で、直近では4〜5名という認識です。現在のMemberは全員、日本のお客様先のOnshore&#x73FE;場側のメンバーで、海外拠点のMemberはまだ含まれていません。BP2名はこのMemberの内数です。今後も業務量に応じて増減するため、図では「Member：若干」とし、TLごとの個別の担当分けは省略しています。

```mermaid
%%{init: {"themeCSS": ".edgeLabel rect { fill: #ffffff !important; opacity: 1 !important; }", "themeVariables": {"edgeLabelBackground": "#ffffff"}, "flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 32, "curve": "linear"}}}%%
flowchart TB
    A_DU["MZH Equity DU"] --> A_U["Unicorn"]
    A_U --> A_PM["PM：齋藤"]
    A_PM --> A_TL1["TL：鄭"]
    A_PM --> A_TL2["TL：日比"]
    A_TL1 --> A_M["Onshore現場側<br/>Member：若干"]
    A_TL2 --> A_M
```

現 PMのコスト増を背景に、他プロジェクトへの異動が予定されていると伺っています。その場合、現在のPM 業務を誰が引き継ぐか、責任と判断の範囲を整理する必要があります。一方、この領域を理解しているPM 級の方を新たにアサインすることは難しく、後任 PMの着任は現時点では見込みにくいとも伺っています。

また、今回の体制見直しで節減できるコストを、社内人材の育成やATCP/ATCI 活用を試すための投資につなげることも、一つの選択肢としてご検討いただければと思います。具体的な進め方は、ご方針に沿って相談させていただけますと幸いです。

**TO-BE：役割移行・育成後の目標体制案**

先日紹介させていただいたDingさんの採用・配属が実現し、引継ぎ、日本語と業務の習得、実績の確認を経て、ATCP/ATCI 活用まで広げられた場合の目標像です。鄭がPM代行として全体を統括し、日比さんがOnshore&#x73FE;場側を、新TLを担うDingさんが技術・海外拠点との連携を支える体制を考えています。

```mermaid
%%{init: {"themeCSS": ".edgeLabel rect { fill: #ffffff !important; opacity: 1 !important; }", "themeVariables": {"edgeLabelBackground": "#ffffff"}, "flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 32, "curve": "linear"}}}%%
flowchart TB
    B_DU["MZH Equity DU"] --> B_U["Unicorn"]
    B_U --> B_PM["PM代行：鄭<br/>全体統括"]
    B_PM --> B_DING["新TL：Ding<br/>育成・引継ぎ後"]
    B_PM --> B_TL["TL：日比"]
    B_DING <-->|英語で連携| B_REMOTE["ATCP/ATCI<br/>Member：若干"]
    B_TL --> B_M["Onshore現場側<br/>Member：若干"]
    B_REMOTE --> B_COST["拠点間のコスト差を活用<br/>総コストの大幅低減へ"]
    B_M --> B_COST
```

将来のMember 人数も固定せず、業務量に応じて増減する想定です。Dingさんを含む具体的な人員配置やATCP/ATCI 活用時の人数・担当範囲は、マネジメントのリソース方針に沿って調整したいです。

## PM 代行と、次のTL 候補を組み合わせる案

**鄭がPM 代行の役割を段階的に引き受ける。** まずは進捗・課題・リスクの管理、顧客や他シス関係者との調整、工数・コストの把握など、引き継ぐ業務を具体的に決めたいです。鄭は自ら手を挙げ、プロジェクト全体の判断と運営に責任を持ちたいと考えています。若手 PMとしての立ち上がりには、必要に応じて齋藤さんのお力をお借りできればと考えていますが、将来的にはPM 業務を全面的に引き継ぎ、自立して遂行できる自信があります。

現 PMの異動後は、鄭が自らPM 代行を引き受け、当面はTLも兼務し、現在の担当業務を続けながら、体制の移行を支えます。その間に、日比さんと連携しながら次のTL 候補の育成と引継ぎにも責任を持って取り組みます。鄭がPMとして自立し、新しいTLも技術面の判断とチーム運営を自ら担える状態を目指します。

**その技術面の候補として、今回紹介しているDingさんを検討いただきたいです。** 丁士玉さん（テイ シギョク／Shiyu Ding）は、Java・Spring Bootに加え、CI/CD、Kubernetes、運用改善などの経験があり、英語で技術開発チームをリードできる方です。詳しい経歴は、[こちらの自己推薦書](https://guyuechen.icu/posts/others/ding-shiyu-self-recommendation-ja/)にまとめています。

採用・配属が実現する場合、まずは技術調査、実装、レビュー、開発・運用手順の改善などから担当いただき、業務知識とプロジェクトの進め方を身につけてもらう形を考えています。鄭が担当している技術業務も、実際の対応状況を見ながら段階的に引き継ぎます。

Dingさんの日本語は現在 N3 相当で、顧客との調整や日本語での説明は今後伸ばしていく必要があります。そのため、当初は鄭や日比さんが業務・コミュニケーション面を支え、技術面で力を発揮してもらいたいです。日本語と業務理解が進み、チーム内での実績が確認できた段階で、長期的なTL 候補として役割を広げられればと考えています。

役割移行は、次の流れで進めることを考えています。日比さんにも立ち上がりや技術レビューの支援をいただき、各段階で負荷と対応力を確認したいです。

```mermaid
%%{init: {"themeCSS": ".edgeLabel rect { fill: #ffffff !important; opacity: 1 !important; }", "themeVariables": {"edgeLabelBackground": "#ffffff"}, "flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 38, "curve": "linear"}}}%%
flowchart TB
    C_PREP["準備<br/>鄭：PM業務とTL業務を整理<br/>Ding：担当範囲を確認"]
    C_PREP -->|権限と支援範囲を合意| C_MOVE["役割移行<br/>鄭：PM代行とTLを兼務<br/>Ding：技術業務を引継ぎ"]
    C_MOVE -->|日比さんと連携して育成| C_GROW["育成・評価<br/>日本語・業務理解を強化<br/>品質・実績を確認"]
    C_GROW -->|対応力に応じて役割を拡大| C_TARGET["目標体制<br/>鄭：新PMを主担当<br/>Ding：新TLを担当"]
```

※この案は、Dingさんの配属だけを前提とするものではありません。今回 DingさんのUnicornへの配属が難しい場合でも、別のTL 候補を迎え、同じ役割分担と育成の考え方で進められると考えています。具体的な人選・リソース配置は、小林さん・齋藤さんをはじめとするマネジメントのご判断に従って調整いたします。

## ATCP/ATCI 活用につなげる

この役割分担が安定すれば、次の段階としてATCP/ATCI 活用を検討できると考えています。

鄭がPM代行として、Onshore&#x73FE;場側と海外拠点を含む全体の進捗・課題・優先順位と顧客調整を統括する形を考えています。その下で、日比さんはOnshore&#x73FE;場側の日本語で業務対応できるメンバーの管理を担当し、新TLを担うDingさんは技術面の取りまとめと、英語によるATCP/ATCIメンバーへの作業指示・レビュー・進捗確認を担当します。

日比さんはOnshore&#x73FE;場側の運営に専念し、海外拠点のメンバー管理・連携は新TLが担う分担です。鄭が両方の状況を把握し、優先順位や調整事項をまとめることで、全体として進めやすい体制にしたいです。

```mermaid
%%{init: {"themeCSS": ".edgeLabel rect { fill: #ffffff !important; opacity: 1 !important; }", "themeVariables": {"edgeLabelBackground": "#ffffff"}, "flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 36, "curve": "linear"}}}%%
flowchart TB
    D_PM["PM代行：鄭<br/>全体統括"] -->|技術・海外連携| D_TL["新TL：Ding<br/>技術統括・英語連携"]
    D_PM -->|Onshore運営| D_HIBI["TL：日比"]
    D_TL <-->|英語で連携| D_REMOTE["ATCP/ATCI<br/>Member：若干"]
    D_HIBI -->|指示・レビュー| D_ONSHORE["Onshore現場側<br/>Member：若干"]
    D_REMOTE --> D_WORK["開発・テストを分担<br/>海外への移管を拡大"]
    D_WORK --> D_COST["拠点間のコスト差を活用<br/>大幅なコスト低減へ"]
```

図のATCP/ATCIメンバーは、活用する海外開発メンバーをまとめて示しています。人数や具体的な配置は、マネジメントのご判断に沿って調整する想定です。

現在のMember全員がOnshore&#x73FE;場側にいる体制から、切り出せる開発・テスト業務をATCP/ATCIへ分担・移管し、拠点間のコスト差を活かせることが、この案の大きな利点です。必要な現場対応と品質を確保しながら、業務量に合わせてOnshoreと海外の配分を見直すことで、体制全体の大幅なコスト低減を目指したいです。

まずは切り出しやすい開発・テスト作業から試し、仕様の伝わり方、成果物の品質、Onshore&#x73FE;場側のレビュー負荷を確認してから範囲を広げたいです。利用可能な体制、顧客との契約条件、情報・環境へのアクセスについても、事前確認が必要と考えています。

## DU 内での横展開

Unicornで、**若手 PM/TLの育成とATCP/ATCI 活用を組み合わせた体制**を試し、その進め方が機能することを確認できれば、MZH Equity DU 内の他プロジェクトにも展開できると考えています。

目指したいのは、PMが全体を統括し、Onshore&#x73FE;場側を支えるTLと、技術・海外拠点との連携を担うTLが協力する、小規模チームの育成モデルです。維持管理を安定して続けながら、次のPM/TLを育て、海外拠点の開発力も活かせる形にしたいです。

試行の中で、役割分担、育成の段階、引継ぎ資料、レビューと品質確認の基準、海外拠点との連携方法を整理して残したいです。品質・納期・調整負荷・コスト面での効果も確認し、他の案件が参考にしやすいテンプレートにできればと思っています。

この経験を、DU 配下の他プロジェクトや今後のEUCの所管化・開発案件にも活かし、各案件の事情に合わせて調整しながら、**若手が管理・技術の両面で成長できるチームをDU 内に増やしていく**ことにつなげたいです。

## ご相談したいこと

この体制案の実現可能性について、小林さん・齋藤さんのご意見をいただけますと幸いです。

あわせて、現在の体制の中で、私がマネジメントを担う人材として成長していくことをご支援いただけますと嬉しいです。

鄭睿雯
