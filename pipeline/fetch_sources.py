#!/usr/bin/env python3
"""Deterministic, zero-dependency primary source fetcher for AI Frontier Pulse.

Fetches RSS/Atom vendor feeds, official GitHub releases/org repos, trending AI
GitHub projects, Hugging Face Daily Papers, and recent arXiv papers into a
single grounded JSON snapshot for Gemini curation and fact-checking.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import datetime as dt
import html
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT_DIR / "config"
DATA_DIR = ROOT_DIR / "data"

USER_AGENT = "ai-frontier-pulse/1.0 (+https://github.com/Feijianchen/ai-frontier-pulse)"
TIMEOUT_SEC = 18

TAG_RE = re.compile(r"<[^>]+>")
WS_RE = re.compile(r"\s+")


def clean_text(raw: str | None, max_len: int = 600) -> str:
    if not raw:
        return ""
    text = html.unescape(raw)
    text = TAG_RE.sub(" ", text)
    text = WS_RE.sub(" ", text).strip()
    if len(text) > max_len:
        return text[: max_len - 1].rstrip() + "…"
    return text


def get_github_token() -> str | None:
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token and token.strip():
        return token.strip()
    try:
        res = subprocess.run(
            ["gh", "auth", "token"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        if res.returncode == 0 and res.stdout.strip():
            return res.stdout.strip()
    except (FileNotFoundError, subprocess.TimeoutExpired, OSError):
        pass
    return None


def http_get_bytes(url: str, headers: dict[str, str] | None = None, timeout: int = TIMEOUT_SEC) -> tuple[int, bytes, dict[str, str]]:
    req_headers = {"User-Agent": USER_AGENT, "Accept": "*/*"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, headers=req_headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        status = getattr(resp, "status", 200)
        data = resp.read()
        resp_headers = {k.lower(): v for k, v in resp.headers.items()}
        return status, data, resp_headers


def local_name(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def parse_feed(xml_bytes: bytes, max_items: int = 12) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    root = ET.fromstring(xml_bytes)
    root_tag = local_name(root.tag).lower()

    if root_tag == "rss" or root.find(".//item") is not None:
        for elem in root.findall(".//item")[:max_items]:
            title = ""
            link = ""
            pub_date = ""
            summary = ""
            for child in elem:
                cname = local_name(child.tag).lower()
                if cname == "title" and not title:
                    title = clean_text(child.text, 240)
                elif cname == "link" and not link:
                    link = (child.text or "").strip()
                elif cname in ("pubdate", "date", "published", "updated") and not pub_date:
                    pub_date = (child.text or "").strip()
                elif cname in ("description", "summary", "encoded") and not summary:
                    summary = clean_text(child.text, 500)
            if title and link:
                items.append({
                    "title": title,
                    "url": link,
                    "published_at": pub_date,
                    "summary": summary,
                })
    else:
        for elem in root.iter():
            if local_name(elem.tag).lower() != "entry":
                continue
            title = ""
            link = ""
            pub_date = ""
            summary = ""
            for child in elem:
                cname = local_name(child.tag).lower()
                if cname == "title" and not title:
                    title = clean_text("".join(child.itertext()), 240)
                elif cname == "link":
                    href = child.attrib.get("href", "").strip()
                    rel = child.attrib.get("rel", "alternate")
                    if href and (not link or rel == "alternate"):
                        link = href
                elif cname in ("published", "updated") and not pub_date:
                    pub_date = (child.text or "").strip()
                elif cname in ("summary", "content") and not summary:
                    summary = clean_text("".join(child.itertext()), 500)
            if title and link:
                items.append({
                    "title": title,
                    "url": link,
                    "published_at": pub_date,
                    "summary": summary,
                })
            if len(items) >= max_items:
                break
    return items


def load_history() -> dict[str, set[str]]:
    history_path = DATA_DIR / "history.json"
    result: dict[str, set[str]] = {
        "source_urls": set(),
        "arxiv_ids": set(),
        "github_repos": set(),
        "curriculum_ids": set(),
    }
    if not history_path.exists():
        return result
    try:
        raw = json.loads(history_path.read_text(encoding="utf-8"))
        for key in result:
            entries = raw.get(key, {})
            if isinstance(entries, dict):
                result[key] = set(k.lower() if key == "github_repos" else k for k in entries.keys())
            elif isinstance(entries, list):
                result[key] = set(x.lower() if key == "github_repos" else x for x in entries if isinstance(x, str))
    except Exception:
        pass
    return result


def shanghai_today() -> str:
    tz = dt.timezone(dt.timedelta(hours=8))
    return dt.datetime.now(tz).strftime("%Y-%m-%d")


def fetch_vendor_feed(feed_cfg: dict[str, Any], seen_urls: set[str]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    url = feed_cfg["url"]
    fid = feed_cfg["id"]
    try:
        status, data, _ = http_get_bytes(url, headers={"Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml"})
        parsed = parse_feed(data, max_items=10)
        enriched = []
        for entry in parsed:
            enriched.append({
                "source_id": fid,
                "vendor": feed_cfg["vendor"],
                "primary": bool(feed_cfg.get("primary", True)),
                "title": entry["title"],
                "url": entry["url"],
                "published_at": entry["published_at"],
                "summary": entry["summary"],
                "already_published": entry["url"] in seen_urls,
            })
        return {"id": fid, "kind": "feed", "status": status, "count": len(enriched), "error": None}, enriched
    except Exception as exc:
        return {"id": fid, "kind": "feed", "status": None, "count": 0, "error": str(exc)}, []


def gh_headers(token: str | None) -> dict[str, str]:
    headers = {"Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def fetch_github_release(rel_cfg: dict[str, Any], token: str | None, seen_urls: set[str]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    repo = rel_cfg["repo"]
    url = f"https://api.github.com/repos/{repo}/releases?per_page=3"
    try:
        status, data, _ = http_get_bytes(url, headers=gh_headers(token))
        releases = json.loads(data.decode("utf-8"))
        out = []
        for r in releases:
            if r.get("draft"):
                continue
            html_url = r.get("html_url", "")
            out.append({
                "vendor": rel_cfg["vendor"],
                "repo": repo,
                "category": rel_cfg.get("category", "sdk"),
                "tag_name": r.get("tag_name", ""),
                "name": r.get("name") or r.get("tag_name", ""),
                "url": html_url,
                "published_at": r.get("published_at") or r.get("created_at", ""),
                "prerelease": bool(r.get("prerelease", False)),
                "body_excerpt": clean_text(r.get("body", ""), 700),
                "already_published": html_url in seen_urls,
            })
        return {"id": f"gh-rel:{repo}", "kind": "github_release", "status": status, "count": len(out), "error": None}, out
    except Exception as exc:
        return {"id": f"gh-rel:{repo}", "kind": "github_release", "status": None, "count": 0, "error": str(exc)}, []


def fetch_github_org(org_cfg: dict[str, Any], token: str | None, seen_repos: set[str]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    org = org_cfg["org"]
    url = f"https://api.github.com/orgs/{org}/repos?sort=pushed&direction=desc&per_page=6"
    try:
        status, data, _ = http_get_bytes(url, headers=gh_headers(token))
        repos = json.loads(data.decode("utf-8"))
        out = []
        for r in repos:
            full_name = r.get("full_name", "")
            if r.get("archived"):
                continue
            out.append({
                "vendor": org_cfg["vendor"],
                "full_name": full_name,
                "url": r.get("html_url", ""),
                "description": clean_text(r.get("description", ""), 300),
                "stars": r.get("stargazers_count", 0),
                "forks": r.get("forks_count", 0),
                "language": r.get("language") or "Unknown",
                "license": (r.get("license") or {}).get("spdx_id") or "None",
                "pushed_at": r.get("pushed_at", ""),
                "topics": r.get("topics", [])[:8],
                "already_published": full_name.lower() in seen_repos,
            })
        return {"id": f"gh-org:{org}", "kind": "github_org", "status": status, "count": len(out), "error": None}, out
    except Exception as exc:
        return {"id": f"gh-org:{org}", "kind": "github_org", "status": None, "count": 0, "error": str(exc)}, []


def fetch_github_trending(query_base: str, cutoff_date: str, token: str | None, seen_repos: set[str]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    full_q = f"{query_base} pushed:>={cutoff_date}"
    params = urllib.parse.urlencode({
        "q": full_q,
        "sort": "stars",
        "order": "desc",
        "per_page": "8",
    })
    url = f"https://api.github.com/search/repositories?{params}"
    try:
        status, data, _ = http_get_bytes(url, headers=gh_headers(token))
        payload = json.loads(data.decode("utf-8"))
        out = []
        for r in payload.get("items", []):
            full_name = r.get("full_name", "")
            desc = clean_text(r.get("description", ""), 320)
            if r.get("archived") or not desc:
                continue
            out.append({
                "query": query_base,
                "full_name": full_name,
                "url": r.get("html_url", ""),
                "description": desc,
                "stars": r.get("stargazers_count", 0),
                "forks": r.get("forks_count", 0),
                "language": r.get("language") or "Unknown",
                "license": (r.get("license") or {}).get("spdx_id") or "None",
                "created_at": r.get("created_at", ""),
                "pushed_at": r.get("pushed_at", ""),
                "topics": r.get("topics", [])[:8],
                "already_published": full_name.lower() in seen_repos,
            })
        return {"id": f"gh-search:{query_base}", "kind": "github_search", "status": status, "count": len(out), "error": None}, out
    except Exception as exc:
        return {"id": f"gh-search:{query_base}", "kind": "github_search", "status": None, "count": 0, "error": str(exc)}, []


def fetch_hf_daily_papers(cfg: dict[str, Any], seen_arxiv: set[str]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    url = cfg["url"]
    limit = int(cfg.get("limit", 25))
    try:
        status, data, _ = http_get_bytes(url, headers={"Accept": "application/json"})
        rows = json.loads(data.decode("utf-8"))
        out = []
        for row in rows[:limit]:
            paper = row.get("paper") or {}
            pid = str(paper.get("id", "")).strip()
            title = clean_text(paper.get("title") or row.get("title", ""), 260)
            summary = clean_text(paper.get("summary") or row.get("summary", ""), 900)
            if not pid or not title:
                continue
            authors = [a.get("name", "") for a in (paper.get("authors") or [])[:6] if isinstance(a, dict) and a.get("name")]
            out.append({
                "arxiv_id": pid,
                "title": title,
                "authors": authors,
                "upvotes": paper.get("upvotes", 0),
                "num_comments": row.get("numComments", 0),
                "published_at": paper.get("publishedAt") or row.get("publishedAt", ""),
                "paper_url": f"https://arxiv.org/abs/{pid}",
                "hf_url": f"https://huggingface.co/papers/{pid}",
                "github_repo": paper.get("githubRepo") or None,
                "github_stars": paper.get("githubStars") or None,
                "ai_summary": clean_text(paper.get("ai_summary", ""), 400),
                "summary": summary,
                "already_published": pid in seen_arxiv,
            })
        out.sort(key=lambda x: int(x.get("upvotes") or 0), reverse=True)
        return {"id": "hf-daily-papers", "kind": "papers", "status": status, "count": len(out), "error": None}, out
    except Exception as exc:
        return {"id": "hf-daily-papers", "kind": "papers", "status": None, "count": 0, "error": str(exc)}, []


def fetch_arxiv_recent(cfg: dict[str, Any], seen_arxiv: set[str]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    url = cfg["url"]
    try:
        status, data, _ = http_get_bytes(url, timeout=25)
        root = ET.fromstring(data)
        out = []
        for elem in root.iter():
            if local_name(elem.tag).lower() != "entry":
                continue
            entry_id = ""
            title = ""
            summary = ""
            published = ""
            authors: list[str] = []
            categories: list[str] = []
            for child in elem:
                cname = local_name(child.tag).lower()
                if cname == "id":
                    entry_id = (child.text or "").strip()
                elif cname == "title":
                    title = clean_text(child.text, 260)
                elif cname == "summary":
                    summary = clean_text(child.text, 800)
                elif cname == "published":
                    published = (child.text or "").strip()
                elif cname == "author":
                    for sub in child:
                        if local_name(sub.tag).lower() == "name" and sub.text:
                            authors.append(sub.text.strip())
                elif cname == "category":
                    term = child.attrib.get("term", "")
                    if term:
                        categories.append(term)
            arxiv_id = ""
            m = re.search(r"abs/([0-9]{4}\.[0-9]{4,5})", entry_id)
            if m:
                arxiv_id = m.group(1)
            if arxiv_id and title:
                out.append({
                    "arxiv_id": arxiv_id,
                    "title": title,
                    "authors": authors[:6],
                    "categories": categories[:5],
                    "published_at": published,
                    "paper_url": f"https://arxiv.org/abs/{arxiv_id}",
                    "summary": summary,
                    "already_published": arxiv_id in seen_arxiv,
                })
        return {"id": "arxiv-recent", "kind": "papers", "status": status, "count": len(out), "error": None}, out
    except Exception as exc:
        return {"id": "arxiv-recent", "kind": "papers", "status": None, "count": 0, "error": str(exc)}, []


def short_text(text: str | None, max_len: int = 180) -> str:
    cleaned = WS_RE.sub(" ", (text or "").strip())
    if len(cleaned) > max_len:
        return cleaned[: max_len - 1].rstrip() + "…"
    return cleaned


def find_latest_paper_before(target_date_str: str) -> dict[str, Any] | None:
    """Find the most recently published paper strictly before target_date_str."""
    papers_path = DATA_DIR / "papers.json"
    if not papers_path.exists():
        return None
    try:
        raw = json.loads(papers_path.read_text(encoding="utf-8"))
        items = raw.get("items", [])
        candidates = [
            p for p in items
            if str(p.get("issue_date", "")) and str(p.get("issue_date", "")) < target_date_str
        ]
        if not candidates:
            return None
        candidates.sort(key=lambda p: str(p.get("issue_date", "")), reverse=True)
        top = candidates[0]
        return {
            "issue_date": str(top.get("issue_date", "")),
            "arxiv_id": top.get("arxiv_id"),
            "title": str(top.get("title", "")),
        }
    except Exception:
        return None


def compute_today_plan(
    target_dt: dt.date,
    prefs: dict[str, Any],
    curriculum: dict[str, Any],
    history_curr_ids: set[str],
    latest_paper: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Deterministically compute today's 2-day paper cycle & learning lab slot."""
    cadence = prefs.get("cadence", {})
    weekday = target_dt.strftime("%a")
    interval_days = int(cadence.get("paper_interval_days", 2))
    papers_per_release = int(cadence.get("papers_per_release", 1))
    blockbuster_min_upvotes = int(cadence.get("blockbuster_min_upvotes", 100))

    days_since_last: int | None = None
    if latest_paper and latest_paper.get("issue_date"):
        try:
            last_dt = dt.date.fromisoformat(str(latest_paper["issue_date"]))
            days_since_last = (target_dt - last_dt).days
        except ValueError:
            days_since_last = None

    is_paper_day = days_since_last is None or days_since_last >= interval_days

    if is_paper_day:
        paper_policy: dict[str, Any] = {
            "is_paper_day": True,
            "required_min": 1,
            "max": papers_per_release,
            "interval_days": interval_days,
            "stay_day": 1,
            "stay_total": interval_days,
            "active_paper": None,
            "note": (
                f"New {interval_days}-day paper cycle (Day 1/{interval_days}): "
                f"select strictly {papers_per_release} standout paper."
            ),
        }
    else:
        stay_day = (days_since_last or 0) + 1
        active_title = (latest_paper or {}).get("title", "")
        active_date = (latest_paper or {}).get("issue_date", "")
        paper_policy = {
            "is_paper_day": False,
            "default": 0,
            "interval_days": interval_days,
            "stay_day": stay_day,
            "stay_total": interval_days,
            "active_paper": latest_paper,
            "allow_blockbuster": bool(cadence.get("allow_blockbuster_papers", True)),
            "blockbuster_min_upvotes": blockbuster_min_upvotes,
            "note": (
                f"Paper stay day (Day {stay_day}/{interval_days}): UI continues featuring "
                f"'{active_title}' ({active_date}). Set papers=[] unless a true blockbuster "
                f"(hf_upvotes >= {blockbuster_min_upvotes} or is_official_tech_report=true + blockbuster_reason)."
            ),
        }

    all_topics: list[dict[str, Any]] = []
    for mod in curriculum.get("modules", []):
        for t in mod.get("topics", []):
            all_topics.append(t)

    remaining_micro = [t for t in all_topics if t.get("type") == "micro_lab" and t["id"] not in history_curr_ids]
    remaining_mini = [t for t in all_topics if t.get("type") == "mini_project" and t["id"] not in history_curr_ids]
    completed_total = sum(1 for t in all_topics if t["id"] in history_curr_ids)

    learning_schedule = cadence.get("learning_schedule", {})
    scheduled_slot = learning_schedule.get(weekday, "curriculum_micro_lab")
    date_str = target_dt.isoformat()

    learning_plan: dict[str, Any]
    if scheduled_slot == "curriculum_micro_lab":
        if remaining_micro:
            topic = remaining_micro[0]
            learning_plan = {
                "scheduled_slot": scheduled_slot,
                "mode": "curriculum_micro_lab",
                "expected_type": "micro_lab",
                "assigned_topic": {
                    "id": topic["id"],
                    "module_name": topic.get("module_name", ""),
                    "title": topic.get("title", ""),
                    "difficulty": topic.get("difficulty", "入门"),
                    "prerequisites": topic.get("prerequisites", []),
                    "learning_objectives": topic.get("learning_objectives", []),
                },
                "expected_id_prefix": None,
                "fallback_reason": None,
            }
        else:
            learning_plan = {
                "scheduled_slot": scheduled_slot,
                "mode": "hot_topic_lab",
                "expected_type": "hot_topic_lab",
                "assigned_topic": None,
                "expected_id_prefix": f"hot-{date_str}-",
                "fallback_reason": "all_curriculum_micro_labs_completed",
            }
    elif scheduled_slot == "curriculum_mini_project":
        if remaining_mini:
            topic = remaining_mini[0]
            learning_plan = {
                "scheduled_slot": scheduled_slot,
                "mode": "curriculum_mini_project",
                "expected_type": "mini_project",
                "assigned_topic": {
                    "id": topic["id"],
                    "module_name": topic.get("module_name", ""),
                    "title": topic.get("title", ""),
                    "difficulty": topic.get("difficulty", "进阶"),
                    "prerequisites": topic.get("prerequisites", []),
                    "learning_objectives": topic.get("learning_objectives", []),
                },
                "expected_id_prefix": None,
                "fallback_reason": None,
            }
        else:
            learning_plan = {
                "scheduled_slot": scheduled_slot,
                "mode": "hot_topic_lab",
                "expected_type": "hot_topic_lab",
                "assigned_topic": None,
                "expected_id_prefix": f"hot-{date_str}-",
                "fallback_reason": "all_curriculum_mini_projects_completed",
            }
    else:
        learning_plan = {
            "scheduled_slot": scheduled_slot,
            "mode": "hot_topic_lab",
            "expected_type": "hot_topic_lab",
            "assigned_topic": None,
            "expected_id_prefix": f"hot-{date_str}-",
            "fallback_reason": None,
        }

    return {
        "date": date_str,
        "weekday": weekday,
        "paper_policy": paper_policy,
        "learning_plan": learning_plan,
        "curriculum_progress": {
            "completed": completed_total,
            "total": len(all_topics),
            "remaining_micro_labs": len(remaining_micro),
            "remaining_mini_projects": len(remaining_mini),
        },
    }


