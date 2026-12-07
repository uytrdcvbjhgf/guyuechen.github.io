+++
title = '什么是好的项目管理工具？从 Excel VBA 到 Jira 与 GitHub'
date = 2026-12-07T12:49:33+09:00
draft = false
categories = ['career']
tags = ['management']
description = '从一份 Excel VBA WBS 模板出发，比较 Jira、Azure DevOps、GitHub、GitLab、Asana 和 monday.com，讨论工程追溯、成本口径与团队交接。'
+++

最近，我研究了一位同事做的 Excel VBA 项目管理工具。它能从 WBS 排计划，汇总工时、成本和质量数据，还能提示任务延期、输入异常或发布条件未达标。我第一反应是，这份表替 PM 省掉了不少手工汇总。接着想到另一个问题：**有一天，最熟悉这套工具的人不在，其他人还能不能独立发周报、解释指标、修改计划？**

我也在一家日本大型券商的项目里见过用 GitHub 管理项目。一个是从计划和报表出发，一个是从代码仓库和交付过程出发。两条路都能让团队看到进展，区别在于进展从哪里来、出了偏差谁能查清楚，以及需要为此付出多少维护成本。

我对好工具的判断是：**项目成员能顺手留下记录，PM 能用这些记录做决定，换一个人也能按同一口径接手。** 下面用这份 WBS 模板作参照，比一比不同平台能接住哪些工作。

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

