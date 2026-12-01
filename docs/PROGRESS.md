# Nordic Prospect AI 开发记录

更新日期（用户本地）2026-12-02

## Phase 1 进度

- [x] 检查当前工作区、Git 及本机运行环境。
- [x] 记录 V1 用户流程、前后端职责及原型已知行为。
- [x] 建立 `main` 本地 Git 仓库、目录结构及忽略规则。
- [ ] 配置并验证 Node.js 24 LTS、npm 和 Python 3.13 虚拟环境。
- [ ] 核对 Activepieces 的触发方式、运行输出和 Google Sheets 表头。
- [ ] 创建空的 GitHub 仓库并验证能推送本地 `main`。

## 原型交接

据已有项目记录，Activepieces 调用 Tavily 搜索北欧 SaaS 企业，提取结构化信息，查重后将新增企业及来源链接存入 Google Sheets，并生成由人工审核的邮件草稿。Scrive 是已存在企业的查重案例，Fintower 是新增案例。当前开发会话尚未重新运行这两个案例。

核对时记录触发方式、输入字段、结果是通过响应返回还是从表格读取、表头和查重键。用于 Git 的资料只保留字段名和去敏示例。原始工作流导出如需存放在项目内，放入已忽略的 `docs/private/`。

## 环境与下一步

本机是 Apple Silicon，Git 2.39.5 和系统 Python 3.9.6 可用。终端未找到 Node.js、npm、GitHub CLI 或 `code` 命令。当前会话访问官方下载站点和 GitHub 时无法解析域名。

在 macOS 安装 Node.js 24 LTS 和 Python 3.13 后，从项目根目录执行 `node --version`、`npm --version`、`python3.13 --version`。然后为后端创建 `backend/.venv`，运行 `backend/.venv/bin/python --version` 验证。npm 管理前端依赖，虚拟环境隔离后端依赖。

环境和原型交接验证通过、远端仓库连接完成后，再进入 Phase 2。
