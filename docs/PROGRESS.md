# Nordic Prospect AI 开发记录

更新日期（用户本地）2026-12-04

## Phase 1 进度

- [x] 检查当前工作区、Git 及本机运行环境。
- [x] 记录 V1 用户流程、前后端职责及原型已知行为。
- [x] 建立 `main` 本地 Git 仓库、目录结构及忽略规则。
- [x] 对照导师反馈，确定作品集交付标准和时间预算。
- [x] 配置并验证 Node.js 24 LTS、npm 和 Python 3.13 虚拟环境。
- [x] 核对 Activepieces 的触发方式、运行输出和 Google Sheets 表头。
- [x] 创建私有 GitHub 仓库，连接 `origin`，并验证推送本地 `main`。

## 作品集交付标准

- 先完成 Nordic Prospect AI。Phase 1–8 和 V1–V3 保留。完整业务流程包括发现企业、查看来源、域名去重、解释评分、记录跟进和人工审核邮件草稿。
- 原计划的 42–67 小时作为功能实现的粗估。为学习、调试、测试、部署、界面打磨、文档和面试准备预留时间，整体按 100–150 小时规划。
- 每个阶段验收时，顺手记录实际功能、遇到的问题、解决方案、技术选型理由和验证结果。项目开发期间同步求职。CV 随完成度更新，只使用已实现的功能和可复述的证据。
- Phase 8 完善 GitHub 个人主页 README 并置顶项目。项目 README 用简短的 Purpose、Approach、Results 三部分说明问题、做法和已验证结果，首屏放在线 Demo 和代表性截图。架构、API 和本地运行详情可通过链接按需查看。
- 以搜索结果、销售阶段分布和待跟进客户设计 Dashboard。Phase 2 用模拟数据验证页面布局，最终用演示数据检查指标与列表一致，再将截图放进项目 README。
- 将 Scrive 已存在时跳过和 Fintower 新发现时新增作为可复检案例。记录检查条件及结果，区分原型和新网站各自的验证证据。面试准备重点涵盖前后端职责、来源留存、域名去重和外部 API 失败处理。

## 原型交接

据已有项目记录，Activepieces 调用 Tavily 搜索北欧 SaaS 企业，提取结构化信息，查重后将新增企业及来源链接存入 Google Sheets，并生成由人工审核的邮件草稿。Scrive 是已存在企业的查重案例，Fintower 是新增案例。当前开发会话尚未重新运行这两个案例。

已查看 `Weekly Nordic SaaS Prospect Research` 和 `Prospects` 工作表。发布版本每周一 09:00（Europe/Stockholm）触发，调用 `Nordic SaaS Prospecting Agent`。搜索条件写在该步骤的 `Prompt` 中，要求按标准化域名查重，有可靠来源的新企业才写入表格，邮件仅生成草稿。流程画布只有定时和代理两个节点。

`Prospects` 的第一行有 16 个字段：`Run_Date`、`Company`、`Domain`、`Market`、`Product_or_Service`、`Customer_Type`、`Pricing_Signal`、`Buyer_Roles`、`Verified_Contact_if_Public`、`Fit_Score`、`Fit_Reason`、`Source_URLs`、`Email_Subject`、`Email_Draft`、`Confidence`、`Review_Status`。

11 月 30 日那次运行的导出包含 `prompt`、`steps`、`status`。`steps` 记录工具调用和文字总结，未提供固定结构的客户对象。读表先因范围重复附带工作表名而两次报错，改用 `A1:Z100` 后成功。代理对照已有域名、查看 Sellra 官网及定价页，并将 Sellra 新增到第 4 行。该次写入回执只有 15 列（`A4:O4`）。现场核对 `I4:P4` 发现 `Fit_Score` 原拟填 `4`，实际却填入评分理由，后面的字段向左错位，`Review_Status` 为空。

V1 对接时定义自己可校验的客户数据结构，按固定字段映射写入，并验证评分类型、空字段和写入回执。把 Sellra 的列错位作为验收用例。表格历史数据尚未修正。

用于 Git 的资料只保留字段名和去敏示例。原始工作流导出如需存放在项目内，放入已忽略的 `docs/private/`。

## 环境与下一步

在 Apple Silicon Mac 的工作区内安装并验证了 Node.js 24.23.0、npm 11.21.3 和 Python 3.13.18。安装目录是项目旁边的 `../work/nordic-runtime/`。在项目根目录运行以下命令可在当前终端使用 Node.js 并检查虚拟环境。

```bash
export PATH="$PWD/../work/nordic-runtime/node/node-v24.23.0-darwin-arm64/bin:$PATH"
node --version
npm --version
backend/.venv/bin/python --version
backend/.venv/bin/python -m pip --version
```