def build_candidates_markdown(payload: dict[str, Any]) -> str:
    plan = payload.get("today_plan") or {}
    pp = plan.get("paper_policy") or {}
    lp = plan.get("learning_plan") or {}
    cp = plan.get("curriculum_progress") or {}

    lines: list[str] = [
        f"# AI Frontier Pulse Candidates — {payload['date']} ({payload['weekday']})",
        "",
        f"- Generated at: `{payload['fetched_at']}`",
        f"- Sources OK: `{payload['summary']['sources_ok']}/{payload['summary']['sources_total']}`",
        "- Only **unpublished** items from **primary official** sources are listed below. Use `raw_sources.json` only to double-check a verbatim excerpt.",
        "",
        "## Today's Deterministic Plan (MUST FOLLOW)",
        f"- **Papers**: {pp.get('note', 'See preferences.json')}",
    ]

    if lp.get("assigned_topic"):
        t = lp["assigned_topic"]
        lines.append(
            f"- **Learning Lab (`{lp.get('mode')}`)**: MUST use `curriculum_id: \"{t['id']}\"` "
            f"and `type: \"{lp.get('expected_type')}\"` — **{t['title']}** ({t['module_name']}, {t['difficulty']})"
        )
        if t.get("learning_objectives"):
            lines.append(f"  - Objectives: {'; '.join(t['learning_objectives'])}")
    else:
        fb = f" (fallback: `{lp['fallback_reason']}`)" if lp.get("fallback_reason") else ""
        lines.append(
            f"- **Learning Lab (`hot_topic_lab`)**: MUST use `type: \"hot_topic_lab\"` and "
            f"`curriculum_id` starting with `\"{lp.get('expected_id_prefix', '')}\"`{fb}. "
            "Build a fresh runnable Python lab tied to today's top vendor news or paper!"
        )
    if cp:
        lines.append(
            f"- **Curriculum Progress**: `{cp.get('completed', 0)}/{cp.get('total', 0)}` completed "
            f"(remaining micro_labs: `{cp.get('remaining_micro_labs', 0)}`, "
            f"mini_projects: `{cp.get('remaining_mini_projects', 0)}`)"
        )
    lines.append("")

    primary_feeds = [
        x for x in payload.get("vendor_feed_items", [])
        if x.get("primary") and not x.get("already_published")
    ][:15]
    lines.append(f"## Primary Vendor Feeds ({len(primary_feeds)})")
    if not primary_feeds:
        lines.append("- (none)")
    for x in primary_feeds:
        pub = str(x.get("published_at", ""))[:16]
        summ = short_text(x.get("summary"), 160)
        lines.append(f"- **[{x.get('vendor')}]** `{pub}` | {x.get('title')} | {x.get('url')}")
        if summ:
            lines.append(f"  - {summ}")

    releases = [
        x for x in payload.get("github_releases", [])
        if not x.get("already_published")
    ][:15]
    lines.append("")
    lines.append(f"## Official GitHub Releases ({len(releases)})")
    if not releases:
        lines.append("- (none)")
    for x in releases:
        pub = str(x.get("published_at", ""))[:10]
        exc = short_text(x.get("body_excerpt"), 180)
        lines.append(f"- **[{x.get('vendor')}]** `{pub}` | `{x.get('repo')}` `{x.get('tag_name')}` | {x.get('url')}")
        if exc:
            lines.append(f"  - {exc}")

    org_repos = [
        x for x in payload.get("github_org_repos", [])
        if not x.get("already_published")
    ][:10]
    lines.append("")
    lines.append(f"## Official Org Repos ({len(org_repos)})")
    if not org_repos:
        lines.append("- (none)")
    for x in org_repos:
        pushed = str(x.get("pushed_at", ""))[:10]
        desc = short_text(x.get("description"), 150)
        lines.append(f"- **[{x.get('vendor')}]** `{x.get('full_name')}` ({x.get('stars')}*, {x.get('language')}, {x.get('license')}, pushed `{pushed}`) | {x.get('url')}")
        if desc:
            lines.append(f"  - {desc}")

    hf_papers = [
        x for x in payload.get("hf_daily_papers", [])
        if not x.get("already_published")
    ][:12]
    lines.append("")
    lines.append(f"## HF Daily Papers ({len(hf_papers)})")
    if not hf_papers:
        lines.append("- (none)")
    for x in hf_papers:
        authors = ", ".join(x.get("authors", [])[:4])
        repo_part = f" | code: {x['github_repo']}" if x.get("github_repo") else ""
        summ = short_text(x.get("ai_summary") or x.get("summary"), 200)
        lines.append(f"- `{x.get('arxiv_id')}` ({x.get('upvotes')} up) | **{x.get('title')}** | {x.get('paper_url')}{repo_part}")
        if authors:
            lines.append(f"  - Authors: {authors}")
        if summ:
            lines.append(f"  - {summ}")

    arxiv_items = [
        x for x in payload.get("arxiv_recent", [])
        if not x.get("already_published")
    ][:10]
    lines.append("")
    lines.append(f"## arXiv Recent ({len(arxiv_items)})")
    if not arxiv_items:
        lines.append("- (none)")
    for x in arxiv_items:
        cats = ",".join(x.get("categories", [])[:3])
        summ = short_text(x.get("summary"), 160)
        lines.append(f"- `{x.get('arxiv_id')}` [{cats}] | **{x.get('title')}** | {x.get('paper_url')}")
        if summ:
            lines.append(f"  - {summ}")

    trending = [
        x for x in payload.get("github_trending_candidates", [])
        if not x.get("already_published")
    ][:15]
    lines.append("")
    lines.append(f"## GitHub Trending AI Candidates ({len(trending)})")
    if not trending:
        lines.append("- (none)")
    for x in trending:
        pushed = str(x.get("pushed_at", ""))[:10]
        desc = short_text(x.get("description"), 150)
        lines.append(f"- `{x.get('full_name')}` ({x.get('stars')}*, {x.get('language')}, {x.get('license')}, pushed `{pushed}`) | {x.get('url')}")
        if desc:
            lines.append(f"  - {desc}")

    return "\n".join(lines) + "\n"


