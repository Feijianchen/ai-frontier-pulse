# Antigravity Cloud Scheduled Automation Prompt

Copy and paste the prompt below when creating your **daily `07:30 Asia/Shanghai` Cloud Scheduled Automation** (`CRON_TZ=Asia/Shanghai 30 7 * * *`) in **Antigravity Web** connected to `Feijianchen/ai-frontier-pulse`.

---

```text
Follow `.agents/skills/daily-pulse/SKILL.md` strictly to generate, fact-check, verify, index, and publish today's AI Frontier Pulse issue (Asia/Shanghai date).

Key requirements:
1. Run `python3 pipeline/fetch_sources.py` (or `python pipeline/fetch_sources.py`) first to collect real primary official sources into `pipeline/.cache/<DATE>/raw_sources.json` and the compact digest `pipeline/.cache/<DATE>/candidates.md`.
2. If `data/issues/<DATE>.json` already exists and passes verification, skip creating a duplicate and report that today's issue is already published.
3. Read `pipeline/.cache/<DATE>/candidates.md` first (to save quota; only consult `raw_sources.json` selectively for verbatim excerpts), and **strictly obey the `Today's Deterministic Plan (MUST FOLLOW)` section at the top** for today's 2-day paper cycle (strictly 1 spotlight paper staying 2 days) and learning lab slot (`curriculum_micro_lab`, `curriculum_mini_project`, or `hot_topic_lab`). Also consult `data/index.json` for the next `issue_number`.
4. Perform an independent fact-check pass following `pipeline/prompt_templates/fact_check_checklist.md`. Only cite primary official sources; drop any claim you cannot verify verbatim.
5. Run `python3 pipeline/verify_issue.py data/issues/<DATE>.json --raw-cache pipeline/.cache/<DATE>/raw_sources.json --sync-github-stats --stamp`. Do NOT proceed or push if verification fails — fix/drop offending items and re-run (max 2 retries).
6. Run `python3 pipeline/rebuild_indexes.py`.
7. Commit ONLY changes under `data/`. Try `git push origin main`; if direct push to `main` returns HTTP 403 in the scheduled sandbox, push to branch `pulse/issue-<NUMBER>-<DATE>` and open a PR to `main` with `gh pr create` — `.github/workflows/auto-merge-pulse.yml` will automatically strict-verify, squash-merge, delete the branch, and deploy GitHub Pages. Report the published issue number, counts per section, verification summary, and live GitHub Pages URL (`https://Feijianchen.github.io/ai-frontier-pulse/`).
```