`backend/.venv` 已创建，Python 和 pip 均验证通过，Git 忽略规则已验证。首次推送后已核对本地 `main` 和 GitHub 上的 `main` 指向同一提交。Phase 1 完成。

## Phase 2 进度

- [x] 在 `frontend/` 初始化 React、TypeScript、Vite 和 Tailwind CSS。生产构建、代码检查及本地 HTTP 检查均已通过。
- [x] 搭建 Dashboard、Discover、Prospects 和企业详情路由。使用同一份模拟数据展示销售阶段、待跟进名单和搜索结果。
- [x] 在浏览器核对阶段分布共 8 家、待跟进 3 家，验证瑞典筛选、公司详情刷新和返回列表。
- [x] 从 Dashboard 跳转到待跟进名单。客户列表支持按市场、销售阶段和待跟进状态筛选，详情显示模拟评分依据。
- [x] 验证组合筛选、空结果、清除筛选、刷新以及从详情返回后保留筛选。

## Phase 3 进度

- [x] 建立 FastAPI 健康检查 `GET /api/health` 和搜索接口 `GET /api/prospects`。演示数据集中在 `backend/data/prospects.json`，Pydantic 在加载时校验字段和评分范围。
- [x] React 通过 Vite 的 `/api` 代理读取后端数据。Discover 把市场和关键词作为查询参数发给 FastAPI；Dashboard、列表和详情使用同一份后端数据。
- [x] 验证直连接口、代理接口、空结果、非法参数和浏览器搜索；瑞典与 `workflow` 组合查询返回 Birchflow。
- [x] 建立 `POST /api/discovery/activepieces`，使用模拟响应验证请求格式、响应结构和超时处理。
- [x] 发布并验证独立 Activepieces 测试流程。通过本地 FastAPI 发起已认证请求，云端返回 HTTP 200 和 `{"results":[]}`。缺少或使用错误认证头的两次请求均未得到测试结果，Activepieces 返回 HTTP 500。
- [x] 建立 `POST /api/discovery/jobs` 提交任务及 `GET /api/discovery/jobs/{id}` 查询状态。浏览器按任务 ID 查询结果，刷新后可恢复同一任务。
- [x] 用演示数据和已认证的云端测试 Webhook 验证后台任务。云端测试经历 `queued → running → succeeded`，结果为测试流程返回的空列表。
- [ ] 将真实搜索接到 Webhook 并验证返回结果。

从项目根目录打开两个终端窗口。第一个启动后端，首次安装依赖时先执行第一行。

```bash
backend/.venv/bin/python -m pip install -r backend/requirements.txt
backend/.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

第二个终端构建并预览前端。打开 `http://127.0.0.1:5174/` 查看 Dashboard，打开 `http://127.0.0.1:8000/docs` 查看 API 文档。

```bash
export PATH="$PWD/../work/nordic-runtime/node/node-v24.23.0-darwin-arm64/bin:$PATH"
cd frontend
npm run build
npm run preview -- --host 127.0.0.1 --port 5174
```

FastAPI 目前筛选的是 8 条模拟记录。真实搜索接入后，需重新核对搜索结果、销售阶段和客户列表的统计，再把发布版截图放进 README。

独立测试流程 `Nordic Prospect AI - Webhook Test` 使用 Catch Webhook 和 Return Response，固定返回 `{"results":[]}`。同步端点只用于连通性测试。历史搜索耗时约五分钟，超过 Activepieces 在触发器中标明的 30 秒同步响应限制。真实搜索应作为异步任务接入。后端使用 `NordicProspectAI/0.1` 标识自己的 HTTP 请求。本地 Webhook 设置保存在已忽略的 `backend/.env`。从项目根目录执行以下命令可在启动后端时加载测试配置。

当前任务状态保存在 FastAPI 单进程内存中，刷新网页可以恢复查询，重启后端会清除任务。后续接入真实工作流时，云端异步启动搜索并按任务 ID 存放结果，FastAPI 通过短请求查询状态。

```bash
set -a
source backend/.env
set +a
backend/.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```
## Phase 3 真实搜索验证

- 网站通过 FastAPI 向 Activepieces 提交后台搜索任务。
- Activepieces 调用 Tavily 搜索，并按任务 ID 保存和返回网页来源。
- 使用 Sweden 和 workflow automation 测试，页面成功展示搜索来源。
- 已验证来源链接可以打开，刷新页面后结果仍然显示。
- 当前任务状态保存在后端内存中，重启后端会清除任务。
- Dashboard 和客户列表仍使用模拟数据。企业信息提取、数据库保存和评分将在后续阶段继续开发。


