#!/usr/bin/env python3
"""FAIL-CLOSED deterministic verifier for AI Frontier Pulse daily issues.

Validates:
  1. Schema & required fields
  2. Primary source allowlist (rejects secondary/aggregator blogs)
  3. Live HTTP URL verification (bot-protected official domains allowed ONLY if
     present verbatim in raw_sources.json)
  4. GitHub Live API check (exists, not archived, live stars/license/language)
  5. arXiv API check (exists & title sanity match)
  6. Deduplication against data/history.json (excluding same issue date)
  7. Real Python execution check for learning_lab.code_snippet when runnable=true

Exit code 0 ONLY if every check passes with zero errors.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT_DIR / "config"
DATA_DIR = ROOT_DIR / "data"

USER_AGENT = "ai-frontier-pulse-verifier/1.0 (+https://github.com/Feijianchen/ai-frontier-pulse)"
HTTP_TIMEOUT = 15
CODE_TIMEOUT = 15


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


def gh_headers(token: str | None) -> dict[str, str]:
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def extract_domain(url: str) -> str:
    parsed = urllib.parse.urlparse(url)
    host = (parsed.hostname or "").lower()
    if host.startswith("www."):
        host = host[4:]
    return host


def domain_matches(host: str, target: str) -> bool:
    t = target.lower()
    return host == t or host.endswith("." + t)


def is_dns_error(msg: str) -> bool:
    low = (msg or "").lower()
    return any(
        needle in low
        for needle in (
            "temporary failure in name resolution",
            "getaddrinfo failed",
            "name or service not known",
            "nodename nor servname",
        )
    )


def collect_raw_papers(raw_cache: dict[str, Any] | None) -> dict[str, str]:
    papers: dict[str, str] = {}
    if not raw_cache:
        return papers
    for section in ("hf_daily_papers", "arxiv_recent"):
        for item in raw_cache.get(section, []):
            if isinstance(item, dict):
                aid = re.sub(r"v\d+$", "", str(item.get("arxiv_id", "")).strip())
                title = str(item.get("title", "")).strip()
                if aid and title:
                    papers[aid] = title
    return papers


def collect_raw_urls(raw_cache: dict[str, Any] | None) -> set[str]:
    urls: set[str] = set()
    if not raw_cache:
        return urls

    def walk(obj: Any) -> None:
        if isinstance(obj, dict):
            for k, v in obj.items():
                if k in ("url", "paper_url", "hf_url", "html_url", "github_repo") and isinstance(v, str) and v.startswith("http"):
                    urls.add(v.strip())
                else:
                    walk(v)
        elif isinstance(obj, list):
            for item in obj:
                walk(item)

    walk(raw_cache)
    return urls


def check_url_live(url: str) -> tuple[bool, int | None, str]:
    """Perform live HTTP check with HEAD fallback to GET."""
    if not url.startswith(("https://", "http://")):
        return False, None, "invalid URL scheme"

    for method in ("HEAD", "GET"):
        req = urllib.request.Request(
            url,
            method=method,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT) as resp:
                status = getattr(resp, "status", 200)
                if 200 <= status < 400:
                    return True, status, "ok"
                return False, status, f"HTTP {status}"
        except urllib.error.HTTPError as e:
            # Retry with GET if server dislikes HEAD
            if method == "HEAD" and e.code in (403, 405, 400, 501):
                continue
            return False, e.code, f"HTTP {e.code}"
        except Exception as exc:
            if method == "HEAD":
                continue
            return False, None, str(exc)
    return False, None, "unreachable"


def verify_github_repo(full_name: str, token: str | None) -> tuple[bool, dict[str, Any] | None, str]:
    if not re.match(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$", full_name):
        return False, None, f"invalid repo full_name format: {full_name}"
    url = f"https://api.github.com/repos/{full_name}"
    req = urllib.request.Request(url, headers=gh_headers(token))
    try:
        with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        if data.get("archived"):
            return False, data, "repo is archived"
        return True, data, "ok"
    except urllib.error.HTTPError as e:
        return False, None, f"GitHub API HTTP {e.code}"
    except Exception as exc:
        return False, None, f"GitHub API error: {exc}"


def local_name(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def normalize_title(t: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", t.lower()).strip()


def verify_arxiv_paper(arxiv_id: str, claimed_title: str) -> tuple[bool, str | None, str]:
    clean_id = re.sub(r"v\d+$", "", arxiv_id.strip())
    if not re.match(r"^[0-9]{4}\.[0-9]{4,5}$", clean_id):
        return False, None, f"invalid arxiv_id format: {arxiv_id}"
    url = f"https://export.arxiv.org/api/query?id_list={urllib.parse.quote(clean_id)}"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            xml_bytes = resp.read()
        root = ET.fromstring(xml_bytes)
        found_title = None
        for elem in root.iter():
            if local_name(elem.tag).lower() == "entry":
                for child in elem:
                    if local_name(child.tag).lower() == "title" and child.text:
                        found_title = re.sub(r"\s+", " ", child.text).strip()
                        break
        if not found_title:
            return False, None, f"arXiv ID {clean_id} not found"
        sim = SequenceMatcher(None, normalize_title(found_title), normalize_title(claimed_title)).ratio()
        if sim < 0.72:
            return False, found_title, f"title mismatch (sim={sim:.2f}): live='{found_title}' vs claimed='{claimed_title}'"
        return True, found_title, f"ok (sim={sim:.2f})"
    except Exception as exc:
        return False, None, f"arXiv API error: {exc}"


def run_python_snippet(code: str) -> tuple[bool, str, str]:
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    with tempfile.NamedTemporaryFile("w", suffix=".py", encoding="utf-8", delete=False) as tmp:
        tmp.write(code)
        tmp_path = tmp.name
    try:
        proc = subprocess.run(
            [sys.executable, tmp_path],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=CODE_TIMEOUT,
            env=env,
            check=False,
        )
        stdout = (proc.stdout or "").strip()
        stderr = (proc.stderr or "").strip()
        if proc.returncode != 0:
            return False, stdout, f"exit code {proc.returncode}: {stderr[:500]}"
        if not stdout:
            return False, "", "snippet ran with exit 0 but produced empty stdout"
        return True, stdout[:2000], "ok"
    except subprocess.TimeoutExpired:
        return False, "", f"snippet timed out after {CODE_TIMEOUT}s"
    except Exception as exc:
        return False, "", f"execution error: {exc}"
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass


def require_fields(obj: dict[str, Any], fields: list[str], label: str, errors: list[str]) -> bool:
    ok = True
    for f in fields:
        if f not in obj or obj[f] is None or (isinstance(obj[f], str) and not obj[f].strip()):
            errors.append(f"[schema] {label} missing required field: {f}")
            ok = False
    return ok


def main() -> int:
    parser = argparse.ArgumentParser(description="Fail-closed verifier for AI Frontier Pulse issue JSON.")
    parser.add_argument("issue_path", help="Path to data/issues/YYYY-MM-DD.json")
    parser.add_argument("--raw-cache", default=None, help="Path to pipeline/.cache/<date>/raw_sources.json")
    parser.add_argument("--sync-github-stats", action="store_true", help="Overwrite claimed GitHub stars/forks/language/license/pushed_at with live API values")
    parser.add_argument("--stamp", action="store_true", help="Stamp verification proofs (code_verified, verified_stdout, verified_at) into the issue JSON on pass")
    parser.add_argument("--skip-dedup", action="store_true", help="Skip history.json deduplication check")
    parser.add_argument("--strict-live", action="store_true", help="Disable sandbox DNS fallback (enforced in GitHub Actions CI before deploying Pages)")
    args = parser.parse_args()

    issue_path = Path(args.issue_path).resolve()
    if not issue_path.exists():
        print(f"ERROR: issue file not found: {issue_path}", file=sys.stderr)
        return 2

    sources_cfg = json.loads((CONFIG_DIR / "sources.json").read_text(encoding="utf-8"))
    prefs_cfg = json.loads((CONFIG_DIR / "preferences.json").read_text(encoding="utf-8"))
    blocked_domains: list[str] = sources_cfg.get("blocked_secondary_domains", [])
    bot_protected_domains: list[str] = sources_cfg.get("bot_protected_official_domains", [])
    max_star_drift = float(prefs_cfg.get("quality_policy", {}).get("max_star_drift_ratio", 0.2))

    raw_cache = None
    if args.raw_cache:
        rc_path = Path(args.raw_cache)
        if rc_path.exists():
            raw_cache = json.loads(rc_path.read_text(encoding="utf-8"))
    raw_urls = collect_raw_urls(raw_cache)
    raw_papers = collect_raw_papers(raw_cache)
    dns_fallback_used = False

    issue = json.loads(issue_path.read_text(encoding="utf-8"))
    token = get_github_token()

    errors: list[str] = []
    warnings: list[str] = []
    checks_summary: dict[str, Any] = {
        "schema": False,
        "cadence_passed": False,
        "urls_checked": 0,
        "urls_passed": 0,
        "github_checked": 0,
        "github_passed": 0,
        "papers_checked": 0,
        "papers_passed": 0,
        "dedup_passed": False,
        "code_checked": False,
        "code_passed": False,
    }

    # 1. Schema validation
    top_required = [
        "issue_number",
        "date",
        "title",
        "summary",
        "reading_time_min",
        "edition_type",
        "vendor_news",
        "papers",
        "github_projects",
        "learning_lab",
        "verification",
    ]
    schema_ok = require_fields(issue, top_required, "issue", errors)

    issue_date = str(issue.get("date", ""))
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", issue_date):
        errors.append(f"[schema] invalid date format: {issue_date}")
        schema_ok = False
    if not isinstance(issue.get("issue_number"), int) or issue.get("issue_number", 0) < 1:
        errors.append("[schema] issue_number must be positive integer")
        schema_ok = False

    vendor_news = issue.get("vendor_news", [])
    papers = issue.get("papers", [])
    github_projects = issue.get("github_projects", [])
    learning_lab = issue.get("learning_lab", {})
    verification = issue.get("verification", {})

    if not isinstance(vendor_news, list) or len(vendor_news) > 5:
        errors.append("[schema] vendor_news must be a list of 0..5 items")
        schema_ok = False
    if not isinstance(papers, list) or len(papers) > 3:
        errors.append("[schema] papers must be a list of 0..3 items")
        schema_ok = False
    if not isinstance(github_projects, list) or len(github_projects) > 3:
        errors.append("[schema] github_projects must be a list of 0..3 items")
        schema_ok = False
    if not isinstance(verification, dict) or verification.get("fact_check_passed") is not True:
        errors.append("[schema] verification.fact_check_passed must be true before publishing")
        schema_ok = False
    elif not str(verification.get("fact_check_notes", "")).strip():
        errors.append("[schema] verification.fact_check_notes must be non-empty")
        schema_ok = False

    checks_summary["schema"] = schema_ok

    # 1b. Deterministic Weekly Cadence Gate (Launch Issue #1 exempt)
    cadence_ok = True
    edition_type = str(issue.get("edition_type", "daily"))
    if edition_type != "weekend_launch" and re.match(r"^\d{4}-\d{2}-\d{2}$", issue_date):
        cadence_cfg = prefs_cfg.get("cadence", {})
        interval_days = int(cadence_cfg.get("paper_interval_days", 2))
        papers_per_release = int(cadence_cfg.get("papers_per_release", 1))
        blockbuster_min_upvotes = int(cadence_cfg.get("blockbuster_min_upvotes", 100))
        learning_schedule = cadence_cfg.get("learning_schedule", {})
        issue_dt = dt.date.fromisoformat(issue_date)
        weekday = issue_dt.strftime("%a")

        # 2-day paper cycle cadence check (strictly 1 paper stays 2 days)
        latest_paper_date: str | None = None
        papers_idx_path = DATA_DIR / "papers.json"
        if papers_idx_path.exists():
            try:
                p_items = json.loads(papers_idx_path.read_text(encoding="utf-8")).get("items", [])
                prior_dates = sorted(
                    [str(p.get("issue_date", "")) for p in p_items if str(p.get("issue_date", "")) and str(p.get("issue_date", "")) < issue_date],
                    reverse=True,
                )
                if prior_dates:
                    latest_paper_date = prior_dates[0]
            except Exception:
                latest_paper_date = None

        is_paper_day = (
            latest_paper_date is None
            or (issue_dt - dt.date.fromisoformat(latest_paper_date)).days >= interval_days
        )

        def is_valid_blockbuster(paper_obj: dict[str, Any]) -> tuple[bool, str]:
            reason = str(paper_obj.get("blockbuster_reason") or "").strip()
            upvotes = int(paper_obj.get("hf_upvotes") or 0)
            is_tech_report = bool(paper_obj.get("is_official_tech_report", False))
            if not reason or (upvotes < blockbuster_min_upvotes and not is_tech_report):
                return False, f"upvotes={upvotes}, reason={'yes' if reason else 'missing'}"
            return True, "ok"

        if is_paper_day:
            if len(papers) > papers_per_release:
                for i in range(papers_per_release, len(papers)):
                    ok_bb, detail = is_valid_blockbuster(papers[i])
                    if not ok_bb:
                        errors.append(
                            f"[cadence] papers[{i}] exceeds {papers_per_release} paper per {interval_days}-day cycle: "
                            f"extra papers require blockbuster_reason AND (hf_upvotes >= {blockbuster_min_upvotes} "
                            f"or is_official_tech_report=true); got {detail}"
                        )
                        cadence_ok = False
        elif len(papers) > 0:
            for i, p in enumerate(papers):
                ok_bb, detail = is_valid_blockbuster(p)
                if not ok_bb:
                    errors.append(
                        f"[cadence] papers[{i}] not allowed on paper stay day (active paper published {latest_paper_date}, "
                        f"interval={interval_days}d): requires blockbuster_reason AND (hf_upvotes >= {blockbuster_min_upvotes} "
                        f"or is_official_tech_report=true); got {detail}"
                    )
                    cadence_ok = False

        # Learning lab slot check (dual-track)
        curriculum_cfg = json.loads((CONFIG_DIR / "curriculum.json").read_text(encoding="utf-8"))
        topic_by_id: dict[str, dict[str, Any]] = {}
        all_topics: list[dict[str, Any]] = []
        for mod in curriculum_cfg.get("modules", []):
            for t in mod.get("topics", []):
                topic_by_id[t["id"]] = t
                all_topics.append(t)

        history_curr_excl: set[str] = set()
        history_path = DATA_DIR / "history.json"
        if history_path.exists() and not args.skip_dedup:
            hist_data = json.loads(history_path.read_text(encoding="utf-8"))
            for cid_key, pub_date in hist_data.get("curriculum_ids", {}).items():
                if pub_date != issue_date:
                    history_curr_excl.add(cid_key)

        remaining_micro = [t for t in all_topics if t.get("type") == "micro_lab" and t["id"] not in history_curr_excl]
        remaining_mini = [t for t in all_topics if t.get("type") == "mini_project" and t["id"] not in history_curr_excl]
        expected_slot = learning_schedule.get(weekday, "curriculum_micro_lab")
        lab_cid = str(learning_lab.get("curriculum_id") or "").strip()
        lab_type = str(learning_lab.get("type") or "").strip()

        if expected_slot == "curriculum_micro_lab" and remaining_micro:
            if lab_cid not in topic_by_id or topic_by_id[lab_cid].get("type") != "micro_lab" or lab_type != "micro_lab":
                errors.append(
                    f"[cadence] {weekday} requires a curriculum micro_lab (e.g. '{remaining_micro[0]['id']}'), "
                    f"got curriculum_id='{lab_cid}', type='{lab_type}'"
                )
                cadence_ok = False
        elif expected_slot == "curriculum_mini_project" and remaining_mini:
            if lab_cid not in topic_by_id or topic_by_id[lab_cid].get("type") != "mini_project" or lab_type != "mini_project":
                errors.append(
                    f"[cadence] {weekday} requires a curriculum mini_project (e.g. '{remaining_mini[0]['id']}'), "
                    f"got curriculum_id='{lab_cid}', type='{lab_type}'"
                )
                cadence_ok = False
        else:
            expected_prefix = f"hot-{issue_date}-"
            if not lab_cid.startswith(expected_prefix) or lab_type != "hot_topic_lab":
                errors.append(
                    f"[cadence] {weekday} (slot={expected_slot}) requires a hot_topic_lab with "
                    f"curriculum_id starting with '{expected_prefix}' and type='hot_topic_lab'; "
                    f"got curriculum_id='{lab_cid}', type='{lab_type}'"
                )
                cadence_ok = False

    checks_summary["cadence_passed"] = cadence_ok

    # Helper to verify any URL with bot-protected official fallback & safe sandbox DNS fallback
    def validate_url(url: str, label: str, enforce_primary: bool = False) -> None:
        nonlocal dns_fallback_used
        checks_summary["urls_checked"] += 1
        host = extract_domain(url)
        if enforce_primary:
            for bd in blocked_domains:
                if domain_matches(host, bd):
                    errors.append(f"[primary-source] {label} uses blocked secondary domain '{bd}': {url}")
                    return

        ok, status, msg = check_url_live(url)
        if ok:
            checks_summary["urls_passed"] += 1
            return

        is_bot_protected = any(domain_matches(host, d) for d in bot_protected_domains)
        if status == 403 and is_bot_protected and url.strip() in raw_urls:
            warnings.append(f"[url] {label} returned HTTP 403 (bot wall), allowed via verbatim raw_sources.json match: {url}")
            checks_summary["urls_passed"] += 1
            return

        if not args.strict_live and is_dns_error(msg) and url.strip() in raw_urls:
            dns_fallback_used = True
            warnings.append(
                f"[sandbox-dns-fallback] {label} hit DNS error ({msg}); allowed via verbatim raw_sources.json match "
                f"(full live HTTP check enforced in CI): {url}"
            )
            checks_summary["urls_passed"] += 1
            return

        errors.append(f"[url] {label} failed live check ({msg}): {url}")

    # 2. Vendor news checks
    for i, item in enumerate(vendor_news):
        label = f"vendor_news[{i}]"
        require_fields(item, ["id", "vendor", "title", "change_type", "date", "summary", "why_it_matters", "source_url"], label, errors)
        surl = item.get("source_url", "")
        if surl:
            validate_url(surl, f"{label}.source_url", enforce_primary=True)

    # 3. Papers checks
    for i, paper in enumerate(papers):
        label = f"papers[{i}]"
        require_fields(paper, ["id", "title", "authors", "domain", "difficulty", "core_intuition", "prerequisites", "why_it_matters", "paper_url"], label, errors)
        purl = paper.get("paper_url", "")
        if purl:
            validate_url(purl, f"{label}.paper_url", enforce_primary=False)
        curl = paper.get("code_url")
        if curl:
            validate_url(curl, f"{label}.code_url", enforce_primary=False)

        arxiv_id = paper.get("arxiv_id")
        if arxiv_id:
            checks_summary["papers_checked"] += 1
            ok, live_title, msg = verify_arxiv_paper(str(arxiv_id), str(paper.get("title", "")))
            if ok:
                checks_summary["papers_passed"] += 1
            elif not args.strict_live and is_dns_error(msg):
                clean_id = re.sub(r"v\d+$", "", str(arxiv_id).strip())
                cached_title = raw_papers.get(clean_id)
                if cached_title:
                    sim = SequenceMatcher(None, normalize_title(cached_title), normalize_title(str(paper.get("title", "")))).ratio()
                    if sim >= 0.72:
                        dns_fallback_used = True
                        warnings.append(
                            f"[sandbox-dns-fallback] {label} ({clean_id}) hit DNS error; matched verbatim raw_sources.json "
                            f"title (sim={sim:.2f}, full live arXiv check enforced in CI)"
                        )
                        checks_summary["papers_passed"] += 1
                    else:
                        errors.append(f"[arxiv] {label} ({arxiv_id}) cached title mismatch (sim={sim:.2f})")
                else:
                    errors.append(f"[arxiv] {label} ({arxiv_id}) failed DNS and not found in raw_sources.json: {msg}")
            else:
                errors.append(f"[arxiv] {label} ({arxiv_id}) failed: {msg}")

    # 4. GitHub projects checks
    for i, proj in enumerate(github_projects):
        label = f"github_projects[{i}]"
        require_fields(proj, ["id", "full_name", "name", "repo_url", "summary", "why_interesting", "study_points", "domain"], label, errors)
        rurl = proj.get("repo_url", "")
        if rurl:
            validate_url(rurl, f"{label}.repo_url", enforce_primary=False)
        full_name = str(proj.get("full_name", "")).strip()
        if full_name:
            checks_summary["github_checked"] += 1
            ok, live, msg = verify_github_repo(full_name, token)
            if not ok or not live:
                errors.append(f"[github] {label} ({full_name}) failed: {msg}")
                continue
            live_stars = int(live.get("stargazers_count", 0))
            live_forks = int(live.get("forks_count", 0))
            live_lang = live.get("language") or "Unknown"
            live_license = (live.get("license") or {}).get("spdx_id") or "None"
            live_pushed = live.get("pushed_at", "")

            if args.sync_github_stats:
                proj["stars"] = live_stars
                proj["forks"] = live_forks
                proj["language"] = live_lang
                proj["license"] = live_license
                proj["pushed_at"] = live_pushed
                checks_summary["github_passed"] += 1
            else:
                claimed_stars = proj.get("stars")
                if isinstance(claimed_stars, (int, float)) and live_stars > 0:
                    drift = abs(claimed_stars - live_stars) / live_stars
                    if drift > max_star_drift:
                        errors.append(
                            f"[github] {label} ({full_name}) star drift too high: claimed={claimed_stars}, live={live_stars} (drift={drift:.1%})"
                        )
                        continue
                checks_summary["github_passed"] += 1

    # 5. Deduplication check
    dedup_ok = True
    if not args.skip_dedup:
        history_path = DATA_DIR / "history.json"
        if history_path.exists():
            history = json.loads(history_path.read_text(encoding="utf-8"))
            seen_urls = history.get("source_urls", {})
            seen_arxiv = history.get("arxiv_ids", {})
            seen_repos = history.get("github_repos", {})
            seen_curr = history.get("curriculum_ids", {})

            for i, item in enumerate(vendor_news):
                u = item.get("source_url", "")
                if u in seen_urls and seen_urls[u] != issue_date:
                    errors.append(f"[dedup] vendor_news[{i}] duplicate source_url already published on {seen_urls[u]}: {u}")
                    dedup_ok = False
            for i, p in enumerate(papers):
                aid = str(p.get("arxiv_id") or "").strip()
                if aid and aid in seen_arxiv and seen_arxiv[aid] != issue_date:
                    errors.append(f"[dedup] papers[{i}] duplicate arxiv_id already published on {seen_arxiv[aid]}: {aid}")
                    dedup_ok = False
            for i, r in enumerate(github_projects):
                fn = str(r.get("full_name") or "").strip().lower()
                if fn and fn in seen_repos and seen_repos[fn] != issue_date:
                    errors.append(f"[dedup] github_projects[{i}] duplicate repo already published on {seen_repos[fn]}: {fn}")
                    dedup_ok = False
            cid = str(learning_lab.get("curriculum_id") or "").strip()
            if cid and cid in seen_curr and seen_curr[cid] != issue_date:
                errors.append(f"[dedup] learning_lab duplicate curriculum_id already published on {seen_curr[cid]}: {cid}")
                dedup_ok = False
    checks_summary["dedup_passed"] = dedup_ok

    # 6. Learning Lab & Real Python Code Execution check
    require_fields(learning_lab, ["id", "curriculum_id", "module_name", "title", "type", "difficulty", "summary", "concepts", "code_snippet"], "learning_lab", errors)
    code_snippet = str(learning_lab.get("code_snippet") or "")
    if learning_lab.get("runnable", True) and code_snippet.strip():
        checks_summary["code_checked"] = True
        ok, stdout, msg = run_python_snippet(code_snippet)
        if ok:
            checks_summary["code_passed"] = True
            if args.stamp:
                learning_lab["code_verified"] = True
                learning_lab["verified_stdout"] = stdout
        else:
            errors.append(f"[code] learning_lab python snippet failed execution: {msg}")
    else:
        checks_summary["code_passed"] = True

    # Stamp verification block if everything passed
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    passed = len(errors) == 0

    if passed and (args.stamp or args.sync_github_stats):
        if args.stamp:
            verification["verified_at"] = now_iso
            verification["url_checks_passed"] = checks_summary["urls_passed"]
            verification["url_checks_total"] = checks_summary["urls_checked"]
            verification["github_verified_count"] = checks_summary["github_passed"]
            verification["papers_verified_count"] = checks_summary["papers_passed"]
            verification["code_verified"] = checks_summary["code_passed"]
            verification["sandbox_dns_fallback"] = dns_fallback_used
            verification["verifier_version"] = "1.1.0"
        issue["verification"] = verification
        issue_path.write_text(json.dumps(issue, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Print crisp audit report
    print(f"[verify_issue] Target: {issue_path}")
    print(f"[verify_issue] Summary: {json.dumps(checks_summary, ensure_ascii=False)}")
    for w in warnings:
        print(f"  WARN: {w}")
    if errors:
        print(f"[verify_issue] FAILED ({len(errors)} error(s)):", file=sys.stderr)
        for e in errors:
            print(f"  FAIL: {e}", file=sys.stderr)
        return 1

    print("[verify_issue] PASSED — all fail-closed quality checks succeeded!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
