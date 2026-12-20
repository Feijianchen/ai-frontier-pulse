#!/usr/bin/env python3
"""Rebuilds all aggregated JSON indexes from data/issues/*.json.

Generates:
  - data/index.json
  - data/vendors.json
  - data/papers.json
  - data/repos.json
  - data/learning.json
  - data/history.json
"""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT_DIR / "config"
DATA_DIR = ROOT_DIR / "data"
ISSUES_DIR = DATA_DIR / "issues"


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    prefs = json.loads((CONFIG_DIR / "preferences.json").read_text(encoding="utf-8"))
    curriculum = json.loads((CONFIG_DIR / "curriculum.json").read_text(encoding="utf-8"))

    issue_files = sorted(ISSUES_DIR.glob("*.json"), reverse=True) if ISSUES_DIR.exists() else []
    issues: list[dict[str, Any]] = []
    for f in issue_files:
        issues.append(json.loads(f.read_text(encoding="utf-8")))

    # Sort descending by date, then issue_number
    issues.sort(key=lambda x: (str(x.get("date", "")), int(x.get("issue_number", 0))), reverse=True)

    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    issue_summaries: list[dict[str, Any]] = []
    vendors_flat: list[dict[str, Any]] = []
    papers_flat: list[dict[str, Any]] = []
    repos_flat: list[dict[str, Any]] = []
    published_labs: dict[str, dict[str, Any]] = {}
    hot_labs: list[dict[str, Any]] = []

    curriculum_ids_set: set[str] = set()
    for mod in curriculum.get("modules", []):
        for t in mod.get("topics", []):
            curriculum_ids_set.add(t["id"])

    history_urls: dict[str, str] = {}
    history_arxiv: dict[str, str] = {}
    history_repos: dict[str, str] = {}
    history_curr: dict[str, str] = {}

    for iss in issues:
        date = str(iss.get("date", ""))
        num = int(iss.get("issue_number", 0))
        vnews = iss.get("vendor_news", [])
        papers = iss.get("papers", [])
        repos = iss.get("github_projects", [])
        lab = iss.get("learning_lab", {})
        ver = iss.get("verification", {})

        issue_summaries.append({
            "issue_number": num,
            "date": date,
            "title": iss.get("title", ""),
            "summary": iss.get("summary", ""),
            "edition_type": iss.get("edition_type", "daily"),
            "reading_time_min": iss.get("reading_time_min", 15),
            "counts": {
                "vendor_news": len(vnews),
                "papers": len(papers),
                "github_projects": len(repos),
                "learning_lab": 1 if lab else 0,
            },
            "verified": bool(ver.get("fact_check_passed", False)),
            "code_verified": bool(ver.get("code_verified", False)),
        })

        for item in vnews:
            vendors_flat.append({
                **item,
                "issue_date": date,
                "issue_number": num,
            })
            if item.get("source_url"):
                history_urls.setdefault(item["source_url"], date)

        for p in papers:
            papers_flat.append({
                **p,
                "issue_date": date,
                "issue_number": num,
            })
            if p.get("arxiv_id"):
                history_arxiv.setdefault(str(p["arxiv_id"]), date)

        for r in repos:
            repos_flat.append({
                **r,
                "issue_date": date,
                "issue_number": num,
            })
            if r.get("full_name"):
                history_repos.setdefault(str(r["full_name"]).lower(), date)

        if lab and lab.get("curriculum_id"):
            cid = str(lab["curriculum_id"])
            history_curr.setdefault(cid, date)
            lab_entry = {
                "issue_date": date,
                "issue_number": num,
                "title": lab.get("title", ""),
                "type": lab.get("type", "micro_lab"),
                "difficulty": lab.get("difficulty", "入门"),
                "code_verified": bool(lab.get("code_verified", False)),
                "summary": lab.get("summary", ""),
            }
            if cid in curriculum_ids_set:
                published_labs[cid] = lab_entry
            else:
                hot_labs.append({
                    "id": lab.get("id", cid),
                    "curriculum_id": cid,
                    "module_name": lab.get("module_name", "热点专题实验"),
                    "concepts": lab.get("concepts", []),
                    **lab_entry,
                })

    # Build enriched curriculum map
    modules_out: list[dict[str, Any]] = []
    total_topics = 0
    published_topics = 0
    for mod in curriculum.get("modules", []):
        topics_out = []
        for t in mod.get("topics", []):
            total_topics += 1
            tid = t["id"]
            pub = published_labs.get(tid)
            if pub:
                published_topics += 1
            topics_out.append({
                **t,
                "published": pub is not None,
                "published_info": pub,
            })
        modules_out.append({
            **mod,
            "topics": topics_out,
        })

    # Write indexes
    write_json(DATA_DIR / "index.json", {
        "site_name": prefs.get("site_name", "AI Frontier Pulse"),
        "site_subtitle": prefs.get("site_subtitle", ""),
        "repo_url": "https://github.com/Feijianchen/ai-frontier-pulse",
        "timezone": prefs.get("timezone", "Asia/Shanghai"),
        "schedule_display": "每日 07:30 (北京时间)",
        "updated_at": now_iso,
        "latest_date": issues[0]["date"] if issues else None,
        "totals": {
            "issues": len(issues),
            "vendor_news": len(vendors_flat),
            "papers": len(papers_flat),
            "github_projects": len(repos_flat),
            "labs_published": published_topics,
            "hot_labs_published": len(hot_labs),
            "curriculum_topics": total_topics,
        },
        "issues": issue_summaries,
    })

    write_json(DATA_DIR / "vendors.json", {
        "updated_at": now_iso,
        "count": len(vendors_flat),
        "vendors": sorted({v.get("vendor", "") for v in vendors_flat if v.get("vendor")}),
        "change_types": sorted({v.get("change_type", "") for v in vendors_flat if v.get("change_type")}),
        "items": vendors_flat,
    })

    write_json(DATA_DIR / "papers.json", {
        "updated_at": now_iso,
        "count": len(papers_flat),
        "domains": sorted({p.get("domain", "") for p in papers_flat if p.get("domain")}),
        "items": papers_flat,
    })

    write_json(DATA_DIR / "repos.json", {
        "updated_at": now_iso,
        "count": len(repos_flat),
        "domains": sorted({r.get("domain", "") for r in repos_flat if r.get("domain")}),
        "items": repos_flat,
    })

    write_json(DATA_DIR / "learning.json", {
        "updated_at": now_iso,
        "published_count": published_topics,
        "total_topics": total_topics,
        "hot_labs_count": len(hot_labs),
        "modules": modules_out,
        "hot_labs": hot_labs,
    })

    write_json(DATA_DIR / "history.json", {
        "updated_at": now_iso,
        "source_urls": history_urls,
        "arxiv_ids": history_arxiv,
        "github_repos": history_repos,
        "curriculum_ids": history_curr,
    })

    print(
        f"[rebuild_indexes] Rebuilt 6 index files from {len(issues)} issue(s): "
        f"vendors={len(vendors_flat)} papers={len(papers_flat)} repos={len(repos_flat)} "
        f"labs={published_topics}/{total_topics} hot_labs={len(hot_labs)}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
