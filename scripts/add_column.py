#!/usr/bin/env python3
"""더소리 칼럼 아카이브 — 칼럼 글 한 편을 받아 사이트에 반영한다.

하는 일 (한 번에):
  1) 개별 정적 HTML 생성      columns/posts/{slug}.html
  2) 목록 페이지 갱신          columns/index.html  (카드 목록 + ItemList JSON-LD)
  3) 사이트맵 갱신             sitemap.xml (루트, 병합) · columns/sitemap.xml
  4) 부가 산출물               columns/feed.xml (RSS) · columns/llms.txt · columns/data/columns.json

입력(JSON) 예시
---------------
{
  "title": "글 제목",
  "slug": "my-column-slug",                 // 생략하면 자동 생성
  "category": "더소리 보이스·어린이",         // 또는 한국낭독지도사협회 / 로컬·행사
  "date": "2026-12-10",                     // 생략하면 오늘(한국 시간)
  "updated": "2026-12-10",                  // 생략하면 date
  "deck": "한 줄 요약(부제)",
  "key_points": ["결론 1", "결론 2", "결론 3"],
  "body_file": "body.md",                   // 입력 파일 기준 상대경로, 또는 "body": "마크다운 문자열"
  "qa": [{"q": "질문", "a": "답변"}],
  "blog_url": "https://blog.naver.com/hkvoice/224509586798",
  "tags": ["낭독", "발성"],
  "og_image": "columns/assets/og-columns.png"   // 사이트 루트 기준, 생략 가능
}

본문 마크다운: ## 소제목 / ### 소제목 / 문단 / - 목록 / 1. 목록 / > 인용 / | 표 |
              **굵게** / `코드` / [링크](https://...) / <table> 같은 원시 HTML 블록

사용 예
-------
  python3 scripts/add_column.py --input drafts/column-2026-12-10.json
  python3 scripts/add_column.py --input drafts/column.json --push
  python3 scripts/add_column.py --input drafts/column.json --dry-run
"""

import argparse
import datetime as dt
import html
import json
import math
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

SITE_BASE = "https://imthesori-byte.github.io/-"
COLUMNS_BASE = SITE_BASE + "/columns"
SITE_NAME = "더소리 칼럼 · 성우 홍승표"
AUTHOR_NAME = "홍승표"
AUTHOR_ALT = "소리미남"
PERSON_ID = SITE_BASE + "/#hongseungpyo"
ORG_NAME = "더소리 BOOK&SPEECH"
ORG_URL = "https://thsesoribook.netlify.app/"
DEFAULT_OG = COLUMNS_BASE + "/assets/og-columns.png"

CATEGORIES = {
    "더소리 보이스·어린이": "voice",
    "한국낭독지도사협회": "knia",
    "로컬·행사": "local",
}

LIST_START = "<!-- COLUMNS:LIST:START -->"
LIST_END = "<!-- COLUMNS:LIST:END -->"
LD_RE = re.compile(
    r'(<script type="application/ld\+json" data-columns-ld="1">)(.*?)(</script>)',
    re.S,
)


# ---------------------------------------------------------------- helpers
def esc(text: str) -> str:
    return html.escape(str(text), quote=True)


def ko_date(iso: str) -> str:
    d = dt.date.fromisoformat(iso)
    return f"{d.year}.{d.month:02d}.{d.day:02d}"


def today_kst() -> str:
    return dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).date().isoformat()


def slugify(title: str) -> str:
    norm = unicodedata.normalize("NFKD", title)
    ascii_part = norm.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_part.lower()).strip("-")
    return slug[:60]


def inline(text: str) -> str:
    """인라인 마크다운 → HTML (먼저 이스케이프한 뒤 최소 문법만 적용)."""
    out = esc(text)
    out = re.sub(r"`([^`]+?)`", r"<code>\1</code>", out)
    out = re.sub(
        r"\[([^\]]+?)\]\((https?://[^\s)]+?)\)",
        r'<a href="\2" target="_blank" rel="noopener">\1</a>',
        out,
    )
    out = re.sub(r"\*\*([^*]+?)\*\*", r"<strong>\1</strong>", out)
    return out