## Phase 4 数据库开发进度

- 已创建独立的本地 PostgreSQL 实例和 nordic_prospect 数据库。
- 已创建 companies 基础表，建表语句保存在 backend/schema.sql。
- 已通过 SQLAlchemy 和 psycopg 连接数据库。
- 已测试企业新增、查询、修改、删除接口。
- 已测试完全相同域名的重复添加，接口返回 409。
- 待完成域名标准化、其他数据表设计及网站与数据库的连接。


## 域名标准化测试

- 新增和修改企业时，后端会处理域名大小写、网址前缀和 www 前缀。
- 已测试网址形式与大写域名形式，标准化后能识别重复并返回 409。
- 已测试空白域名，接口返回 422。
- 数据库中的历史记录仍需单独检查和标准化。


## 企业字段扩展

- 已为 companies 表增加行业、销售阶段、评分、跟进状态、业务介绍和匹配理由。
- 已更新 SQLAlchemy 模型，以及企业新增、修改和查询接口。
- 已测试新增和修改扩展字段，并通过查询接口验证结果。
- 待完成其他数据表设计，以及网站客户页面与数据库连接。


## 搜索历史持久化进度

- 已创建搜索历史和网页来源表。
- 已将搜索任务状态和结果接入 PostgreSQL。
- 已测试演示搜索结果在后端重启后仍可查询。
- 已增加搜索历史列表接口。
- 已测试真实搜索来源的保存与重启后恢复，测试返回 5 条来源。
- 待处理后端运行途中退出时遗留的任务状态。
- 搜索历史列表尚未接入前端页面。


## 数据库页面进度

- 已测试真实搜索来源保存到数据库，并在后端重启后取回。
- 已增加 Database Companies 页面，从 PostgreSQL 读取企业。
- 已验证三条测试企业显示在页面上，缺失字段显示为 Not set。
- Dashboard 和 Prospects 已连接数据库。浏览器中核对企业总数为 3，阶段为 Contacted 1、Not set 2，详情页空字段显示 Not set。
- Discover 保留演示搜索数据和真实网页搜索，演示企业详情使用独立路由。
- 前端构建和代码检查通过，用户确认页面和跳转正常。
- 后端异常退出时的任务恢复仍待完善。


## Search History 页面

- 已增加搜索历史页面，读取 PostgreSQL 中的任务记录。
- 页面显示搜索条件、数据来源、状态和创建时间。
- 已测试从成功的历史任务跳转到 Discover 并重新查看结果。
- 已测试刷新后历史记录仍然显示。
- 待完善后端运行途中退出时的任务状态恢复。


## 搜索任务超时处理

- 搜索任务创建超过 30 分钟后仍处于 queued 或 running 时，会在查询或提交搜索时标记为 failed。
- 已测试旧测试任务被标记为 failed。
- 已测试正常演示搜索仍能返回结果。
- 当前超时处理不会自动重新运行搜索。


## Phase 4 阶段记录

- 已创建 PostgreSQL 数据库、企业表、搜索历史表、来源表、用户表、邮件草稿表和销售进度记录表。
- 已使用 SQLAlchemy 和 psycopg 连接 FastAPI 与数据库。
- 已测试企业基础增删改查、相同域名查重和部分域名标准化。
- 已测试搜索任务与来源保存，并在后端重启后取回。
- Dashboard、Prospects 和 Search History 已读取数据库数据。
- 已核对 Dashboard 与 Prospects 的企业数量一致。
- 待后续完善用户认证与数据隔离、邮件草稿和销售进度功能。
- 待检查已有企业域名的历史数据，完善任务中断处理。

## Phase 5 直接搜索进度

- 已安装 Tavily Python SDK，项目依赖记录为 tavily-python 0.8.5。
- 已通过 Python 直接调用 Tavily，网站 Direct Tavily 搜索任务返回 5 条网页来源。
- 搜索结果已持久化，可通过任务接口查询；直接搜索结果的后端重启恢复尚待验证。
- 企业信息提取、匹配评分和邮件草稿生成仍待开发。

## Phase 5 企业提取与评分

- 已接入 Gemini 从已保存的网页来源中提取候选企业，人工核对官网域名后可保存至数据库。
- 已支持在企业记录中保存单条来源链接；旧记录可能没有来源。
- 已增加手动触发的示例规则评分，使用已保存的市场、简介、行业及来源字段，并显示加分理由。该评分不是事实核验，也不是官方销售标准。
- 邮件草稿生成与销售进度管理仍待开发。
