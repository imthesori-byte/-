# 더소리 칼럼 — 칼럼 아카이브 게시판

성우 홍승표 님의 네이버 블로그·교육 칼럼을 **AI 검색이 인용할 수 있는 정적 HTML**로 모아 두는 게시판입니다.
공개 주소: <https://imthesori-byte.github.io/-/columns/>

## 구조

```
columns/
  index.html                목록 (분류 탭 · 검색)  ← 스크립트가 카드 목록을 다시 씀
  posts/{slug}.html          개별 글 (결론 요약 · 본문 · Q&A · 소속 · 신청 링크 · JSON-LD)
  assets/columns.css         디자인 (웜 아이보리 · 버건디 · 골드)
  assets/columns.js          탭·검색
  assets/og-columns.png      공유·OG 대표 이미지 (1200×630)
  data/columns.json          글 목록 데이터 (스크립트가 관리, 직접 고치지 않음)
  drafts/                    각 글의 원본 입력(JSON + 본문 마크다운)
  feed.xml · sitemap.xml · llms.txt   스크립트가 자동 생성
scripts/
  add_column.py              글 한 편 추가/갱신 (이 문서의 핵심)
  columns_tpl/post.html      개별 글 템플릿
  make_og.py                 OG 이미지 재생성
```

## 글 한 편 추가하기

1. `columns/drafts/YYYY-MM-DD-슬러그.json` 파일을 만든다.

```json
{
  "title": "글 제목",
  "slug": "english-slug",
  "category": "더소리 보이스·어린이",
  "date": "2026-12-10",
  "updated": "2026-12-10",
  "deck": "한 줄 요약(부제) — 검색 결과와 OG 설명에 쓰입니다.",
  "key_points": ["결론 1", "결론 2", "결론 3"],
  "body_file": "2026-12-10-슬러그.body.md",
  "qa": [{ "q": "질문", "a": "답변" }],
  "blog_url": "https://blog.naver.com/hkvoice/…",
  "cta_form": "https://docs.google.com/forms/…",
  "tags": ["태그1", "태그2"],
  "og_image": "columns/assets/og-columns.png"
}
```

2. 같은 폴더에 본문 마크다운(`body_file`)을 쓴다.
   `## 소제목` / `### 소제목` / 문단 / `- 목록` / `1. 목록` / `> 인용` / `| 표 |` / `**굵게**` / `[링크](주소)` / `<table>` 같은 원시 HTML 블록.

3. 실행한다.

```bash
python3 scripts/add_column.py --input columns/drafts/2026-12-10-슬러그.json
# 미리보기만:  --dry-run
# 커밋·푸시까지: --push
```

한 번에 처리되는 일:

1. `columns/posts/{slug}.html` 생성 (Article + FAQPage + BreadcrumbList JSON-LD, OG 메타 포함)
2. `columns/index.html` 카드 목록·ItemList JSON-LD 갱신
3. `sitemap.xml`(루트, 다른 항목은 보존하고 칼럼 URL만 교체) · `columns/sitemap.xml` 갱신
4. `columns/feed.xml`, `columns/llms.txt`, `columns/data/columns.json` 갱신

같은 `slug`로 다시 실행하면 기존 글을 새 내용으로 바꿉니다(중복 생성 없음).

## 분류

| JSON 값 | 탭 키 | 탭 이름 |
|---|---|---|
| `더소리 보이스·어린이` | `voice` | 더소리 보이스·어린이 |
| `한국낭독지도사협회` | `knia` | 한국낭독지도사협회 |
| `로컬·행사` | `local` | 로컬·행사 |

## 매일 블로그 발행(오전 10:30)과 연결

블로그 발행이 끝나면 그 글의 **제목·카테고리·핵심요약·본문·Q&A·네이버 URL·태그**만 위 JSON으로 넘기고 스크립트를 실행하면 게시판 반영까지 끝납니다.
`--push`를 쓰면 GitHub Pages(`main` 브랜치 루트)에 바로 배포되고, 1~2분 뒤 공개 주소에 나타납니다.

## 지켜야 할 것

- **확인된 사실만** 씁니다. 수치·일정·자격 등록번호는 확인된 값만, 모르는 값은 비우고 묻습니다.
- 원문(네이버 블로그) 주소를 `blog_url`에 넣습니다. 글 하단과 JSON-LD `isBasedOn`에 표기됩니다.
- `og_image`는 사이트 루트 기준 상대경로 또는 절대 URL. 기본값은 `columns/assets/og-columns.png`.
- `columns/index.html`의 `<!-- COLUMNS:LIST:START -->` ~ `<!-- COLUMNS:LIST:END -->` 사이와
  `data-columns-ld="1"` 스크립트 내용은 스크립트가 관리합니다. 직접 고치면 다음 실행에서 덮어써집니다.
- 루트 `sitemap.xml`은 다른 배포가 통째로 바꿔 놓을 수 있습니다. 그럴 때는 스크립트를 다시 실행하면
  칼럼 URL이 다시 병합됩니다(멱등).

## 디자인 기준

| 항목 | 값 |
|---|---|
| 종이(배경) | `#FAF7F2` / `#F3ECE0` |
| 잉크 | `#1C1A17` |
| 버건디 | `#6B2230` |
| 골드 | `#C59B5F` / `#A87C3F` |
| 제목 | Noto Serif KR 400–500 |
| 본문 | Pretendard 17px / 1.9 |