def render_markdown(md: str) -> str:
    lines = md.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    blocks, buf = [], []

    def flush():
        if buf:
            blocks.append("\n".join(buf))
            buf.clear()

    for line in lines:
        if line.strip() == "":
            flush()
        else:
            buf.append(line)
    flush()

    out = []
    for block in blocks:
        stripped = block.strip()
        first = stripped.split("\n")[0]

        if stripped.startswith("<") and not stripped.startswith("<http"):
            out.append(stripped)
            continue

        if first.startswith("### "):
            out.append(f"<h3>{inline(first[4:].strip())}</h3>")
            continue
        if first.startswith("## "):
            out.append(f"<h2>{inline(first[3:].strip())}</h2>")
            continue
        if stripped in ("---", "***", "___"):
            out.append("<hr />")
            continue

        if first.lstrip().startswith("> "):
            quote = "\n".join(
                l.lstrip()[2:] if l.lstrip().startswith("> ") else l.lstrip(">").strip()
                for l in stripped.split("\n")
            )
            paras = [p for p in quote.split("\n\n") if p.strip()]
            inner = "".join(f"<p>{inline(p.strip())}</p>" for p in paras)
            out.append(f"<blockquote>{inner}</blockquote>")
            continue

        if first.startswith("|") and len(stripped.split("\n")) >= 2:
            rows = [r.strip() for r in stripped.split("\n") if r.strip().startswith("|")]
            if len(rows) >= 2 and re.match(r"^\|[\s:\-|]+\|$", rows[1]):
                def cells(row):
                    row = row.strip().strip("|")
                    return [c.strip() for c in row.split("|")]

                head = cells(rows[0])
                body = [cells(r) for r in rows[2:]]
                thead = "".join(f"<th>{inline(c)}</th>" for c in head)
                tbody = "".join(
                    "<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>"
                    for r in body
                )
                out.append(
                    f"<table><thead><tr>{thead}</tr></thead><tbody>{tbody}</tbody></table>"
                )
                continue

        if first.lstrip().startswith("- "):
            items = [
                l.strip()[2:].strip()
                for l in stripped.split("\n")
                if l.strip().startswith("- ")
            ]
            li = "".join(f"<li>{inline(i)}</li>" for i in items)
            out.append(f"<ul>{li}</ul>")
            continue

        if re.match(r"^\d+[.)]\s", first.lstrip()):
            items = [
                re.sub(r"^\d+[.)]\s+", "", l.strip())
                for l in stripped.split("\n")
                if re.match(r"^\d+[.)]\s", l.strip())
            ]
            li = "".join(f"<li>{inline(i)}</li>" for i in items)
            out.append(f"<ol>{li}</ol>")
            continue

        paragraph = " ".join(l.strip() for l in stripped.split("\n"))
        out.append(f"<p>{inline(paragraph)}</p>")

    return "\n".join("        " + line if line else line for line in "\n".join(out).split("\n"))


def reading_minutes(md: str) -> int:
    text = re.sub(r"<[^>]+>", " ", md)
    text = re.sub(r"[#>*`\-|]", " ", text)
    chars = len(re.sub(r"\s", "", text))
    return max(2, math.ceil(chars / 480))


# ---------------------------------------------------------------- data store
def load_store(root: Path) -> dict:
    path = root / "columns" / "data" / "columns.json"
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return {"posts": []}