def _try_load_sources_cache_once(date_str: str) -> dict[str, Any] | None:
    raw_url = (
        f"https://raw.githubusercontent.com/Feijianchen/ai-frontier-pulse/"
        f"sources-cache/snapshots/{date_str}/raw_sources.json"
    )
    try:
        _, data, _ = http_get_bytes(raw_url, timeout=15)
        parsed = json.loads(data.decode("utf-8"))
        if isinstance(parsed, dict) and parsed.get("date") == date_str:
            return parsed
    except Exception:
        pass

    # Fallback via git fetch (works reliably even in GitHub-only sandbox proxies;
    # '+' forces update of orphan sources-cache branch and single-branch clones populate FETCH_HEAD)
    try:
        res_fetch = subprocess.run(
            ["git", "fetch", "origin", "+sources-cache:refs/remotes/origin/sources-cache", "--depth=1"],
            cwd=str(ROOT_DIR),
            capture_output=True,
            text=True,
            timeout=20,
            check=False,
        )
        if res_fetch.returncode == 0:
            for ref in ("FETCH_HEAD", "origin/sources-cache"):
                res_show = subprocess.run(
                    ["git", "show", f"{ref}:snapshots/{date_str}/raw_sources.json"],
                    cwd=str(ROOT_DIR),
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    timeout=10,
                    check=False,
                )
                if res_show.returncode == 0 and res_show.stdout.strip():
                    parsed = json.loads(res_show.stdout)
                    if isinstance(parsed, dict) and parsed.get("date") == date_str:
                        return parsed
    except Exception:
        pass
    return None