这里还有一个容易误会的地方。微软支持在符合条件的 Microsoft 365 客户端和 OneDrive 或 SharePoint Online 上共同编辑 `.xlsm`。Excel 网页版可以打开和编辑含宏的工作簿，运行 VBA 则需要桌面版。对这一类模板，我会实测成员同时填报、PM 执行批量更新、旧版本恢复和交接后的重跑，尤其要验证会重建工作表的操作能否在保留历史数据的情况下执行。[Excel 共同编辑条件](https://support.microsoft.com/en-us/excel/get-started/collaborate-on-excel-workbooks-at-the-same-time-with-co-authoring) · [Excel 网页版的 VBA 支持范围](https://support.microsoft.com/en-us/excel/work-with-vba-macros-in-excel-for-the-web)

## 判断工具好不好，先看这个工作怎么流转

如果一家日本客户每周要看阶段计划、工数实绩、品质数据和课题表，这些交付要求需要保留。其他地区也有依合同设定基线、做成本和质量报告的项目。实际选型上，我会按谁更新数据、谁读数据、谁批准变更来分场景，不用国家或行业标签直接决定产品。

| 要解决的问题 | 优先比较的方向 | 选择理由 |
| --- | --- | --- |
| 多角色一起管理需求、缺陷和迭代 | Jira、Azure Boards | 产品、开发和 QA 可以围绕工作项协作，查询和工作流便于统一 |
| 研发日常已经围绕代码和流水线运转 | GitHub Projects、GitLab | 工作项离 PR／MR、评审、CI 和部署记录近，容易保留证据 |
| 多部门共享计划、里程碑和人员负载 | Asana、monday.com | 非开发角色可以直接更新进度，PM 能跨项目看时间和资源 |
| 合同要求正式基线、资源计划和财务预测 | 专业排程或项目组合管理（PPM）工具，再配财务数据 | 需要的是审批后的基线、实际成本和预测口径，工作项平台可以继续负责执行 |
| 团队很小、交付周期短，或者工具环境受限 | 组织维护的 Excel 模板，或客户批准的内部平台 | 现有报表易复用，导入成本低，可用性和交接要实际验证 |

几个判断标准比功能清单更有用。

1. **一件事只维护一次。** 截止日、负责人、阻塞原因应有可识别的权威记录。看板、周报、客户视图可以不同，读的应是同一个数据源。
2. **状态有证据。** 开发、评审、测试、上线、验收各有对应记录。让成员描述剩余风险和预计完成日，也比只填一个「完成 70%」更有用。
3. **规则属于团队。** 工作流、费率、阈值和自动化有明确负责人、备份人及变更记录。平台配置太多，同样会出现只有一人能改规则的属人化问题。
4. **项目能顺利退出。** 客户能按约定只看必要内容。归档或换工具时，能拿回任务、依赖、附件、评论、关键历史，以及复算报表所需的字段与配置。能导出一张 CSV 只是起点。

## 七种工具，各自适合什么项目

推荐指数以 **10～30 人、中长期的软件交付项目**为讨论基准，默认通过了客户和企业的安全、授权评估。★★★★★ 表示优先试用，★★★★☆ 表示匹配相应团队或现有工具链时优先，★★★☆☆ 表示更适合作为局部工具或过渡方案。评分反映推荐条件，可以随实际约束变化。

| 工具 | 最值得用的地方 | 主要代价或边界 | 推荐指数 |
| --- | --- | --- | --- |
| Excel VBA | 按内部 WBS、表式和公式定制，汇总成本和周报很灵活 | 宏、公式、版本、备份以及恢复能力要由团队维护 | ★★★☆☆ |
| Jira | 需求、迭代、缺陷、跨角色工作流统一到工作项 | 管理员仍需管配置，跨项目 Plans 和扩展需核对套餐 | ★★★★★ |
| Azure DevOps | Boards、Repos、Pipelines 和 Test Plans 形成完整的工程记录 | 初始配置较多，测试角色权限和授权需单独核对 | ★★★★★ |
| GitHub Projects | 在 GitHub 上直接管理 Issue 和 PR，减少研发团队多填一次进度 | 工时审批、复杂排程和跨部门资源管理需另配 | ★★★★☆ |
| GitLab | 规划、MR、流水线测试报告和部署可以留在同一平台 | Roadmap、Iteration 等能力受版本和授权限制 | ★★★★☆ |
| Asana | Portfolio 和 Workload 便于管理层看多项目进度和负载 | 工程追溯主要靠集成，高级资源与时间能力看套餐 | ★★★★☆ |
| monday.com | 表格式 Board 便于 Excel 用户迁移，可叠加甘特图、基线和自动化 | Board 和字段容易各自为政，需提前统一模板 | ★★★★☆ |

**Jira** 适合先确定需求、任务、缺陷怎样进入和流出，再为各角色设看板、工作流、仪表盘和自动化。它有原生工作日志，也能关联代码变更。跨多个团队的高级 Plans 属于 Jira Cloud Premium／Enterprise 范围。典型的第一步是共用一个工作项模板和一组完成标准，只有确实有不同审批要求时才新增工作流。[Jira 功能](https://www.atlassian.com/software/jira/features) · [高级 Plans](https://support.atlassian.com/jira-software-cloud/docs/what-is-advanced-roadmaps/) · [工作日志](https://support.atlassian.com/jira-software-cloud/docs/log-time-on-an-issue/) · [开发工具集成](https://support.atlassian.com/jira-cloud-administration/docs/integrate-with-development-tools/)

**Azure DevOps** 的强项是把 Azure Boards 工作项、代码提交、构建和测试关联起来。Delivery Plans 可以按迭代查看多个团队的交付计划及相应依赖。需要正式测试用例、测试套件与需求的关联时，Azure Test Plans 尤其值得比较，相关访问级别要算在授权里。Boards 的预计、剩余、已完成工作量字段适合跟踪工作量，按人、按天审批的工时台账仍要单独设计。[Azure DevOps 服务](https://learn.microsoft.com/en-us/azure/devops/user-guide/what-is-azure-devops?view=azure-devops) · [Delivery Plans](https://learn.microsoft.com/en-us/azure/devops/boards/plans/review-team-plans?view=azure-devops) · [工作量字段](https://learn.microsoft.com/en-us/azure/devops/boards/queries/query-numeric?view=azure-devops) · [Test Plans](https://learn.microsoft.com/en-us/azure/devops/test/overview?view=azure-devops)

**GitHub Projects** 把 Issue 和 PR 放进表格、看板和 Roadmap，组织级项目可以汇集多个仓库的工作。任务状态、优先级和日期可以用字段管理，工作项可用子任务及依赖组织，Actions 可以留下 CI 和部署记录。如果团队本来就在 GitHub 上协作，需求、代码和交付证据能串起来，我会把它提高到 ★★★★★。客户参加例会时则要特别确认可见性，项目的查看权限本身不会授予私有仓库中的条目访问权限。[GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects) · [事项依赖](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies) · [项目访问权限](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-access-to-your-projects) · [GitHub Actions](https://docs.github.com/en/actions)

**GitLab** 的 Issue、MR、CI/CD 和测试报告也可以连成同一条交付链，并有原生预计工时和实际耗时记录。Epic 可组织较大工作，Roadmap 和 Iteration 要结合所用版本和订阅核对。已有 GitLab 仓库、Runner、发布审批和权限体系时，我也会把它提高到 ★★★★★。要汇报批准预算、费率和 EAC 时，可以从 GitLab 取工作项和工时，再由财务和分析层统一口径。[GitLab Issues](https://docs.gitlab.com/user/project/issues/) · [Roadmap](https://docs.gitlab.com/user/group/roadmap/) · [Iteration](https://docs.gitlab.com/user/group/iterations/) · [工时跟踪](https://docs.gitlab.com/user/project/time_tracking/) · [流水线测试报告](https://docs.gitlab.com/ci/testing/unit_test_reports/)

**Asana** 适合 PM 同时对齐几个项目的里程碑、负责人和人员负载。例如同一个人被安排在两个项目的上线周，Workload 能让冲突在重新排程前被看见。Portfolio、工作量与时间跟踪的可用范围看套餐。用于跨部门协调时它可以优先试，开发团队仍可把代码、测试结果留在原工程平台，并链接回任务。[Asana 功能](https://asana.com/features) · [Workload](https://asana.com/features/resource-management/workload) · [套餐与功能](https://asana.com/pricing)

**monday.com** 适合习惯以行列管理任务、又想增加共同编辑、自动提醒和仪表盘的团队。Board 可容纳日期、负责人和状态，也可以用甘特图查看依赖、保存计划基线快照。工作负载、计时、关键路径等要核对对应套餐。建议先统一项目模板和跨 Board 汇总字段，后面再按需加自动化。[甘特图及基线](https://support.monday.com/hc/en-us/articles/360015643840-The-Gantt-Chart-View-and-Widget) · [计时列](https://support.monday.com/hc/en-us/articles/360001143809-The-Time-Tracking-Column) · [Workload](https://support.monday.com/hc/en-us/articles/360010699760-The-Workload-Widget) · [产品与套餐](https://monday.com/pricing)

## 多维比较，哪些能接管这套 WBS

下表中的「原生」表示产品有对应能力，具体套餐和权限仍需核对。「配置」表示可以用字段、规则或视图组织。「集成」表示通常要用外部系统、插件或 API 补齐。Excel 一行以本文的模板设计为准。手机上可以横向滑动表格查看全部维度。

| 工具 | 任务层级、排期与依赖 | 迭代与缺陷 | 测试与发布证据 | Git／流水线衔接 |
| --- | --- | --- | --- | --- |
| Excel VBA | 自定义 WBS、依赖与甘特图 | 阶段分类、缺陷汇总 | 填报测试数据，公式检查发布条件 | 集成或手动 |
| Jira | 工作项层级、Timeline，跨团队用 Plans | Scrum／Kanban、Bug 工作项 | 缺陷原生，正式测试用例和结果通常靠集成 | 开发工具集成 |
| Azure DevOps | 工作项层级、依赖与 Delivery Plans | Boards、Sprint、Bug 工作项 | Test Plans 与 Pipelines 可关联需求、测试和构建 | Repos、Pipelines 原生 |
| GitHub Projects | 子 Issue、阻塞关系与 Roadmap | Iteration 字段、Issue、看板 | Actions 检查与部署记录，人工测试和验收需另设计 | 仓库、PR、Actions 原生 |
| GitLab | 工作项、里程碑与 Roadmap | Issue、看板与 Iteration | CI 测试报告与发布记录，完整测试管理需另评估 | 仓库、MR、CI/CD 原生 |
| Asana | 任务与子任务、Timeline／甘特图、依赖 | 可配置任务板与缺陷流程 | 配置验收清单或集成测试系统 | 集成 |
| monday.com | Board、甘特图、依赖与基线快照 | 可配置任务板，专门研发需求另评 monday dev | 配置验收清单或集成测试系统 | 集成 |

Timeline 或 Roadmap 主要解决「什么时候做什么」的可视化。如果合同要求基线冻结、工作日历、关键路径、按依赖重排工期，就用真实的排程测试逐项确认。类似地，测试用例管理与展示 CI 结果也应分开验收。

| 工具 | 工时与人员负载 | 预警与管理报表 | SPI／CPI／EAC | 共同编辑、权限与交接 |
| --- | --- | --- | --- | --- |
| Excel VBA | 逐日填报、按个人与分类汇总 | 自定阈值、趋势和信号灯 | 模板公式，取决于输入与换算口径 | 核对共同编辑条件、宏维护和备份 |
| Jira | 原生工作日志，审批和容量按需扩展 | 过滤器、Dashboard 与自动化 | 集成工时、财务和 BI，或评估扩展 | 权限与工作项历史，配置需交接 |
| Azure DevOps | 工作量字段和迭代容量，工时台账另配 | 查询、仪表盘与通知 | 集成工时、财务与分析 | 组织和项目权限，核对不同角色访问级别 |
| GitHub Projects | 自定义字段可汇总少量数据，正式工时需集成 | Insights、工作流与 Actions | 集成财务与分析 | 组织级项目权限和仓库权限分别核对 |
| GitLab | 原生耗时记录，正式审批和容量按需补齐 | 看板、里程碑与规则／集成 | 集成费率、预算、实际成本与分析 | Group／Project 角色，核对部署方式与授权 |
| Asana | Workload 和时间跟踪，核对套餐 | Portfolio、仪表盘与规则 | 工时、预算功能可作输入，正式 EVM 另建口径 | 项目与组织权限，核对客户访客视图 |
| monday.com | 计时列和 Workload，核对套餐 | Dashboard、列与自动化 | 可做公式与预算视图，正式 EVM 另建口径 | 工作区与 Board 权限，共用模板需有人负责 |

平台在多人协作、工作项历史和工程证据方面可以超过这套表格。自定义公式和客户特定报表则可能由 Excel 做得更快。迁移时我会逐项问清「哪些必须等价、哪些可以换一种更省力的做法」。

## GitHub 项目管理，具体省掉了什么

以一个虚构的「报表导出改修」为例。产品在 Issue 里确认范围和验收条件，开发提交与该 Issue 关联的 PR，评审意见和 CI 检查留在 PR 上。测试人员把结合测试结果链接回工作项，发布后再附上部署记录及实际验收结果。PM 看到延期时，可以沿一条记录找出卡在接口确认、评审，还是环境验证。团队也少了一步把工程状态抄回 WBS。

**状态自动化要跟着验收语义走。** 在 GitHub，PR 指向默认分支时，合并带关闭关键字的 PR 可以关闭关联 Issue，Projects 的某些内置工作流也会将关闭的事项或合并的 PR 标成 Done。有独立验收步骤的项目，可以用关联而不触发关闭的引用方式，并按需调整 Projects 的内置规则，把 Issue 的状态依次设为「待验收」「已验收」。否则看板上全绿，客户验收可能还没开始。[关联 PR 与 Issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) · [Projects 内置自动化](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-built-in-automations)

工程证据还有边界。合并记录说明代码进了某个分支，流水线通过说明这一版本跑过配置的检查。是否发布、是否满足业务验收、是否还有影响上线的缺陷，应关联对应环境、构建版本、测试结论和审批。测试执行率 100% 与测试通过率 100% 是两回事。发布检查最好能分辨关键缺陷、获批例外和剩余风险，例外也要有负责人和有效期。

## 成本指标要有独立口径

工时日志只说明投入了多久。人员负载关注某段时间还能接多少工作。挣值管理（EVM）需要进一步回答「截至统计日，按批准的计划该交多少，实际上交了多少，为此花了多少」。这三类问题需要不同的数据，不能用某个产品有 Time Tracking 来替代功能验收。

例如，一个项目总预算 **100 万日元**。截至周五，计划交付工作的预算价值（PV）为 40 万，实际已完成工作的预算价值（EV）为 30 万，实际发生的成本（AC）为 37.5 万。PV、EV 和 AC 都以同一货币、同一范围和同一截点计。

| 指标 | 示例值 | 怎样解读 |
| --- | --- | --- |
| SPI = EV ÷ PV | 0.75 | 挣到的预算价值为截至当日计划值的 75%，不直接等于工期将延长 25% |
| CPI = EV ÷ AC | 0.80 | 实际支出每 1 日元，挣到约 0.8 日元的预算价值 |
| EAC = BAC ÷ CPI | 125 万日元 | 假设当前成本效率延续，完工时可能比原预算多花 25 万日元 |

这里的 BAC 是完工预算。若这次成本偏差是一次性的，剩余工作预计能按原估算完成，可以用 AC +（BAC − EV）作为另一种预测，结果是 107.5 万日元。差异来自对剩余工作的假设。算式背后还需要约定什么时候确认工作完成、如何变更基线、成本从哪里导入，以及费率按小时、人日还是人月统一。分母为零或数据未齐时，应先标记「未取得」或「不适用」。[美国能源部的挣值管理说明](https://www.energy.gov/em/earned-value-management)

如果选 Jira，我会让 Jira 管任务、缺陷和工作流，用团队认可的工时台账与财务实际成本提供输入，再让 BI 或仍在使用的 Excel 计算批准的指标。Azure DevOps、GitHub、GitLab 也可以用同一思路。这样，客户周报能保留熟悉的格式，报表公式还能独立审阅和回算。选插件时要拿真实口径做样例，验证工时审批、历史费率、调整分录和导出范围。

## 换工具之前，做一次交接演练

平台能不能替代 Excel，最好用一个真实工作流来回答。我会挑一批跨角色任务，例如一项开发、一项结合测试、一条会影响里程碑的阻塞，连同一周工时和一次周报一起试跑。

1. **先决定每类数据在哪维护。** 保留任务编号、负责人、依赖和验收标准，说明周报从什么地方取数据。内部成本和客户可见进度分开授权。客户对 SaaS、数据存放、代码访问及外部成员权限有要求时，把它们作为候选门槛。
2. **演练一次失败。** 让依赖延期、CI 失败或工时遗漏，观察告警是否能找到负责人，周报能否解释偏差。用同一批数据复算新旧周报。对不上时，先区分漏数、状态含义不同还是统计截点不同，再打开导出文件核对关键关联是否能随项目移交。
3. **请原维护者旁观，让替补独立做完。** 让另一位 PM 或管理员接入成员、更新里程碑、修正报表口径，最后导出归档。如果仍需要原作者远程指导每一步，属人化问题只是换了地方。

最后算一算总成本。Excel 的成本包括开发、回归、培训、冲突恢复和交接时间。SaaS 的成本包括席位、套餐、插件、迁移、接口和管理员时间。假设有 20 人，每人每周在两个系统里重复补录两次，每次 5 分钟，一年按 48 个工作周就是 **160 小时**。这个例子只用来说明重复录入为什么值得计量，试用时应记录团队自己的真实时间。

如果现在让我负责一个新项目，我会先看团队在哪里留下工作记录。研发已经在 GitHub 或 GitLab 上工作，就先试仓库旁的工作项和看板。产品、开发、QA 要共同管理复杂工作流，就比较 Jira 和 Azure DevOps。多项目的人员协调更重，就看 Asana 或 monday.com。现有 Excel 里已经验证过的成本公式和客户报表，可以先作为分析与交付层保留。

我最想通过试用验证的是，**一项工作从计划走到验收时，证据能自然留下，报表能从源头复算，替补能把下一周继续跑下去。** 这些条件满足了，团队才真正拥有这套管理方式。