def save_store(root: Path, store: dict) -> Path:
    path = root / "columns" / "data" / "columns.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    store["posts"].sort(key=lambda p: (p["date"], p["title"]), reverse=True)
    path.write_text(
        json.dumps(store, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return path


# ---------------------------------------------------------------- page pieces
def article_jsonld(post: dict, store: dict) -> str:
    url = f"{COLUMNS_BASE}/posts/{post['slug']}.html"
    doc = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Article",
                "@id": url + "#article",
                "headline": post["title"],
                "description": post["deck"],
                "inLanguage": "ko-KR",
                "datePublished": post["date"],
                "dateModified": post["updated"],
                "articleSection": post["category"],
                "keywords": ", ".join(post["tags"]),
                "url": url,
                "mainEntityOfPage": {"@type": "WebPage", "@id": url},
                "isPartOf": {"@type": "CollectionPage", "@id": COLUMNS_BASE + "/"},
                "image": [post["og_image"]],
                "author": {
                    "@type": "Person",
                    "@id": PERSON_ID,
                    "name": AUTHOR_NAME,
                    "alternateName": AUTHOR_ALT,
                    "jobTitle": ["성우", "보이스 코치"],
                    "url": SITE_BASE + "/",
                    "affiliation": [
                        {"@type": "Organization", "name": "한국낭독지도사협회"},
                        {"@type": "Organization", "name": ORG_NAME},
                    ],
                },
                "publisher": {
                    "@type": "Organization",
                    "name": ORG_NAME,
                    "url": ORG_URL,
                },
                "about": [
                    {"@type": "Thing", "name": t} for t in post["tags"][:6]
                ],
            }
        ],
    }
    if post.get("blog_url"):
        doc["@graph"][0]["isBasedOn"] = post["blog_url"]
        doc["@graph"][0]["citation"] = post["blog_url"]

    if post.get("qa"):
        doc["@graph"].append(
            {
                "@type": "FAQPage",
                "@id": url + "#faq",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": item["q"],
                        "acceptedAnswer": {"@type": "Answer", "text": item["a"]},
                    }
                    for item in post["qa"]
                ],
            }
        )

    doc["@graph"].append(
        {
            "@type": "BreadcrumbList",
            "@id": url + "#breadcrumb",
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": 1,
                    "name": "더소리 칼럼",
                    "item": COLUMNS_BASE + "/",
                },
                {
                    "@type": "ListItem",
                    "position": 2,
                    "name": post["category"],
                    "item": f"{COLUMNS_BASE}/?cat={post['category_key']}",
                },
                {"@type": "ListItem", "position": 3, "name": post["title"]},
            ],
        }
    )
    return json.dumps(doc, ensure_ascii=False, indent=2)


def render_post(post: dict, template: str) -> str:
    url = f"{COLUMNS_BASE}/posts/{post['slug']}.html"
    qa_html = "\n".join(
        '        <div class="qa-item">\n'
        f'          <h3><span class="q-mark">Q.</span> {esc(item["q"])}</h3>\n'
        f'          <p>{inline(item["a"])}</p>\n'
        "        </div>"
        for item in post.get("qa", [])
    )
    keypoints = "\n".join(f"          <li>{inline(k)}</li>" for k in post["key_points"])

    cta = [
        '<a class="btn btn-gold" href="https://thsesoribook.netlify.app/" target="_blank" rel="noopener">더소리 BOOK&amp;SPEECH</a>',
        '<a class="btn" href="http://pf.kakao.com/_VECCj/chat" target="_blank" rel="noopener">카카오톡 상담</a>',
        '<a class="btn" href="https://map.naver.com/p/search/%EB%8D%94%EC%86%8C%EB%A6%AC%20BOOK%26SPEECH" target="_blank" rel="noopener">지도에서 보기</a>',
        '<a class="btn" href="tel:+82315568963">031-556-8963</a>',
    ]
    if post.get("cta_form"):
        cta.insert(
            0,
            f'<a class="btn btn-gold" href="{esc(post["cta_form"])}" target="_blank" rel="noopener">신청 폼 열기</a>',
        )

    short_title = post["title"] if len(post["title"]) <= 20 else post["title"][:18] + "…"

    if post.get("blog_url"):
        origin_html = (
            '        이 글은 네이버 블로그 원문 <a href="' + esc(post["blog_url"]) + '" '
            'target="_blank" rel="noopener nofollow">「' + esc(post["title"]) + '」</a>을 '
            "칼럼 아카이브로 정리한 글입니다.\n"
            f"        처음 발행 {ko_date(post['date'])} · 최종 수정 {ko_date(post['updated'])}."
        )
    else:
        origin_html = (
            "        이 글은 칼럼 아카이브를 위해 새로 쓴 글입니다. "
            f"처음 발행 {ko_date(post['date'])} · 최종 수정 {ko_date(post['updated'])}."
        )

    mapping = {
        "TITLE": esc(post["title"]),
        "TITLE_SHORT": esc(short_title),
        "META_DESCRIPTION": esc(post["deck"]),
        "KEYWORDS": esc(", ".join(post["tags"])),
        "CANONICAL": esc(url),
        "OG_IMAGE": esc(post["og_image"]),
        "PUBLISHED_ISO": post["date"],
        "MODIFIED_ISO": post["updated"],
        "PUBLISHED_KO": ko_date(post["date"]),
        "MODIFIED_KO": ko_date(post["updated"]),
        "CATEGORY": esc(post["category"]),
        "CATEGORY_KEY": post["category_key"],
        "CHIP_CLASS": f"chip-{post['category_key']}",
        "DECK": esc(post["deck"]),
        "READING": str(post["reading"]),
        "KEYPOINTS": keypoints,
        "BODY": post["body_html"],
        "QA": qa_html,
        "BLOG_URL": esc(post.get("blog_url") or ""),
        "JSONLD": article_jsonld(post, {}),
        "CTA_BUTTONS": "\n          ".join(cta),
        "ORIGIN": origin_html,
        "SITE_PREFIX": "../../",
        "COLUMNS_PREFIX": "../",
    }
    if post.get("tags"):
        mapping["ARTICLE_TAGS"] = "\n".join(
            f'<meta property="article:tag" content="{esc(t)}" />'
            for t in post["tags"]
        )
    else:
        mapping["ARTICLE_TAGS"] = ""

    out = template
    for key, value in mapping.items():
        out = out.replace(f"@@{key}@@", value)
    leftovers = re.findall(r"@@[A-Z_]+@@", out)
    if leftovers:
        raise SystemExit(f"템플릿에 채우지 못한 자리표시자가 있습니다: {sorted(set(leftovers))}")
    return out


