# Antigravity Web 云端无人值守定时配置指南

AI Frontier Pulse 采用**仓库自包含（Repo-native）**设计：所有抓取、校验、索引脚本和 Skill 都保存在仓库内，因此你可以直接在 **Antigravity Web（Remote Agents 云端环境）** 中开启定时任务，**不需要开电脑**，每天早上自动消耗你的 Antigravity 额度完成生成、核验并推送到 GitHub Pages。

## 1 分钟开启云端定时任务（推荐）

1. 打开 **Antigravity Web**，连接你的 GitHub 仓库：`Feijianchen/ai-frontier-pulse`。
2. 进入左侧 **Automations** 页面，点击新建定时任务（或直接在对话框输入 `/automation`）。
3. 按以下参数配置：
   - **Display Name**: `AI Frontier Pulse Daily`
   - **Schedule**: 每天 `07:30`（时区 `Asia/Shanghai`，即 cron：`CRON_TZ=Asia/Shanghai 30 7 * * *`）
   - **Model**: 推荐使用你的主力 Gemini 模型（如 `pro` / Gemini Neon）以保证解读深度和审校严谨度
   - **Prompt**: 复制 [`pipeline/prompt_templates/daily_automation_prompt.md`](../pipeline/prompt_templates/daily_automation_prompt.md) 中的完整指令粘贴进去。
4. 确认权限后点击 **Enable** 开启（新建任务默认处于暂停/Disabled 状态）。
5. 建议先点一次 **Run Now** 验证云端容器是否能正常访问 GitHub / arXiv / Hugging Face 并执行 `git push`。

> **提示**：每次云端任务把 `data/` 推送到 `main` 分支后，GitHub Actions（`.github/workflows/deploy-pages.yml`）会在约 1 分钟内自动重新构建并发布到：
> `https://Feijianchen.github.io/ai-frontier-pulse/`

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
