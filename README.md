<div align="center">

# AI Frontier Pulse · 前沿脉搏

**面向人工智能专业学生的零幻觉每日 AI 前沿情报台与动手实验室**

由 **Antigravity + Gemini** 驱动 · 采用 **确定性排期状态机 + Fail-Closed 硬校验管线** · 零服务器成本托管于 GitHub Pages

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-4f46e5?style=for-the-badge&logo=githubpages&logoColor=white)](https://feijianchen.github.io/ai-frontier-pulse/)
[![Deploy Status](https://github.com/Feijianchen/ai-frontier-pulse/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/Feijianchen/ai-frontier-pulse/actions/workflows/deploy-pages.yml)
[![Engine](https://img.shields.io/badge/Engine-Antigravity_%2B_Gemini-7c3aed?style=flat-square&logo=googlegemini&logoColor=white)](https://antigravity.google)
[![Pipeline](https://img.shields.io/badge/Pipeline-Python_3.10%2B_Zero--Dep-0ea5e9?style=flat-square&logo=python&logoColor=white)](#零幻觉硬校验架构fail-closed)
[![Frontend](https://img.shields.io/badge/Frontend-React_19_%C2%B7_TS_%C2%B7_Tailwind_v4-10b981?style=flat-square&logo=react&logoColor=white)](#仓库目录结构)
[![License](https://img.shields.io/badge/License-MIT-slate?style=flat-square)](#开源协议与声明)

<p>
  <a href="https://feijianchen.github.io/ai-frontier-pulse/">🌐 在线体验</a> ·
  <a href="#云端无人值守定时运行">⚡ 云端自动运行</a> ·
  <a href="#零幻觉硬校验架构fail-closed">🛡️ 零幻觉架构</a> ·
  <a href="#8-大核心基石路线图32-讲--无限热点轨">🗺️ 学习路线图</a> ·
  <a href="#本地开发与手动验证">🛠️ 本地开发</a>
</p>

</div>

---

## 为什么做 AI Frontier Pulse？

AI 领域每天信息爆炸，营销号二手搬运、大模型“幻觉编造链接/版本号”、推荐空壳开源仓库、代码示例跑不通——这些噪音不仅浪费时间，还会误导正在打基础的 AI 专业本科生。

**AI Frontier Pulse** 用工程约束守住四条底线：

- **只收一手，宁缺毋滥**：仅从官方博客 RSS、官方 GitHub Release、Hugging Face Daily Papers 与 arXiv API 抓取原始数据；拉黑二手聚合域名，校验失败直接剔除，绝不带病发布。
- **五栏独立，拒绝焦虑**：每个内容板块各自独占一栏，搭配极简全局期数切换栏（`IssueContextBar`），不再把所有信息挤在一页里跳来跳去。
- **重质量更重消化**：精选论文实行 **「1 篇停留 2 天」**；学习实验采用 **「双轨制」**，每天由 Gemini 现场新写 1 篇零依赖 Python 实验并通过真实执行验证。
- **Git 永久存档，云端零运维**：每天产出一个独立 JSON 快照（`data/issues/YYYY-MM-DD.json`）提交到 Git 仓库，由 GitHub Actions 自动构建发布到 GitHub Pages；配合 Antigravity Web 云端定时任务，**无需开机也能每天 07:30 自动更新**。

---

## 五栏沉浸式看板一览

顶部提供 5 个聚焦专栏 + 1 条轻量级全局期数切换栏（`上一期 / 日期下拉 / 下一期 / 归档`），支持**明暗主题切换**与**移动端自适应阅读**：

| 专栏 | 路由 | 核心内容与交互 |
| :--- | :--- | :--- |
| **厂商动态** | `#/` | 在「本期动态」与「全部时间线」间自由切换；支持按厂商（OpenAI / Anthropic / Google / Ollama 等）与变更类型筛选 + 分页加载，底部可展开审校校验详情。 |
| **论文精读** | `#/papers` | 顶部置顶「**当前 2 天精读论文**」，自动标注 **`精读第 1/2 天 · 本期新上`** 或 **`精读第 2/2 天 · 持续精读中`**；附大三友好核心直觉、前置知识与复现性；下方为往期论文库与领域检索。 |
| **GitHub 开源** | `#/repos` | 顶部展示本期精选活跃项目（含实时 Star / Forks / License / 最近提交时间与源码阅读切入点）；下方为往期开源宝库，支持关键词、领域与编程语言筛选。 |
| **学习实验室** | `#/lab` | 顶部直接渲染本期可交互实验卡片（知识点拆解、一键复制 Python 3 标准库零依赖代码、CI 实测 `stdout`、扩展挑战）；下方展示 **8 大核心基石路线图（32 讲）** + **热点专题实验库（无限轨）**。 |
| **归档与收藏** | `#/archive` | 双标签页中心：① **历期归档与全站检索**（按月 `YYYY-MM` 分组 + 覆盖全部 5 类内容 + 每页 20 条分页）；② **个人收藏与笔记**（`localStorage` 存储，支持一键 JSON 导入/导出备份）。 |

---

## 确定性每日排期与双轨制节奏

排期决策**不交给大模型自由发挥**，而是由 `pipeline/fetch_sources.py` 根据日期、星期和历史账本 `data/history.json` **确定性算出 `today_plan`**，置顶写入精简候选文件 `candidates.md`，并由 `pipeline/verify_issue.py` 的 `[cadence]` 门禁强制执行：

| 星期 | 厂商动态 & GitHub | 精读论文（2 天周期） | 学习实验室（双轨制） |
| :--- | :--- | :--- | :--- |
| **周一** | 每日精选一手更新（宁缺毋滥） | 每 2 天换 1 篇，1 篇停留 2 天* | **核心路线 `micro_lab`**（按序解锁 30–80 行微实验） |
| **周二** | 每日精选一手更新 | 同上（停留日自动保持展示） | **核心路线 `micro_lab`** |
| **周三** | 每日精选一手更新 | 同上 | **热点专题 `hot_topic_lab`**（紧扣本周新模型/论文） |
| **周四** | 每日精选一手更新 | 同上 | **核心路线 `micro_lab`** |
| **周五** | 每日精选一手更新 | 同上 | **核心路线 `micro_lab`** |
| **周六** | 每日精选一手更新 | 同上 | **周末迷你项目 `mini_project`**（1–2h 实战蓝图 + 验证脚本） |
| **周日** | 每日精选一手更新 | 同上 | **热点专题 `hot_topic_lab`**（轻量化延伸与巩固） |

> **\* 论文「爆款加推」硬门槛**：在非换新日（第 2/2 天停留日）或单周期超出 1 篇时，只有同时满足 **`hf_upvotes >= 100`（或官方技术报告 `is_official_tech_report: true`）且填写 `blockbuster_reason`**，`verify_issue.py` 才会放行，否则直接 Fail 拒绝发布。
>
> **♾️ 长期可持续运行**：32 讲核心基石课程（24 个 `micro_lab` + 8 个 `mini_project`）按周节奏平滑推进约 6–8 周；**全部解锁完毕后**，系统自动无缝回退至无限扩展的 **`hot_topic_lab`** 轨道，一年 365 天每天都有新实验，永不撞墙、永不重复。

---

## 零幻觉硬校验架构（Fail-Closed）

```mermaid
flowchart LR
    A["23 个一手官方信源<br/>(官方 RSS / GitHub API / arXiv / HF)"] --> B["fetch_sources.py<br/>raw_sources.json + candidates.md (-85%)<br/>+ 确定性 today_plan"]
    B --> C["Gemini 策展编辑<br/>(.agents/skills/daily-pulse)"]
    C --> D["独立审校清单<br/>(fact_check_checklist.md)"]
    D --> E["verify_issue.py<br/>7 项 Fail-Closed 硬校验"]
    E --> F{"全部通过?"}
    F -- "否 (剔除 / 中止)" --> C
    F -- "是 (盖章)" --> G["rebuild_indexes.py<br/>生成 6 个聚合索引"]
    G --> H["git push main<br/>GitHub Actions 自动部署 Pages"]
```

> **省额度工程优化**：`fetch_sources.py` 会同步生成剔除了已发布条目与冗余字段的精简候选摘要 `candidates.md`（体积从 ~160 KB 压到 ~23 KB，**-85%**），大幅降低每日定时任务的输入 Token 消耗；同时 `verify_issue.py` 仍严格对照完整的 `raw_sources.json` 做事实核验。

`pipeline/verify_issue.py` 强制执行 **7 项 Fail-Closed 硬检查**，任一失败即返回非零退出码阻止发布：

| # | 门禁检查 | 校验内容 |
| :-: | :--- | :--- |
| 1 | **JSON Schema** | 必填字段、日期格式、期号合法性、审校确认标记与非空审校日志。 |
| 2 | **排期状态机 `[cadence]`** | 强制校验「1 篇论文停留 2 天」、爆款加推硬阈值与当日学习实验轨道类型。 |
| 3 | **一手信源白名单** | `vendor_news[].source_url` 禁用 Medium / 知乎 / CSDN / 36kr / 机器之心 / 量子位等二手域名。 |
| 4 | **Live URL 可达性** | 逐条发起真实 HTTP 请求验证返回 200–399（官方反爬 403 仅当 URL 原样出现在 `raw_sources.json` 时放行）。 |
| 5 | **GitHub Live API 核验** | 验证仓库真实存在且未归档，支持 `--sync-github-stats` 实时同步 Star / Forks / Language / License / `pushed_at`。 |
| 6 | **arXiv API 核验** | 在线校验 `arxiv_id` 存在且论文标题相似度匹配，杜绝错号与伪造论文。 |
| 7 | **去重 + 代码真实执行** | 对照 `data/history.json` 拦截重复内容；**在临时文件真实运行 `learning_lab.code_snippet`**（15s 超时），断言退出码 0 且 `stdout` 非空并盖章保存实测输出。 |

---

## 8 大核心基石路线图（32 讲 + 无限热点轨）

<details>
<summary><b>点击展开完整 8 模块 32 主题大纲</b>（仅作大纲目录，每日定时运行由 Gemini 现场撰写并实测代码解锁）</summary>

| 模块 | 主题范围 | 涵盖实验（3 个 `micro_lab` + 1 个 `mini_project`） |
| :-: | :--- | :--- |
| **M1** | **Transformer & Attention 底层原理** | Scaled Dot-Product Attention · MHA 与 GQA 对比 · RoPE 旋转位置编码 · KV-Cache 显存计算器 |
| **M2** | **分词、采样与生成解码** | 手写 BPE Tokenizer · Temperature/Top-k/Top-p 采样 · Speculative Decoding 模拟 · JSON Schema 约束解码 |
| **M3** | **高效微调与后训练对齐** | LoRA 低秩适配 · DPO 偏好优化损失 · GRPO / RLVR 组内归一化 · SFT 数据清洗去重流水线 |
| **M4** | **RAG 与知识检索系统** | BM25 + Dense 混合检索与 RRF · Chunking 策略对比 · Recall@K / MRR / NDCG 评测 · 零依赖迷你 RAG 引擎 |
| **M5** | **AI Agent 架构与工程** | 最小 ReAct 循环 · Function Calling / MCP 协议剖析 · 上下文预算与滑动压缩 · 多步任务规划器 |
| **M6** | **多模态与生成模型基础** | CLIP 图文对比学习 InfoNCE · ViT Patch Embedding · Diffusion 正向加噪调度 · VLM 视觉-语言对齐 |
| **M7** | **推理系统与计算效率** | INT8 / INT4 量化误差实测 · FlashAttention 分块 Online Softmax · Continuous Batching 调度模拟 · 评测防污染检查器 |
| **M8** | **科研基本功与工程实战** | 三遍法精读顶会论文 · 可复现实验与 Bootstrap 显著性 · 最小模型评测框架 · 开源与简历项目打磨 |

- **无限热点轨（`hot_topic_lab`）**：每周三、周日以及上述 32 讲全部解锁后，自动结合当天最新厂商动态/论文现场编写独立实验（ID 格式 `hot-YYYY-MM-DD-<slug>`），同样必须通过 Python 实测验证。

</details>

---

## 仓库目录结构

```text
ai-frontier-pulse/
├── config/
│   ├── sources.json                 # 一手官方信源白名单与禁用二手域名
│   ├── preferences.json             # 2 天论文周期、周实验轨道与质量门禁阈值
│   └── curriculum.json              # 8 模块 32 主题 AI 专业成长路线图大纲
├── pipeline/                        # 零第三方依赖 Python 3.10+ 流水线
│   ├── fetch_sources.py             # 并发抓取 + today_plan 状态机 + candidates.md 摘要
│   ├── verify_issue.py              # 7 项 Fail-Closed 确定性硬校验脚本
│   ├── rebuild_indexes.py           # 构建 6 个聚合索引与去重账本
│   └── prompt_templates/
│       ├── fact_check_checklist.md  # 独立审校员核验清单
│       └── daily_automation_prompt.md # 云端定时任务 Prompt（可直接复制）
├── data/
│   ├── issues/                      # 每日独立存档 JSON（单一数据源）
│   └── *.json                       # index / vendors / papers / repos / learning / history
├── .agents/skills/
│   └── daily-pulse/SKILL.md         # Antigravity 原生每日生成 Skill
├── docs/
│   └── ANTIGRAVITY_CLOUD_SETUP.md   # Antigravity Web 云端无人值守 1 分钟配置指南
├── web/                             # Vite + React 19 + TypeScript + Tailwind v4
│   ├── scripts/sync-data.mjs        # 构建前自动同步 data/ -> public/data/
│   └── src/
│       ├── components/              # Navbar · IssueContextBar · Cards · LearningLabCard
│       └── pages/                   # VendorsColumn · PapersColumn · ReposColumn · LearningLab · ArchiveSaved
└── .github/workflows/
    └── deploy-pages.yml             # GitHub Pages 自动构建与部署工作流
```

---

## 云端无人值守定时运行

本项目为 **Antigravity Web（Cloud Scheduled Automations）+ GitHub Actions** 双保险架构设计——**无需开电脑、无需额外 API Key**：

1. **`06:45` 北京时间**：[`fetch-sources.yml`](.github/workflows/fetch-sources.yml) 在公网环境抓齐 23/23 一手信源，写入独立的 `sources-cache` 分支。
2. **`07:00` 北京时间**：Antigravity 云端 `Gemini Pro` 自动合并当天快照、完成解读/审校/代码实验并推送到 `main`。
3. **推送即复检**：[`deploy-pages.yml`](.github/workflows/deploy-pages.yml) 在构建网页前执行 `verify_issue.py --strict-live` 全网实时复检，全部通过才上线 GitHub Pages。

- 详细配置指南：[`docs/ANTIGRAVITY_CLOUD_SETUP.md`](docs/ANTIGRAVITY_CLOUD_SETUP.md)
- 云端定时任务 Prompt 模板：[`pipeline/prompt_templates/daily_automation_prompt.md`](pipeline/prompt_templates/daily_automation_prompt.md)

---

## 本地开发与手动验证

所有 Python 流水线脚本仅使用标准库，**无需 `pip install` 任何第三方包**：

```bash
# 1. 抓取当日一手信源（生成 raw_sources.json + 精简 candidates.md + today_plan）
python pipeline/fetch_sources.py

# 2. 对指定期数执行 7 项 Fail-Closed 硬校验并同步实时 GitHub 数据与代码实测输出
python pipeline/verify_issue.py data/issues/2026-12-20.json \
  --raw-cache pipeline/.cache/2026-12-20/raw_sources.json \
  --sync-github-stats --stamp

# 3. 重建全部 6 个聚合索引与去重账本
python pipeline/rebuild_indexes.py

# 4. 启动前端本地预览
cd web && npm install && npm run dev
```

*(Windows PowerShell 如遇中文编码问题，可先执行 `$env:PYTHONIOENCODING="utf-8"`。)*

---

## 开源协议与声明

本项目基于 [MIT License](https://opensource.org/licenses/MIT) 开源。每日情报仅聚合公开官方信息摘要、结构化解读与原始出处链接，所有引用内容、论文与开源仓库版权归原作者及对应机构所有。