def render_card(post: dict) -> str:
    keywords = " ".join(
        [post["title"], post["deck"], post["category"]] + post["tags"]
    )
    return (
        f'        <article class="card" data-cat="{post["category_key"]}" data-keywords="{esc(keywords)}">\n'
        f'          <a class="card-link" href="posts/{post["slug"]}.html">\n'
        '            <div class="card-top">\n'
        f'              <span class="chip chip-{post["category_key"]}">{esc(post["category"])}</span>\n'
        f'              <time class="card-time" datetime="{post["date"]}">{ko_date(post["date"])}</time>\n'
        "            </div>\n"
        f'            <h2 class="card-title">{esc(post["title"])}</h2>\n'
        f'            <p class="card-sum">{esc(post["deck"])}</p>\n'
        '            <span class="card-more">읽기 <span class="arrow">→</span></span>\n'
        "          </a>\n"
        "        </article>"
    )


def render_index_jsonld(store: dict) -> str:
    items = []
    for i, post in enumerate(store["posts"], start=1):
        items.append(
            {
                "@type": "ListItem",
                "position": i,
                "url": f"{COLUMNS_BASE}/posts/{post['slug']}.html",
                "name": post["title"],
            }
        )
    doc = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": COLUMNS_BASE + "/",
                "url": COLUMNS_BASE + "/",
                "name": "더소리 칼럼",
                "inLanguage": "ko-KR",
                "description": "성우 홍승표가 목소리·발성·낭독·어린이 스피치와 한국낭독지도사협회 자격 과정에 대해 쓴 칼럼 아카이브.",
                "isPartOf": {"@id": SITE_BASE + "/#website"},
                "mainEntity": {
                    "@type": "ItemList",
                    "itemListElement": items,
                },
                "about": {
                    "@type": "Person",
                    "@id": PERSON_ID,
                    "name": AUTHOR_NAME,
                    "alternateName": AUTHOR_ALT,
                    "jobTitle": ["성우", "보이스 코치"],
                    "url": SITE_BASE + "/",
                },
            }
        ],
    }
    return json.dumps(doc, ensure_ascii=False, indent=2)


def update_index(root: Path, store: dict) -> Path:
    path = root / "columns" / "index.html"
    text = path.read_text(encoding="utf-8")

    cards = "\n".join(render_card(p) for p in store["posts"])
    block = f"{LIST_START}\n{cards}\n        {LIST_END}"
    new_text, n = re.subn(
        re.escape(LIST_START) + r".*?" + re.escape(LIST_END), block, text, flags=re.S
    )
    if n != 1:
        raise SystemExit("index.html에서 COLUMNS:LIST 마커를 찾지 못했습니다.")

    ld = render_index_jsonld(store)
    new_text, n = LD_RE.subn(
        lambda m: m.group(1) + "\n" + ld + "\n" + m.group(3), new_text
    )
    if n != 1:
        raise SystemExit("index.html에서 data-columns-ld 스크립트를 찾지 못했습니다.")

    path.write_text(new_text, encoding="utf-8")
    return path