def fetch_sources_cache_snapshot(date_str: str) -> dict[str, Any] | None:
    """Fetch pre-fetched primary sources snapshot from GitHub Actions sources-cache branch.

    If today's snapshot is not yet published (e.g. delayed GitHub Actions cron),
    automatically trigger fetch-sources.yml via gh CLI and poll briefly.
    """
    cached = _try_load_sources_cache_once(date_str)
    if cached:
        return cached

    try:
        import time
        print(f"[fetch_sources] No sources-cache snapshot for {date_str} yet; attempting on-demand gh workflow trigger...")
        res = subprocess.run(
            ["gh", "workflow", "run", "fetch-sources.yml"],
            cwd=str(ROOT_DIR),
            capture_output=True,
            text=True,
            timeout=15,
            check=False,
        )
        if res.returncode == 0:
            for attempt in range(1, 5):
                time.sleep(8)
                cached = _try_load_sources_cache_once(date_str)
                if cached:
                    print(f"[fetch_sources] On-demand sources-cache snapshot ready on poll #{attempt}!")
                    return cached
    except Exception:
        pass
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch primary AI intelligence sources.")
    parser.add_argument("--date", default=shanghai_today(), help="Target issue date (YYYY-MM-DD, default Asia/Shanghai today)")
    parser.add_argument("--out", default=None, help="Output JSON path (default pipeline/.cache/<date>/raw_sources.json)")
    parser.add_argument("--ci-snapshot", action="store_true", help="Tag output as a GitHub Actions sources-cache snapshot")
    parser.add_argument("--no-cache-fallback", action="store_true", help="Disable automatic fallback merge from sources-cache branch")
    args = parser.parse_args()

    sources = json.loads((CONFIG_DIR / "sources.json").read_text(encoding="utf-8"))
    prefs = json.loads((CONFIG_DIR / "preferences.json").read_text(encoding="utf-8"))
    curriculum = json.loads((CONFIG_DIR / "curriculum.json").read_text(encoding="utf-8"))
    history = load_history()
    token = get_github_token()

    try:
        target_dt = dt.date.fromisoformat(args.date)
    except ValueError:
        print(f"ERROR: invalid --date format: {args.date} (expected YYYY-MM-DD)", file=sys.stderr)
        return 2

    latest_paper = find_latest_paper_before(args.date)
    today_plan = compute_today_plan(target_dt, prefs, curriculum, history["curriculum_ids"], latest_paper)

    cutoff_date = (target_dt - dt.timedelta(days=14)).isoformat()

    out_path = Path(args.out) if args.out else ROOT_DIR / "pipeline" / ".cache" / args.date / "raw_sources.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    fetch_report: list[dict[str, Any]] = []
    vendor_feed_items: list[dict[str, Any]] = []
    github_releases: list[dict[str, Any]] = []
    github_org_repos: list[dict[str, Any]] = []
    github_trending_map: dict[str, dict[str, Any]] = {}
    hf_daily_papers: list[dict[str, Any]] = []
    arxiv_recent: list[dict[str, Any]] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        feed_futs = [ex.submit(fetch_vendor_feed, f, history["source_urls"]) for f in sources.get("vendor_feeds", [])]
        rel_futs = [ex.submit(fetch_github_release, r, token, history["source_urls"]) for r in sources.get("github_releases", [])]
        org_futs = [ex.submit(fetch_github_org, o, token, history["github_repos"]) for o in sources.get("github_orgs", [])]
        trend_futs = [ex.submit(fetch_github_trending, q, cutoff_date, token, history["github_repos"]) for q in sources.get("github_trending_queries", [])]

        papers_cfg = sources.get("papers", {})
        hf_fut = ex.submit(fetch_hf_daily_papers, papers_cfg["hf_daily_papers"], history["arxiv_ids"]) if papers_cfg.get("hf_daily_papers", {}).get("enabled") else None
        ax_fut = ex.submit(fetch_arxiv_recent, papers_cfg["arxiv_api"], history["arxiv_ids"]) if papers_cfg.get("arxiv_api", {}).get("enabled") else None

        for fut in feed_futs:
            rep, items = fut.result()
            fetch_report.append(rep)
            vendor_feed_items.extend(items)
        for fut in rel_futs:
            rep, items = fut.result()
            fetch_report.append(rep)
            github_releases.extend(items)
        for fut in org_futs:
            rep, items = fut.result()
            fetch_report.append(rep)
            github_org_repos.extend(items)
        for fut in trend_futs:
            rep, items = fut.result()
            fetch_report.append(rep)
            for repo in items:
                key = repo["full_name"].lower()
                if key not in github_trending_map:
                    github_trending_map[key] = repo
        if hf_fut:
            rep, items = hf_fut.result()
            fetch_report.append(rep)
            hf_daily_papers.extend(items)
        if ax_fut:
            rep, items = ax_fut.result()
            fetch_report.append(rep)
            arxiv_recent.extend(items)

    # Auto-fallback to GitHub Actions sources-cache branch if non-GitHub feeds/papers failed (e.g. sandbox DNS)
    snapshot_origin = "github-actions-sources-cache" if args.ci_snapshot else "local"
    non_gh_failed = any(
        r.get("error") is not None and r.get("kind") in ("feed", "papers")
        for r in fetch_report
    )
    if non_gh_failed and not args.no_cache_fallback and not args.ci_snapshot:
        cached = fetch_sources_cache_snapshot(args.date)
        if cached:
            print(f"[fetch_sources] Non-GitHub DNS/network failure detected; merging fresh sources-cache snapshot for {args.date}...")
            cached_rep_by_id = {r.get("id"): r for r in cached.get("fetch_report", [])}
            merged_report: list[dict[str, Any]] = []
            merged_feed_ids: set[str] = set()
            merged_hf = False
            merged_arxiv = False

            for rep in fetch_report:
                rid = rep.get("id")
                crep = cached_rep_by_id.get(rid)
                if rep.get("error") is not None and crep and crep.get("error") is None:
                    merged_entry = {**crep, "via_cache": True}
                    merged_report.append(merged_entry)
                    if rep.get("kind") == "feed":
                        merged_feed_ids.add(str(rid))
                    elif rid == "hf-daily-papers":
                        merged_hf = True
                    elif rid == "arxiv-recent":
                        merged_arxiv = True
                else:
                    merged_report.append(rep)
            fetch_report = merged_report

            if merged_feed_ids:
                existing_feeds = [x for x in vendor_feed_items if x.get("source_id") not in merged_feed_ids]
                cached_feeds = []
                for x in cached.get("vendor_feed_items", []):
                    if x.get("source_id") in merged_feed_ids:
                        cached_feeds.append({
                            **x,
                            "already_published": x.get("url", "") in history["source_urls"],
                        })
                vendor_feed_items = existing_feeds + cached_feeds

            if merged_hf:
                hf_daily_papers = [
                    {**x, "already_published": str(x.get("arxiv_id", "")) in history["arxiv_ids"]}
                    for x in cached.get("hf_daily_papers", [])
                ]

            if merged_arxiv:
                arxiv_recent = [
                    {**x, "already_published": str(x.get("arxiv_id", "")) in history["arxiv_ids"]}
                    for x in cached.get("arxiv_recent", [])
                ]

            snapshot_origin = "merged-github-actions-sources-cache"
            ok_after = sum(1 for r in fetch_report if r.get("error") is None)
            print(f"[fetch_sources] Merged fresh GitHub Actions sources-cache snapshot for {args.date} (OK: {ok_after}/{len(fetch_report)})")
        else:
            print(f"[fetch_sources] WARN: No matching sources-cache snapshot found for {args.date}")

    # Sort releases newest first
    github_releases.sort(key=lambda x: x.get("published_at", ""), reverse=True)
    # Sort trending candidates by stars descending
    github_trending_candidates = sorted(
        github_trending_map.values(),
        key=lambda x: int(x.get("stars") or 0),
        reverse=True,
    )

    ok_sources = sum(1 for r in fetch_report if r.get("error") is None)
    total_sources = len(fetch_report)

    payload = {
        "schema_version": "1.2.0",
        "snapshot_origin": snapshot_origin,
        "date": args.date,
        "weekday": target_dt.strftime("%a"),
        "fetched_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "github_authenticated": bool(token),
        "today_plan": today_plan,
        "summary": {
            "sources_ok": ok_sources,
            "sources_total": total_sources,
            "vendor_feed_items": len(vendor_feed_items),
            "github_releases": len(github_releases),
            "github_org_repos": len(github_org_repos),
            "github_trending_candidates": len(github_trending_candidates),
            "hf_daily_papers": len(hf_daily_papers),
            "arxiv_recent": len(arxiv_recent),
        },
        "fetch_report": fetch_report,
        "vendor_feed_items": vendor_feed_items,
        "github_releases": github_releases,
        "github_org_repos": github_org_repos,
        "github_trending_candidates": github_trending_candidates,
        "hf_daily_papers": hf_daily_papers,
        "arxiv_recent": arxiv_recent,
    }

    raw_json_text = json.dumps(payload, ensure_ascii=False, indent=2)
    out_path.write_text(raw_json_text, encoding="utf-8")

    candidates_path = out_path.parent / "candidates.md"
    candidates_md = build_candidates_markdown(payload)
    candidates_path.write_text(candidates_md, encoding="utf-8")

    raw_bytes = len(raw_json_text.encode("utf-8"))
    md_bytes = len(candidates_md.encode("utf-8"))
    ratio = (1.0 - (md_bytes / raw_bytes)) * 100.0 if raw_bytes else 0.0

    print(f"[fetch_sources] Date: {args.date} ({payload['weekday']}) | GitHub Auth: {bool(token)}")
    print(f"[fetch_sources] Sources OK: {ok_sources}/{total_sources}")
    print(
        f"[fetch_sources] Feeds={len(vendor_feed_items)} Releases={len(github_releases)} "
        f"OrgRepos={len(github_org_repos)} Trending={len(github_trending_candidates)} "
        f"HFPapers={len(hf_daily_papers)} arXiv={len(arxiv_recent)}"
    )
    for rep in fetch_report:
        if rep.get("error"):
            print(f"  WARN [{rep['id']}]: {rep['error']}")
    lp = today_plan["learning_plan"]
    lab_desc = f"{lp['mode']} -> {lp['assigned_topic']['id']}" if lp.get("assigned_topic") else f"{lp['mode']} ({lp.get('expected_id_prefix')}*)"
    print(f"[fetch_sources] Plan: paper_day={today_plan['paper_policy']['is_paper_day']} | lab={lab_desc}")
    print(f"[fetch_sources] Saved raw -> {out_path} ({raw_bytes / 1024:.1f} KB)")
    print(f"[fetch_sources] Saved digest -> {candidates_path} ({md_bytes / 1024:.1f} KB, -{ratio:.1f}% size)")

    # Fail only if virtually all sources failed
    core_total = len(vendor_feed_items) + len(github_releases) + len(hf_daily_papers) + len(arxiv_recent)
    if core_total == 0:
        print("ERROR: Zero items fetched across all primary sources.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
