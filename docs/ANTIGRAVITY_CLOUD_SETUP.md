# Antigravity Web 云端无人值守定时配置指南

AI Frontier Pulse 采用**仓库自包含（Repo-native）**设计：所有抓取、校验、索引脚本和 Skill 都保存在仓库内，因此你可以直接在 **Antigravity Web（Remote Agents 云端环境）** 中开启定时任务，**不需要开电脑**，每天早上自动消耗你的 Antigravity 额度完成生成、核验并推送到 GitHub Pages。

## 1 分钟开启云端定时任务（推荐）

1. 打开 **Antigravity Web**，连接你的 GitHub 仓库：`Feijianchen/ai-frontier-pulse`。
2. 进入左侧 **Automations** 页面，点击新建定时任务（或直接在对话框输入 `/automation`）。
3. 按以下参数配置：
   - **Display Name**: `AI Frontier Pulse Daily`
   - **Schedule**: 每天 `07:00`（北京时间；Antigravity Web 仅支持整点选择，如浏览器为 `GMT+4` 则选 `3:00 AM GMT+4`）
   - **Model**: 推荐使用 `Gemini Pro` 以保证解读深度和审校严谨度
   - **Prompt**: 复制 [`pipeline/prompt_templates/daily_automation_prompt.md`](../pipeline/prompt_templates/daily_automation_prompt.md) 中的完整指令粘贴进去。
4. 确认权限后点击 **Create / Enable** 开启。
5. 建议先点一次 **Run Now** 验证云端容器运行状态。

## 全公网双保险架构（解决云端沙盒 DNS 限制）

由于 Antigravity 云端沙盒 VM 的 Python 环境仅允许直连 GitHub 域名，本仓库通过两条免费 GitHub Actions 工作流实现 **零 API Key、全公网核验、零断流**：

1. **每天 `06:45` 北京时间（`.github/workflows/fetch-sources.yml`）**：在公网环境运行 `fetch_sources.py --ci-snapshot`，完整抓齐全部 **23/23** 一手信源（OpenAI / Google / DeepMind / Hugging Face / arXiv / GitHub），存入独立的 `sources-cache` 分支（不污染 `main` 提交记录）。
2. **每天 `07:00` 北京时间（Antigravity Cloud `AI Frontier Pulse Daily`）**：`fetch_sources.py` 检测到沙盒 DNS 无法解析非 GitHub 域名时，自动从 `sources-cache` 合并当天快照；`verify_issue.py` 对 `raw_sources.json` 中原样命中的非 GitHub 链接允许安全通过（标记 `sandbox_dns_fallback: true`），而**任何未出现在原始快照里的编造链接依旧立即拦截**。
3. **每次推送到 `main`（`.github/workflows/deploy-pages.yml`）**：在构建上线 GitHub Pages 前，自动在公网环境执行 **`verify_issue.py --strict-live`** 对最新一期做**全网实时复检**——任一 URL/GitHub/arXiv/代码校验失败即终止部署！

## 本地备用运行方式

你也可以随时在本地电脑的 Antigravity App 中打开本仓库，直接说：
> “按 `.agents/skills/daily-pulse/SKILL.md` 生成并校验今天的新一期日报”

或者手动分步运行验证脚本：
```bash
python pipeline/fetch_sources.py
python pipeline/verify_issue.py data/issues/2026-12-20.json --raw-cache pipeline/.cache/2026-12-20/raw_sources.json --sync-github-stats --stamp
python pipeline/rebuild_indexes.py
```

## 为什么这套流程能守住“零错误底线”？

1. **一手信源白名单**：`config/sources.json` 严格列出官方 RSS、官方 GitHub Release、arXiv API 和 HF Daily Papers API，并拉黑二手营销号域名。
2. **独立审校清单**：生成草稿后必须按 `pipeline/prompt_templates/fact_check_checklist.md` 逐项核对日期、版本、参数和公式。
3. **Fail-Closed 硬校验**：`pipeline/verify_issue.py` 会实时请求 URL、核对 GitHub API 实时 Star/归档状态、校验 arXiv ID 与标题、检查 `data/history.json` 去重，并**真实运行干货中的 Python 代码**。任何一项不通过即退出码非零，阻止推送。