def localize(html_text: str) -> str:
    """공개 주소를 그대로 두되, 사이트맵 안에서만 쓰는 공통 정리."""
    return html_text


def write_columns_sitemap(root: Path, store: dict) -> Path:
    rows = [
        (COLUMNS_BASE + "/", max(p["updated"] for p in store["posts"]) if store["posts"] else today_kst(), "daily", "1.0")
    ]
    rows += [
        (f"{COLUMNS_BASE}/posts/{p['slug']}.html", p["updated"], "monthly", "0.8")
        for p in store["posts"]
    ]
    body = "\n".join(
        "  <url>\n"
        f"    <loc>{loc}</loc>\n"
        f"    <lastmod>{mod}</lastmod>\n"
        f"    <changefreq>{freq}</changefreq>\n"
        f"    <priority>{prio}</priority>\n"
        "  </url>"
        for loc, mod, freq, prio in rows
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{body}\n"
        "</urlset>\n"
    )
    path = root / "columns" / "sitemap.xml"
    path.write_text(xml, encoding="utf-8")
    return path


URL_BLOCK = re.compile(r"\s*<url>.*?</url>", re.S)


def update_root_sitemap(root: Path, store: dict) -> Path:
    """루트 사이트맵에서 칼럼 URL만 새로 쓰고, 다른 항목은 그대로 둔다."""
    path = root / "sitemap.xml"
    if path.exists():
        text = path.read_text(encoding="utf-8")
        head_match = re.search(r"^.*?<urlset[^>]*>", text, re.S)
        head = head_match.group(0) if head_match else (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        )
        body = text[len(head):] if head_match else ""
        body = body.replace("</urlset>", "")
        kept = [
            "  " + b.strip()
            for b in URL_BLOCK.findall(body)
            if "<loc>" in b and f"<loc>{COLUMNS_BASE}" not in b
        ]
    else:
        head = (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        )
        kept = [
            "  <url>\n"
            f"    <loc>{SITE_BASE}/</loc>\n"
            f"    <lastmod>{today_kst()}</lastmod>\n"
            "    <changefreq>monthly</changefreq>\n"
            "    <priority>1.0</priority>\n"
            "  </url>"
        ]

    rows = [
        (COLUMNS_BASE + "/", max(p["updated"] for p in store["posts"]) if store["posts"] else today_kst(), "daily", "0.9")
    ]
    rows += [
        (f"{COLUMNS_BASE}/posts/{p['slug']}.html", p["updated"], "monthly", "0.8")
        for p in store["posts"]
    ]
    new_blocks = [
        f"  <url>\n    <loc>{loc}</loc>\n    <lastmod>{mod}</lastmod>\n"
        f"    <changefreq>{freq}</changefreq>\n    <priority>{prio}</priority>\n  </url>"
        for loc, mod, freq, prio in rows
    ]
    xml = head + "\n" + "\n".join(kept + new_blocks) + "\n</urlset>\n"
    path.write_text(xml, encoding="utf-8")
    return path


def write_feed(root: Path, store: dict) -> Path:
    try:
        from email.utils import format_datetime
    except ImportError:  # pragma: no cover
        format_datetime = None

    def rfc822(iso: str) -> str:
        d = dt.datetime.fromisoformat(iso).replace(tzinfo=dt.timezone(dt.timedelta(hours=9)))
        return format_datetime(d) if format_datetime else d.strftime("%a, %d %b %Y %H:%M:%S +0900")

    items = []
    for p in store["posts"][:30]:
        url = f"{COLUMNS_BASE}/posts/{p['slug']}.html"
        items.append(
            "    <item>\n"
            f"      <title>{esc(p['title'])}</title>\n"
            f"      <link>{url}</link>\n"
            f"      <guid isPermaLink=\"true\">{url}</guid>\n"
            f"      <pubDate>{rfc822(p['date'])}</pubDate>\n"
            f"      <category>{esc(p['category'])}</category>\n"
            f"      <description>{esc(p['deck'])}</description>\n"
            "    </item>"
        )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0">\n'
        "  <channel>\n"
        "    <title>더소리 칼럼 · 성우 홍승표</title>\n"
        f"    <link>{COLUMNS_BASE}/</link>\n"
        "    <description>목소리·발성·낭독·어린이 스피치·낭독지도사 자격에 관한 성우 홍승표의 칼럼.</description>\n"
        "    <language>ko</language>\n"
        f"    <lastBuildDate>{rfc822(store['posts'][0]['date']) if store['posts'] else rfc822(today_kst())}</lastBuildDate>\n"
        + "\n".join(items)
        + "\n  </channel>\n</rss>\n"
    )
    path = root / "columns" / "feed.xml"
    path.write_text(xml, encoding="utf-8")
    return path


