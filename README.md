# AI Frontier Pulse · 前沿脉搏

面向**人工智能专业本科生**的**零幻觉每日 AI 前沿情报台**，由 **Antigravity + Gemini** 驱动，采用 **Fail-Closed 三层校验管线**，并通过 GitHub Actions 自动部署到 GitHub Pages。

🌐 **在线看板**：[https://Feijianchen.github.io/ai-frontier-pulse/](https://Feijianchen.github.io/ai-frontier-pulse/)

---

## 核心特色

- **黄金 15 分钟精简节奏**
  - **大模型厂商与基础设施动态**（每日 0–4 条）：仅收录官方博客、官方 RSS 与官方 GitHub Release 一手消息，无大事绝不凑数。
  - **前沿论文精选**（常规一/三/五，遇重磅加推）：聚焦 AI 主流方向高信号论文（HF Daily Papers / arXiv），附带大三友好“核心直觉 + 前置知识 + 复现性”。
  - **值得读源码的 GitHub 项目**（每日 0–2 个）：经 GitHub API 实时校验活跃度与协议，给出具体源码阅读切入点。
  - **每日学习微实验 / 周末迷你项目**（每日 1 篇）：围绕 8 大模块 32 个 AI 核心基础主题循序渐进推进，附带 **Python 3 标准库零依赖、经校验器实际运行通过** 的代码示例。
- **四合一静态 Web 看板**
  - 今日速递（含核验徽章与历史期数切换）
  - 大模型厂商变更雷达（按厂商/类型过滤时间线）
  - 论文与 GitHub 检索库（全文检索 + 领域标签过滤）
  - AI 学习路线图（8 模块 32 主题进度打卡）
  - 收藏与本地笔记（`localStorage` 存储，支持一键 JSON 导入/导出备份）
  - 支持明/暗主题切换与手机端自适应阅读。

---

## 零幻觉三层硬校验架构（Fail-Closed）

```mermaid
flowchart LR
    A["一手信源白名单<br/>(官方 RSS / GitHub API / arXiv / HF)"] --> B["fetch_sources.py<br/>确定性抓取快照"]
    B --> C["Gemini 策展编辑<br/>(.agents/skills/daily-pulse)"]
    C --> D["独立审校清单<br/>(fact_check_checklist.md)"]
    D --> E["verify_issue.py<br/>Fail-Closed 硬校验"]
    E --> F{"全部通过?"}
    F -- "否 (剔除/中止)" --> C
    F -- "是 (盖章)" --> G["rebuild_indexes.py<br/>生成 6 个聚合索引"]
    G --> H["git push main<br/>GitHub Actions 自动部署 Pages"]
```

`pipeline/verify_issue.py` 会强制执行 6 项硬检查，任一失败即返回非零退出码阻止发布：
1. **Schema 完整性与字段校验**
2. **一手信源域名白名单**（拉黑 Medium / 知乎 / CSDN / 36kr / 机器之心等二手来源）
3. **Live URL 可达性检查**
4. **GitHub API 实时核验**（验证非归档、实时 Star / Forks / Language / License / 最近提交时间）
5. **arXiv API 核验**（验证 arXiv ID 存在且标题匹配）
6. **去重检查 + Python 代码真实运行测试**（执行 `learning_lab.code_snippet` 确认退出码 0 且输出非空）

---

## 仓库结构

```text
ai-frontier-pulse/
├── config/
│   ├── sources.json          # 一手官方信源白名单与禁用二手域名
│   ├── preferences.json      # 更新频率与质量策略
│   └── curriculum.json       # 8 模块 32 主题 AI 专业成长路线图
├── pipeline/
│   ├── fetch_sources.py      # 零依赖一手数据抓取脚本
│   ├── verify_issue.py       # Fail-Closed 确定性硬校验脚本
│   ├── rebuild_indexes.py    # 聚合索引重建脚本
│   └── prompt_templates/     # 审校清单与云端定时任务 Prompt
├── data/
│   ├── issues/               # 每日完整期数 JSON (单一数据源)
│   └── *.json                # 自动构建的聚合索引与去重账本
├── .agents/skills/
│   └── daily-pulse/SKILL.md  # Antigravity 原生每日生成 Skill
├── docs/
│   └── ANTIGRAVITY_CLOUD_SETUP.md  # Antigravity Web 云端无人值守配置指南
├── web/                      # Vite + React + TypeScript + Tailwind v4 看板
└── .github/workflows/
    └── deploy-pages.yml      # GitHub Pages 自动部署工作流
```

---

## 自动运行（无需开电脑）

本项目为 **Antigravity Web（Cloud Scheduled Automations）** 原生设计，每天北京时间 `07:30` 自动在云端执行抓取、核验与推送。

详细 1 分钟配置步骤见：[`docs/ANTIGRAVITY_CLOUD_SETUP.md`](docs/ANTIGRAVITY_CLOUD_SETUP.md)。

## 本地开发与验证

```bash
# 1. 抓取当日一手信源
python pipeline/fetch_sources.py

# 2. 校验指定期数并盖章
python pipeline/verify_issue.py data/issues/2026-12-20.json \
  --raw-cache pipeline/.cache/2026-12-20/raw_sources.json \
  --sync-github-stats --stamp

# 3. 重建索引
python pipeline/rebuild_indexes.py

# 4. 启动前端预览
cd web && npm install && npm run dev
```

---

## 开源协议

MIT License. 每日数据仅聚合公开官方信息摘要与原始链接，所有引用内容版权归原官方/作者所有。
