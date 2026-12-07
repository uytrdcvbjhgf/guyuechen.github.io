+++
title = '什么是好的项目管理工具？'
date = 2026-12-07T12:49:33+09:00
draft = false
categories = ['career']
tags = ['management']
description = '从一份 Excel VBA WBS 模板出发，比较 Jira、GitHub、GitLab、Azure DevOps、Asana 和 monday.com，讨论工程追溯、成本口径与团队交接。'
+++

最近，博主研究了一位同事做的 Excel VBA 项目管理工具。它能从 WBS 排计划，汇总工时、成本和质量数据，还能提示任务延期、输入异常或发布条件未达标。这份表替 PM 省掉了不少手工汇总，也让博主想到另一个问题。**有一天，最熟悉这套工具的人不在，其他人还能不能独立发周报、解释指标、修改计划？**

博主也曾在一家日本大型券商的项目里见过团队用 GitHub 管理工作。一个是从计划和报表出发，一个是从代码仓库和交付过程出发。两条路都能让团队看到进展，区别在于进展从哪里来、出了偏差谁能查清楚，以及需要为此付出多少维护成本。

对博主来说，**好工具能让项目成员顺手留下记录、让 PM 据此做决定，也能让接手的人沿用同一套口径。** 下面用这份 WBS 模板作参照，比一比不同平台能接住哪些工作。

## 这套 Excel 工具做对了什么

WBS（Work Breakdown Structure，工作分解结构）回答的是「有哪些工作要交付」。在此基础上加入工期、依赖和负责人，才有可跟踪的项目计划。这套工作簿把计划、每天的实际输入和每周的管理判断连在了一起。下表整理的是材料里描述的设计能力，宏行为和多人同时使用的稳定性仍需在实际环境验证。

| 模块 | 做了什么 | PM 能用它判断什么 |
| --- | --- | --- |
| WBS、排程与里程碑 | 拆任务、排工期、标依赖，生成甘特图 | 哪项工作拖延会影响后续交付 |
| 进度与工时 | 比较计划、实际投入和填报进度，标记延期与漏填 | 工时花在哪了，进展有没有落后于计划 |
| 成本与挣值 | 从预算、实际成本和交付进度计算 SPI、CPI、EAC 等指标 | 当前的成本效率如何，按现趋势做完可能花多少钱 |
| 质量与发布 | 汇总评审问题、缺陷、测试执行数据，检查预设发布条件 | 是否还有关键验证或缺陷处置没有完成 |
| 课题、预警与周报 | 汇总负责人、期限和逾期情况，生成趋势与预警 | 今天要找谁确认，哪些问题需要升级 |

尤其值得保留的是**给异常配上处理动作**。一条「接口联调延迟」的预警，如果能点到被阻塞的任务，看到责任人、下一个里程碑和应对办法，就能直接用于晨会。由公式算出红灯只是第一步。

这也暴露了工具真正的依赖。工时漏填，系统只能对缺失作出提示。测试执行数填写得很漂亮，系统仍要从测试结果判断是否通过。人员费率的单位设错，仪表盘可能给出看似精确、实际无法用的成本数字。空模板上的零值也应该显示为「数据未齐」或「暂无数据」，否则很容易被读成没有风险。

