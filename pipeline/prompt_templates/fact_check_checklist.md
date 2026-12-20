# Independent Fact-Check Checklist (Fail-Closed)

Before setting `verification.fact_check_passed = true`, audit every single item in `data/issues/<DATE>.json` as an independent skeptical reviewer. Assume the draft contains errors until proven otherwise against `pipeline/.cache/<DATE>/raw_sources.json`.

## 1. Vendor News (`vendor_news`)
- [ ] **Primary Source Check**: Is `source_url` from the vendor's own domain, official RSS feed, or official GitHub repository release? (Reject any blog, news aggregator, Medium, Zhihu, CSDN, 36kr, Jiqizhixin, QbitAI, or Simon Willison link.)
- [ ] **Date Accuracy**: Does `date` match the published date in `raw_sources.json`? (Never pass off an old release as today's news.)
- [ ] **Exact Names & Numbers**: Are model names, version tags (e.g., `v2.14.0`), API parameter names, limits, and pricing figures copied verbatim from the fetched text?
- [ ] **No Overclaiming**: Remove phrases like "史上最强", "全面碾压", "彻底取代" or unstated benchmark claims.

## 2. Papers (`papers`)
- [ ] **Exact Title & arXiv ID**: Do `title` and `arxiv_id` match `hf_daily_papers` or `arxiv_recent` verbatim?
- [ ] **Grounded Summary**: Does `core_intuition` accurately reflect the fetched abstract/summary without inventing experiments, ablations, or metrics not mentioned?
- [ ] **Code Link**: If `code_url` is provided, does it come directly from the paper metadata or fetched source? Otherwise omit (`null`).
- [ ] **Cadence Check**: Is today Mon/Wed/Fri (or is this genuinely a major breakthrough worth a special exception)?

## 3. GitHub Projects (`github_projects`)
- [ ] **Real Repo**: Is `full_name` copied verbatim from `raw_sources.json`?
- [ ] **Honest Description**: Does `summary` match the repo's real description/purpose without inventing features?
- [ ] **Undergrad Value**: Are `study_points` concrete and accurate?

## 4. Learning Lab (`learning_lab`)
- [ ] **No Repetition**: Is `curriculum_id` absent from `data/history.json`?
- [ ] **Self-Contained Code**: Does `code_snippet` use ONLY Python standard library (zero `pip install` needed)?
- [ ] **Math Accuracy**: Are formulas, signs, scaling factors (e.g., `1 / sqrt(d_k)`), and numerical explanations mathematically sound?

## 5. Final Verdict
- If ANY item fails an audit question and cannot be verified verbatim: **REMOVE that item** and re-check.
- Only when ALL remaining items are 100% grounded, write a concise summary of what was verified (and any items dropped) into `verification.fact_check_notes`, and set `verification.fact_check_passed = true`.