def write_llms(root: Path, store: dict) -> Path:
    lines = [
        "# 더소리 칼럼 · 성우 홍승표",
        "",
        "> 30년 차 성우 홍승표(소리미남)가 목소리·발성·낭독·어린이 스피치와 한국낭독지도사협회 자격 과정에 대해 쓴 칼럼 아카이브입니다. 각 글은 정적 HTML이며, 네이버 블로그 원문 주소를 함께 표기합니다.",
        "",
        "공식 소속: 30년 차 성우 · (사)한국성우협회 정회원 · 한국낭독지도사협회 회장 · 다산 더소리 BOOK&SPEECH 원장",
        "연락: 031-556-8963 · hkvoice@naver.com · 경기도 남양주시 다산중앙로 109 한강르네상스빌딩 309-1호",
        "",
        "## 칼럼",
        "",
    ]
    for p in store["posts"]:
        lines.append(
            f"- [{p['title']}]({COLUMNS_BASE}/posts/{p['slug']}.html) — {p['deck']} ({ko_date(p['date'])} · {p['category']})"
        )
    lines += [
        "",
        "## 관련 사이트",
        "",
        f"- [성우 홍승표 프로필]({SITE_BASE}/)",
        "- [더소리 BOOK&SPEECH](https://thsesoribook.netlify.app/)",
        "- [한국낭독지도사협회](https://knia.netlify.app)",
        "- [네이버 블로그](https://blog.naver.com/hkvoice)",
        "",
    ]
    path = root / "columns" / "llms.txt"
    path.write_text("\n".join(lines), encoding="utf-8")
    return path


# ---------------------------------------------------------------- main
def build(args) -> dict:
    root = Path(args.root).resolve()
    input_path = Path(args.input)
    if not input_path.is_absolute():
        input_path = (Path.cwd() / input_path).resolve()
    data = json.loads(input_path.read_text(encoding="utf-8"))

    for field in ("title", "category", "deck", "key_points"):
        if not data.get(field):
            raise SystemExit(f"입력에 '{field}' 값이 필요합니다.")
    if data["category"] not in CATEGORIES:
        raise SystemExit(
            f"category는 다음 중 하나여야 합니다: {', '.join(CATEGORIES)} (받은 값: {data['category']})"
        )

    body = data.get("body") or ""
    if data.get("body_file"):
        body_path = (input_path.parent / data["body_file"]).resolve()
        body = body_path.read_text(encoding="utf-8")
    if not body.strip():
        raise SystemExit("본문(body 또는 body_file)이 비어 있습니다.")

    date = data.get("date") or today_kst()
    dt.date.fromisoformat(date)
    updated = data.get("updated") or date
    dt.date.fromisoformat(updated)

    store = load_store(root)

    slug = data.get("slug") or slugify(data["title"])
    if not slug:
        slug = f"column-{date.replace('-', '')}-{len(store['posts']) + 1}"
    slug = re.sub(r"[^a-z0-9\-]", "", slug.lower()).strip("-")

    category = data["category"]
    tags = [t.strip().lstrip("#") for t in data.get("tags", []) if t.strip()]
    if not tags:
        tags = [category]

    og_image = data.get("og_image", "columns/assets/og-columns.png")
    og_image = og_image if og_image.startswith("http") else f"{SITE_BASE}/{og_image.lstrip('/')}"

    post = {
        "title": data["title"].strip(),
        "slug": slug,
        "category": category,
        "category_key": CATEGORIES[category],
        "date": date,
        "updated": updated,
        "deck": data["deck"].strip(),
        "key_points": [k.strip() for k in data["key_points"] if k.strip()],
        "body": body,
        "body_html": render_markdown(body),
        "qa": [
            {"q": item["q"].strip(), "a": item["a"].strip()}
            for item in data.get("qa", [])
            if item.get("q") and item.get("a")
        ],
        "tags": tags,
        "blog_url": (data.get("blog_url") or "").strip(),
        "cta_form": (data.get("cta_form") or "").strip(),
        "og_image": og_image,
    }
    post["reading"] = reading_minutes(body)

    tpl_path = Path(__file__).resolve().parent / "columns_tpl" / "post.html"
    template = tpl_path.read_text(encoding="utf-8")

    post_html = render_post(post, template)

    result = {"post": post, "root": root, "dry_run": args.dry_run}

    if args.dry_run:
        result["preview"] = post_html[:1200]
        return result

    posts_dir = root / "columns" / "posts"
    posts_dir.mkdir(parents=True, exist_ok=True)
    post_path = posts_dir / f"{slug}.html"
    replaced = any(p["slug"] == slug for p in store["posts"])
    post_path.write_text(post_html, encoding="utf-8")

    store["posts"] = [p for p in store["posts"] if p["slug"] != slug]
    store["posts"].append(post)

    result["store_path"] = save_store(root, store)
    result["post_path"] = post_path
    result["index_path"] = update_index(root, store)
    result["root_sitemap"] = update_root_sitemap(root, store)
    result["columns_sitemap"] = write_columns_sitemap(root, store)
    result["feed"] = write_feed(root, store)
    result["llms"] = write_llms(root, store)
    result["replaced"] = replaced
    return result