这里还有一个容易误会的地方。微软支持在符合条件的 Microsoft 365 客户端和 OneDrive 或 SharePoint Online 上共同编辑 `.xlsm`。Excel 网页版可以打开和编辑含宏的工作簿，运行 VBA 则需要桌面版。对这一类模板，博主如果作为 PM 需要督促成员同时填报、执行批量更新、旧版本恢复和交接后的重跑，尤其要验证会重建工作表的操作能否在保留历史数据的情况下执行。甚至还需要做好权限管理防止其他成员无意或者恶意的误操作。这些都是曾经在使用这一类模板工具管理项目的现场遇到过的弊病和顽疾。[Excel 共同编辑条件](https://support.microsoft.com/en-us/excel/get-started/collaborate-on-excel-workbooks-at-the-same-time-with-co-authoring) · [Excel 网页版的 VBA 支持范围](https://support.microsoft.com/en-us/excel/work-with-vba-macros-in-excel-for-the-web)

## 判断工具好不好，先看这个工作怎么流转

如果一家日本客户每周要看阶段计划、工数实绩、品质数据和课题表，这些交付要求需要保留。其他地区也有依合同设定基线、做成本和质量报告的项目。实际选型上，博主更倾向于按谁更新数据、谁读数据、谁批准变更来分场景，不用行业标签直接决定产品。

| 项目类型 | 常见选择 | 主要原因 |
| --- | --- | --- |
| Agile／Scrum 软件开发 | Jira、Linear | 管理 Backlog、Sprint 或 Cycle、需求和缺陷 |
| DevOps 软件开发 | GitHub Projects、GitLab、Azure DevOps | 把任务与仓库、代码评审、测试和部署记录关联起来 |
| 企业级项目管理 | Asana、monday.com | 管理多项目进度、人员负载与跨部门协作 |
| 复杂计划与预算管理 | Microsoft Project 桌面版、Planner Premium、专业 PPM 平台 | 排程工具支持依赖和基线，项目组合管理（PPM）与财务系统负责更完整的资源、预算和预测 |
| 小规模交付或项目环境受限 | 组织维护的 Excel 模板、客户批准的内部平台 | 沿用已有报表格式，减少导入成本，按现场条件验证多人使用和交接 |

几个判断标准比功能清单更有用。

1. **一件事只维护一次。** 截止日、负责人、阻塞原因应有可识别的权威记录。看板、周报、客户视图可以不同，读的应是同一个数据源。
2. **状态有证据。** 开发、评审、测试、上线、验收各有对应记录。让成员描述剩余风险和预计完成日，也比只填一个「完成 70%」更有用。
3. **规则属于团队。** 工作流、费率、阈值和自动化有明确负责人、备份人及变更记录。平台配置太多，同样会出现只有一人能改规则的属人化问题。
4. **项目能顺利退出。** 客户能按约定只看必要内容。归档或换工具时，能拿回任务、依赖、附件、评论、关键历史，以及复算报表所需的字段与配置。能导出一张 CSV 只是起点。

## 各工具的来历和适用场景

推荐指数以 **10～30 人、中长期的软件交付项目**为讨论基准，默认通过了客户和企业的安全、授权评估。★★★★★ 表示优先试用，★★★★☆ 表示匹配相应团队或现有工具链时优先，★★★☆☆ 表示更适合作为局部工具或过渡方案。评分反映推荐条件，可以随实际约束变化。表中保留与原 WBS 方案直接比较的七种选择，Linear 和 Microsoft 的排程工具在后面单独介绍。

| 工具 | 最值得用的地方 | 主要代价或边界 | 推荐指数 |
| --- | --- | --- | --- |
| Excel VBA | 按内部 WBS、表式和公式定制，汇总成本和周报很灵活 | 宏、公式、版本、备份以及恢复能力要由团队维护 | ★★★☆☆ |
| Jira | 需求、迭代、缺陷、跨角色工作流统一到工作项 | 管理员仍需管配置，跨项目 Plans 和扩展需核对套餐 | ★★★★★ |
| GitHub Projects | 在 GitHub 上直接管理 Issue 和 PR，减少研发团队多填一次进度 | 工时审批、复杂排程和跨部门资源管理需另配 | ★★★★☆ |
| GitLab | 规划、MR、流水线测试报告和部署可以留在同一平台 | Roadmap、Iteration 等能力受版本和授权限制 | ★★★★☆ |
| Azure DevOps | Boards、Repos、Pipelines 和 Test Plans 形成完整的工程记录 | 初始配置较多，测试角色权限和授权需单独核对 | ★★★★★ |
| Asana | Portfolio 和 Workload 便于管理层看多项目进度和负载 | 工程追溯主要靠集成，高级资源与时间能力看套餐 | ★★★★☆ |
| monday.com | 表格式 Board 便于 Excel 用户迁移，可叠加甘特图、基线和自动化 | Board 和字段容易各自为政，需提前统一模板 | ★★★★☆ |

### Excel VBA

Excel 最初提供的是通用电子表格。微软在 Office 中提供 VBA，让使用者能用代码操作工作簿、工作表和单元格，将重复的录入、汇总和排版变成宏。本文的 WBS 模板由项目团队自行设计，体现的是 Office 自动化能力，不能把它的工时、质量和成本逻辑视为所有 Excel 文件自带的功能。[微软 Office VBA 介绍](https://learn.microsoft.com/en-us/office/vba/library-reference/concepts/getting-started-with-vba-in-office)

这种方案常见于短期、小规模交付，以及已经约定了 Excel 报表格式的外包和系统集成项目。按客户要求把阶段进度、工数和课题整理成指定版式，Excel 往往省事。随着协作角色和数据来源增多，宏的维护、并发录入、历史追溯和权限分工就需要专人设计。

### Jira

Atlassian 在 2002 年推出 Jira，最初主要服务软件团队的工作跟踪，此后逐步覆盖敏捷开发、跨团队计划和其他业务工作。现在，产品研发、系统改修和由 QA 集中管理缺陷的项目，都可以用它把需求、开发和测试拉到同一个工作流里。[Jira 官方介绍](https://www.atlassian.com/software/jira/guides/getting-started/introduction)

Jira 的基本单位是工作项。有些团队仍习惯称它为 Issue。比如做一个「账单导出」功能，可以按下列方式组织。实际可用类型和层级取决于项目模板与配置。[Jira 工作项类型说明](https://support.atlassian.com/jira-cloud-administration/docs/what-are-issue-types/)

- **Epic** 用来组织较大的交付目标，例如「账单导出」。
- **Story** 记录用户需要什么，例如「财务人员能按月份下载账单」。
- **Task** 记录具体工作，例如补齐导出权限校验。
- **Bug** 记录缺陷，例如导出文件的金额列小数位错误。
- **Subtask** 拆开父工作项中的实施步骤，例如增加一组回归测试。

Backlog 用于整理待办，Scrum Board 或 Kanban Board 用于跟踪状态，Timeline 和 Dashboard 分别帮助看计划和汇报。它有原生工作日志，也能关联代码变更。跨团队的高级 Plans 属于 Jira Cloud Premium／Enterprise 范围。导入时可以先统一一个工作项模板和一组完成标准，再为确有不同审批要求的项目扩展流程。[Jira 功能](https://www.atlassian.com/software/jira/features) · [高级 Plans](https://support.atlassian.com/jira-software-cloud/docs/what-is-advanced-roadmaps/) · [工作日志](https://support.atlassian.com/jira-software-cloud/docs/log-time-on-an-issue/) · [开发工具集成](https://support.atlassian.com/jira-cloud-administration/docs/integrate-with-development-tools/)

### GitHub Projects

GitHub 从 Git 仓库托管与代码协作发展而来，后来把 Issues 和 Pull Requests 集中到 Projects 的表格、看板和 Roadmap。对已经以 PR 评审和 Actions 流水线组织交付的团队，这意味着计划可以直接关联工程记录。开源维护、内部平台研发和应用交付都适用。组织级 Projects 也可以汇集多个仓库的工作。[GitHub 官方介绍](https://github.com/about) · [GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects)

团队可以用自定义字段管理优先级、迭代和时间，用子任务和依赖表示工作关系。如果团队本来就在 GitHub 上协作，需求、代码和交付证据能串起来，博主会把推荐提高到 ★★★★★。要为客户设置查看入口时，需要同时核对 Project 与仓库权限。项目的查看权限本身不会授予私有仓库的条目访问权限。正式工时审批和复杂排程通常由别的系统承担。[事项依赖](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies) · [项目访问权限](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-access-to-your-projects) · [GitHub Actions](https://docs.github.com/en/actions)

### GitLab

GitLab 始于 2011 年的开源 Git 协作项目，早期就加入了持续集成，逐步把计划、代码评审、构建和部署连在一起。它适合已用 GitLab 管代码与 Runner 的产品研发或平台工程团队，也可纳入要求评估自托管的企业项目候选。对已经采用 GitLab 的团队，博主会把推荐提高到 ★★★★★。[GitLab 官方沿革](https://handbook.gitlab.com/handbook/company/history/) · [GitLab Issues](https://docs.gitlab.com/user/project/issues/)

Issue 记录任务，Merge Request（MR）承接代码评审，流水线可以展示测试结果。它也有原生预计工时和实际耗时记录。用 Epic、Roadmap 或 Iteration 管较大范围的工作时，要核对所用版本和订阅。批准预算、费率及 EAC 则可以用工作项和工时做输入，由财务与分析层统一计算。[Roadmap](https://docs.gitlab.com/user/group/roadmap/) · [Iteration](https://docs.gitlab.com/user/group/iterations/) · [工时跟踪](https://docs.gitlab.com/user/project/time_tracking/) · [流水线测试报告](https://docs.gitlab.com/ci/testing/unit_test_reports/)

### Azure DevOps

Azure DevOps 是微软在 2018 年从 Visual Studio Team Services（VSTS）演进而来的交付平台。Boards、Repos、Pipelines、Test Plans 和 Artifacts 分别承接工作管理、源码、流水线、测试和软件包。这些服务可以一起用，也可以按组织现有的工具链组合。[Azure DevOps 发布介绍](https://azure.microsoft.com/en-us/blog/introducing-azure-devops/) · [Azure DevOps 服务说明](https://learn.microsoft.com/en-us/azure/devops/user-guide/what-is-azure-devops?view=azure-devops)

它适合已有微软工程工具链的团队，也适合多团队系统开发，以及需要把需求、测试用例和上线记录串起来的企业项目。例如一项核心接口改修，可以从 Boards 的需求追到 PR、构建和 Test Plans 中的验证记录。Delivery Plans 也可以按迭代查看多团队排期及依赖。Boards 可用预计、剩余、已完成工作量字段跟踪任务投入与估算，正式工时台账和测试人员的授权仍要分别确认。[Delivery Plans](https://learn.microsoft.com/en-us/azure/devops/boards/plans/review-team-plans?view=azure-devops) · [工作量字段](https://learn.microsoft.com/en-us/azure/devops/boards/queries/query-numeric?view=azure-devops) · [Test Plans](https://learn.microsoft.com/en-us/azure/devops/test/overview?view=azure-devops)

### Asana

Asana 的两位创办人此前在 Facebook 带工程团队，遇到过大量时间花在对齐谁做什么、什么时候完成的问题，因此做了让团队共享工作计划的工具。现在它适合研发、运营、市场等多个部门共同推进的上线计划，也适合 PMO 集中看多个项目的里程碑、状态和人员负载。[Asana 公司介绍](https://asana.com/company) · [Asana 功能](https://asana.com/features)

例如两个项目都安排同一位工程师在上线周值守，Portfolio 可以把项目放在一起看，Workload 帮助发现人员冲突。Portfolio、工作量与时间跟踪的可用范围取决于套餐。和开发团队协作时，可以从任务链接到原工程平台的 PR 与测试结果，供 PM 和其他部门了解交付状态。[Workload](https://asana.com/features/resource-management/workload) · [套餐与功能](https://asana.com/pricing)

### monday.com

monday.com 早期叫 daPulse，于 2017 年改为现在的名字。它围绕可配置的 Board 组织工作，保留了表格式操作习惯，适合从 Excel 清单迁移的团队，也适合运营、实施交付或多个部门共同维护项目状态的场景。[monday.com 产品沿革](https://monday.com/p/about/)

Board 可以用列承载日期、负责人和状态，再用视图观察工作负载和甘特图，用自动化发提醒。甘特视图可以显示依赖，基线快照便于比较计划调整前后的日期。计时、关键路径和工作负载等能力要核对套餐。跨项目汇总之前，先统一列名、状态定义与项目模板，后续报表的数据才好对齐。[甘特图及基线](https://support.monday.com/hc/en-us/articles/360015643840-The-Gantt-Chart-View-and-Widget) · [计时列](https://support.monday.com/hc/en-us/articles/360001143809-The-Time-Tracking-Column) · [Workload](https://support.monday.com/hc/en-us/articles/360010699760-The-Workload-Widget) · [产品与套餐](https://monday.com/pricing)

### Linear

Linear 创立于 2019 年，面向以产品研发为主的团队。它用 Issue 管任务和缺陷，用 Project 表示目标范围，用 Cycle 组织按固定节奏推进的工作。适合成员经常在 Backlog、当前迭代和产品路线图之间切换，且偏好简洁工作流的团队。要做客户特定的工数、成本和品质周报时，需要用项目实际流程验证集成和报表投入。[Linear 公司介绍](https://linear.app/about) · [Cycles 使用说明](https://linear.app/docs/use-cycles)

### Microsoft Project 和 Planner Premium

Microsoft Project 桌面版沿着专业排程工具的路线发展，适用于要维护工作日历、依赖、资源分配及计划基线的项目。比如数据中心迁移需要提前协调停机窗口、演练和回退准备，PM 可以保存批准时的排程，再对照后续版本判断延期怎样传导。[Microsoft Project 基线说明](https://support.microsoft.com/en-us/project/set-and-save-a-baseline)

微软在 2025 年将 Project for the web 的能力并入 Microsoft Planner。Planner Premium 适合希望在 Microsoft 365 中共同维护排程的团队，可以使用甘特视图、依赖和关键路径等高级功能，具体以许可证为准。如果同一组织还要统一审批多个项目的投资、分配预算或用正式 EVM 做预测，应再比较专业 PPM 与财务系统的衔接。[微软 Planner 产品说明](https://support.microsoft.com/en-us/planner/frequently-asked-questions-about-microsoft-planner) · [Basic 与 Premium 功能比较](https://support.microsoft.com/en-us/planner/compare-microsoft-planner-basic-vs-premium-plans)

## 多维比较，哪些能接管这套 WBS

下表中的「原生」表示产品有对应能力，具体套餐和权限仍需核对。「配置」表示可以用字段、规则或视图组织。「集成」表示通常要用外部系统、插件或 API 补齐。Excel 一行以本文的模板设计为准。手机上可以横向滑动表格查看全部维度。

| 工具 | 任务层级、排期与依赖 | 迭代与缺陷 | 测试与发布证据 | Git／流水线衔接 |
| --- | --- | --- | --- | --- |
| Excel VBA | 自定义 WBS、依赖与甘特图 | 阶段分类、缺陷汇总 | 填报测试数据，公式检查发布条件 | 集成或手动 |
| Jira | 工作项层级、Timeline，跨团队用 Plans | Scrum／Kanban、Bug 工作项 | 缺陷原生，正式测试用例和结果通常靠集成 | 开发工具集成 |
| GitHub Projects | 子 Issue、阻塞关系与 Roadmap | Iteration 字段、Issue、看板 | Actions 检查与部署记录，人工测试和验收需另设计 | 仓库、PR、Actions 原生 |
| GitLab | 工作项、里程碑与 Roadmap | Issue、看板与 Iteration | CI 测试报告与发布记录，完整测试管理需另评估 | 仓库、MR、CI/CD 原生 |
| Azure DevOps | 工作项层级、依赖与 Delivery Plans | Boards、Sprint、Bug 工作项 | Test Plans 与 Pipelines 可关联需求、测试和构建 | Repos、Pipelines 原生 |
| Asana | 任务与子任务、Timeline／甘特图、依赖 | 可配置任务板与缺陷流程 | 配置验收清单或集成测试系统 | 集成 |
| monday.com | Board、甘特图、依赖与基线快照 | 可配置任务板，专门研发需求另评 monday dev | 配置验收清单或集成测试系统 | 集成 |

Timeline 或 Roadmap 主要解决「什么时候做什么」的可视化。如果合同要求基线冻结、工作日历、关键路径、按依赖重排工期，就用真实的排程测试逐项确认。类似地，测试用例管理与展示 CI 结果也应分开验收。

| 工具 | 工时与人员负载 | 预警与管理报表 | SPI／CPI／EAC | 共同编辑、权限与交接 |
| --- | --- | --- | --- | --- |
| Excel VBA | 逐日填报、按个人与分类汇总 | 自定阈值、趋势和信号灯 | 模板公式，取决于输入与换算口径 | 核对共同编辑条件、宏维护和备份 |
| Jira | 原生工作日志，审批和容量按需扩展 | 过滤器、Dashboard 与自动化 | 集成工时、财务和 BI，或评估扩展 | 权限与工作项历史，配置需交接 |
| GitHub Projects | 自定义字段可汇总少量数据，正式工时需集成 | Insights、工作流与 Actions | 集成财务与分析 | 组织级项目权限和仓库权限分别核对 |
| GitLab | 原生耗时记录，正式审批和容量按需补齐 | 看板、里程碑与规则／集成 | 集成费率、预算、实际成本与分析 | Group／Project 角色，核对部署方式与授权 |
| Azure DevOps | 工作量字段和迭代容量，工时台账另配 | 查询、仪表盘与通知 | 集成工时、财务与分析 | 组织和项目权限，核对不同角色访问级别 |
| Asana | Workload 和时间跟踪，核对套餐 | Portfolio、仪表盘与规则 | 工时、预算功能可作输入，正式 EVM 另建口径 | 项目与组织权限，核对客户访客视图 |
| monday.com | 计时列和 Workload，核对套餐 | Dashboard、列与自动化 | 可做公式与预算视图，正式 EVM 另建口径 | 工作区与 Board 权限，共用模板需有人负责 |

平台在多人协作、工作项历史和工程证据方面可以超过这套表格。自定义公式和客户特定报表则可能由 Excel 做得更快。迁移时博主会逐项问清「哪些必须等价、哪些可以换一种更省力的做法」。

## 以 GitHub 做项目管理为例看具体会省掉什么

以一个虚构的「报表导出改修」为例。产品在 Issue 里确认范围和验收条件，开发提交与该 Issue 关联的 PR，评审意见和 CI 检查留在 PR 上。测试人员把结合测试结果链接回工作项，发布后再附上部署记录及实际验收结果。PM 看到延期时，可以沿一条记录找出卡在接口确认、评审，还是环境验证。团队也少了一步把工程状态抄回 WBS。

**状态自动化要跟着验收语义走。** 在 GitHub，PR 指向默认分支时，合并带关闭关键字的 PR 可以关闭关联 Issue，Projects 的某些内置工作流也会将关闭的事项或合并的 PR 标成 Done。有独立验收步骤的项目，可以用关联而不触发关闭的引用方式，并按需调整 Projects 的内置规则，把 Issue 的状态依次设为「待验收」「已验收」。否则看板上全绿，客户验收可能还没开始。[关联 PR 与 Issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) · [Projects 内置自动化](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-built-in-automations)

工程证据还有边界。合并记录说明代码进了某个分支，流水线通过说明这一版本跑过配置的检查。是否发布、是否满足业务验收、是否还有影响上线的缺陷，应关联对应环境、构建版本、测试结论和审批。测试执行率 100% 与测试通过率 100% 是两回事。发布检查最好能分辨关键缺陷、获批例外和剩余风险，例外也要有负责人和有效期。

### 这些优势能省多少成本？

- **少一次重复更新。** Issue 是任务记录，关联的 PR 和流水线提供工程状态。若周报直接读取 Projects，开发成员就能少填一轮重复的进度表。
- **少花时间核对状态。** PM 可以沿着 Issue 查评审、测试和部署，周会时间可以留给依赖、延期和验收决策。节省多少，可以记录每周为追状态、对齐版本和整理汇报花了多久。
- **更早定位阻塞和返工。** 评审等待、构建失败、测试未通过都有迹可循。收益可以观察阻塞持续时间、回归返工工时和延期次数。没有实测数据时，先把这些收益留在观察项里，避免与省下的汇报工时重复计算。

假设一个 **20 人**团队做 **24 周**的项目。成员以前每人每周在两套系统间重复补录两次，每次 5 分钟，全部省掉相当于 **80 小时**。PM 如果每周再少花 **1～2 小时**做额外的进度核对和周报整理，就是 **24～48 小时**。两类工时分开记录，合计约 **104～128 小时**。按 **5000 日元／小时**的示例成本折算，相当于约 **52～64 万日元**的工时价值。

这是一笔假设账。若迁移、配置等一次性投入是 **30 万日元**，新增订阅和维护在六个月内共花 **6 万日元**，扣掉这些投入后，按工时折算的收益约为 **16～28 万日元**。以 **5000 万日元**的项目预算为参照，约相当于预算的 **0.3%～0.6%**。固定薪资通常照常支付。财务收益要看释放的时间能否转为可计费交付，或者实际减少外包、加班等支出。试点可以取同规模、同阶段的两个统计窗口，比较前后录入、核对与返工工时，再用本项目的费率重算。

## 成本指标要有独立口径

### 交付效率与完工成本

假设团队要交付一套企业内部审批系统，把登录、提交申请、审批、通知等功能拆成 **10 组可以单独验收的工作**。计划给每组工作都分了 500 万日元，项目总预算就是 **5000 万日元**。到了周五，原计划验收 4 组，实际通过验收 3 组，项目账上已经为这 3 组花了 **1875 万日元**。

**挣值管理（Earned Value Management，EVM）** 把计划做的工作和实际做完的工作都按原预算计量。在这个例子里，每验收一组，就把对应的 500 万日元预算计入「挣值」。这样，3 组工作挣到的 1500 万日元衡量的是交付量。真正花掉多少钱，要看实际成本。

| 名词 | 在这个例子里怎么算 |
| --- | --- |
| 完工预算（Budget at Completion，BAC） | 全部 10 组的原预算 **10 × 500 = 5000 万日元** |
| 计划价值（Planned Value，PV） | 周五计划验收 4 组，按原预算计 **4 × 500 = 2000 万日元** |
| 挣值（Earned Value，EV） | 周五实际验收 3 组，按原预算计 **3 × 500 = 1500 万日元** |
| 实际成本（Actual Cost，AC） | 截至周五账上实际发生了 **1875 万日元** 成本 |

**进度绩效指数（Schedule Performance Index，SPI）** 回答「做到截至今天计划的几成」。用做完的 3 组和计划的 4 组比，按原预算折算就是 **SPI = EV ÷ PV = 1500 ÷ 2000 = 0.75**。周五交付了计划工作量的 75%，还差 1 组。想知道最终会不会延期，还得看这一组会卡住哪些后续工作、后面的排期有没有余量。

**成本绩效指数（Cost Performance Index，CPI）** 回答「每花 1 日元，完成了原预算里价值多少的工作」。实际花了 1875 万日元，交付的 3 组在原预算里值 1500 万日元，所以 **CPI = EV ÷ AC = 1500 ÷ 1875 = 0.80**。也就是平均每花 1 日元，完成了原预算里价值 0.8 日元的工作。

周五计划值 2000 万日元里还包含第四组的预算。要看已经验收的 3 组是否超支，用它们自己的 1500 万日元预算作参照。实际成本已经多了 **1875 − 1500 = 375 万日元**。

**完工尚需估算（Estimate to Complete，ETC）** 是从周五到项目结束预计还要花的钱。把它加到已经发生的实际成本上，就得到 **完工估算（Estimate at Completion，EAC）**，也就是预计做完一共会花多少钱。剩余 7 组的原预算是 **BAC − EV = 5000 − 1500 = 3500 万日元**。接下来可以按两种情况算。

**如果接下来还是每花 1 日元，只能完成原预算里价值 0.8 日元的工作。**

- 做完预算为 3500 万日元的剩余工作，预计还要花 **3500 ÷ 0.80 = 4375 万日元**。
- 加上已经花掉的钱，预计总成本为 **1875 + 4375 = 6250 万日元**，比总预算多 1250 万日元。

这个假设把 0.80 的成本绩效指数用在了全部 10 组工作上，也可以直接算 **BAC ÷ CPI = 5000 ÷ 0.80 = 6250 万日元**。

**如果超支只发生在前期，剩下的工作可以按原预算做。** 例如，搭建测试环境时一次性多花了 375 万日元，后续各组仍预计按 500 万日元完成。

- 剩余 7 组预计花 **7 × 500 = 3500 万日元**。
- 加上已经花掉的钱，预计总成本为 **1875 + 3500 = 5375 万日元**，比总预算多 375 万日元。

选哪一种预测，要看前面的成本偏差会不会再发生。比如后面还有同类返工风险，就要重新检查那 7 组的估算。实际项目里，各组工作的预算和完成标准可以不同。周报需要按同一日期和工作范围统计计划价值、挣值与实际成本，确认工时与支出的归属。分母为零或数据未齐时，应标记为「未取得」或「不适用」。[美国能源部的挣值管理说明](https://www.energy.gov/em/earned-value-management)

### 预算、成本和利润要一起看

EVM 可以帮助 PM 预测会不会超预算。要判断最终能赚多少钱，还要把预计可确认的收入与完工成本放在一起看。项目即使按预算完成，毛利也取决于合同收入和实际投入。

| PM 要回答的问题 | 用到的指标或数据 | 可以据此做什么 |
| --- | --- | --- |
| 钱花到哪了？ | 实际成本（AC），可按人员、工作包和成本类别拆分 | 对账，区分实施、测试、返工、外包和环境等支出 |
| 做完预计还要花多少？ | 完工估算（EAC）＝ 已发生成本 ＋ 剩余工作预计成本 | 提前讨论预算、范围、交付顺序和资源安排 |
| 项目做完还能赚多少？ | 预计项目毛利 ＝ 预计可确认收入 − 预计完工成本。毛利率 ＝ 预计项目毛利 ÷ 预计可确认收入 | 对照目标毛利，评估变更报价或成本改善的空间 |
| 改了一轮有没有效果？ | 在相近任务上比较工时、成本、交付周期和返工 | 判断效率提高是否真的覆盖了交接、培训和复核成本 |

举个例子。沿用 **5000 万日元**的项目预算，如果财务估计整个项目可确认的收入为 **6000 万日元**，按预算完成时预计毛利为 **1000 万日元**。如果完工成本升到上面第一种预测的 **6250 万日元**，就会预计亏损 **250 万日元**。如果按第二种预测的 **5375 万日元**完成，则预计有 **625 万日元**毛利。这三笔是同一成本范围下的完工预测。收入要考虑合同约定、验收和已批准的变更，客户已经付款多少则是现金流问题。

### 看到人员成本后，怎么调整团队分工

PM 可以把已审批的工时按**成员、工作包、期间**汇总，再用财务认可且在对应期间生效的成本费率估算人员投入。需要看单人的实际归集成本时，向财务核对账目中的口径、社保等分摊和外包结算。内部标准费率算出的数字适合做预测，和已入账成本有差异时，用差异项对账。对外汇报用团队或工作包汇总即可，个人费率和明细只开放给确有权限的角色。

比如一批重复性的测试任务原本由资深工程师做 **100 小时**，示例成本为 **9000 日元／小时**，合计 **90 万日元**。用标准化测试脚本和交接说明后，由成员承担 80 小时执行，费率为 **5000 日元／小时**，资深工程师用 20 小时复核，另用 10 小时做培训和交接。新安排预计花费 **67 万日元**，比原安排少 **23 万日元**，同时多占用 10 小时团队总工时。

这组数字只说明一种可能的改善方式。下一轮交付要看实际账单、用时、返工和缺陷是否符合预期。成本高的成员可能承担关键设计、客户协调或复核，先区分哪些工作需要资深判断，哪些可以标准化交接，再决定是否调整人员结构。若交付速度变慢或漏检增加，单看单位费率会低估这次调整的代价。

### Excel、GitHub、GitLab、Jira 分别能算到哪一步

| 工具 | 有没有可直接用的成本能力？ | PM 实际怎么做 |
| --- | --- | --- |
| **Excel** | **有通用计算能力。** 可做自己的成本模型和 EVM 模板，数据要自行导入或维护。 | 按项目、工作包、成员和日期维护工时表、费率表、批准基线和财务实绩。用 Power Query 合并数据，以公式计算工时成本、EAC 和预计毛利，再按工作包或月份汇总。 |
| **GitHub Projects** | **有工程数据和数字字段汇总。** 原生 Projects 可以看工作量估算等数字，正式工时、实际成本和毛利需要外部数据。 | 用 Issue 记录工作包编号、验收状态和估算，按需在 Insights 里对数字字段求和。通过 API 取工作项和字段，和已审批工时、费率、收入及财务实绩在 Excel 或 BI 中关联。 |
| **GitLab** | **有原生估时与耗时记录。** 可按条目查看 timelog。完整项目财务和 EVM 需要接入外部数据。 | 在 Issue、Task 或 MR 记录估时和实际耗时，约定同一段工作只记一次。通过工时报告或 GraphQL 取明细，按人、日期和工作包关联费率、预算及财务实绩，再计算指标。 |
| **Jira** | **有原生工作日志。** 可作为费用计算的输入，正式费率、预算和利润一般需要插件或外部财务数据。 | 在工作项记录实际工时，按项目约定确认或审批，再通过 Worklog API 提取成员、发生时间和时长。按有效费率归集人工成本，接入财务的实际支出和收入，在插件、Excel 或 BI 中做成本预测与毛利分析。 |

对应的原生能力可以查阅官方文档。[Excel Power Query](https://support.microsoft.com/en-us/excel/about-power-query-in-excel) · [GitHub Projects 图表配置](https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/configuring-charts) · [GitHub Projects API](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects) · [GitLab 工时记录](https://docs.gitlab.com/user/project/time_tracking/) · [Jira Worklog API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-worklogs/)

如果已有财务台账，可以让工程平台提供**进度、工时和工作包归属**，让财务系统提供**成本、收入和入账时点**，再在分析层统一计算。对账时先标出工时估算和财务实绩的来源。实际成本已经包含已入账的人力费用时，不能再把同一段工时按费率计算一次并加进去。导入第一期时，可以从一条工时和一笔外包费用开始，核对归属、重复计入、费率有效期和跨月情况，再扩展到全项目。

## 导入工具前最好做一次交接演练

平台能不能替代 Excel，最好用一个真实工作流来回答。博主会挑一批跨角色任务，例如一项开发、一项结合测试、一条会影响里程碑的阻塞，连同一周工时和一次周报一起试跑。

1. **先决定每类数据在哪维护。** 保留任务编号、负责人、依赖和验收标准，说明周报从什么地方取数据。内部成本和客户可见进度分开授权。客户对 SaaS、数据存放、代码访问及外部成员权限有要求时，把它们作为候选门槛。
2. **演练一次失败。** 让依赖延期、CI 失败或工时遗漏，观察告警是否能找到负责人，周报能否解释偏差。用同一批数据复算新旧周报。对不上时，先区分漏数、状态含义不同还是统计截点不同，再打开导出文件核对关键关联是否能随项目移交。
3. **请原维护者旁观，让替补独立做完。** 让另一位 PM 或管理员接入成员、更新里程碑、修正报表口径，最后导出归档。如果仍需要原作者远程指导每一步，属人化问题只是换了地方。

最后算一算总成本。Excel 的成本包括开发、回归、培训、冲突恢复和交接时间。SaaS 的成本包括席位、套餐、插件、迁移、接口和管理员时间。试用时可以用上文的工时估算方式，把能实际减少的重复工作与新增维护负担放到同一个周期比较。

如果要负责一个新项目，博主会先看团队在哪里留下工作记录。研发已经在 GitHub 或 GitLab 上工作，就先试仓库旁的工作项和看板。产品、开发、QA 要共同管理复杂工作流，就比较 Jira 和 Azure DevOps。多项目的人员协调更重，就看 Asana 或 monday.com。现有 Excel 里已经验证过的成本公式和客户报表，可以先作为分析与交付层保留。

博主最想通过试用验证的是，**一项工作从计划走到验收时，证据能自然留下，报表能从源头复算，替补能把下一周继续跑下去。** 这些条件满足了，团队才真正拥有这套管理方式。