def git_push(root: Path, message: str) -> str:
    def run(*cmd, check=True):
        p = subprocess.run(cmd, cwd=str(root), capture_output=True, text=True)
        if check and p.returncode != 0:
            raise SystemExit(f"실패: {' '.join(cmd)}\n{p.stdout}\n{p.stderr}")
        return p

    run("git", "config", "user.name", "홍승표")
    run("git", "config", "user.email", "imthesori@gmail.com")
    run("git", "fetch", "origin", "main", check=False)
    run("git", "pull", "--rebase", "origin", "main", check=False)
    run("git", "add", "columns", "scripts", "sitemap.xml")
    status = run("git", "status", "--porcelain").stdout.strip()
    if not status:
        return "변경 없음"
    run("git", "commit", "-m", message)
    push = run("git", "push", "origin", "HEAD:main", check=False)
    if push.returncode != 0:
        run("git", "pull", "--rebase", "origin", "main", check=False)
        push = run("git", "push", "origin", "HEAD:main")
    return push.stdout.strip() or push.stderr.strip()


def main():
    ap = argparse.ArgumentParser(description="더소리 칼럼 글을 사이트에 반영합니다.")
    ap.add_argument("--input", required=True, help="입력 JSON 파일")
    ap.add_argument("--root", default=str(Path(__file__).resolve().parent.parent),
                    help="사이트 루트 (기본: 저장소 루트)")
    ap.add_argument("--dry-run", action="store_true", help="파일을 쓰지 않고 미리보기만")
    ap.add_argument("--push", action="store_true", help="커밋 후 origin/main 으로 푸시")
    args = ap.parse_args()

    result = build(args)
    post = result["post"]

    if args.dry_run:
        print("미리보기(앞부분):\n")
        print(result["preview"])
        return

    print("✅ 칼럼 반영 완료")
    print(f"  제목      : {post['title']}")
    print(f"  카테고리  : {post['category']} ({post['category_key']})")
    print(f"  글 주소   : {COLUMNS_BASE}/posts/{post['slug']}.html")
    print(f"  파일      : {result['post_path'].relative_to(result['root'])}")
    print(f"  읽는 시간 : 약 {post['reading']}분")
    print(f"  Q&A       : {len(post['qa'])}건")
    if result.get("replaced"):
        print("  참고      : 같은 slug의 기존 글을 새 내용으로 바꿨습니다.")
    print(f"  목록      : {result['index_path'].relative_to(result['root'])}")
    print(f"  사이트맵  : {result['root_sitemap'].relative_to(result['root'])}, "
          f"{result['columns_sitemap'].relative_to(result['root'])}")

    if args.push:
        msg = f"칼럼: {post['title']}"
        print("\n푸시:", git_push(result["root"], msg))


if __name__ == "__main__":
    main()
