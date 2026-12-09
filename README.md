# 홍승표 — 개인 홈페이지 1차 디자인 시안

성우 · 보이스 코치 · 로컬문화크리에이터 홍승표 님의 개인 포트폴리오 사이트 **디자인 초안**입니다.
외부 배포 없이 로컬에서 확인하도록 만들었고, 시 원고 등 앞으로 보강할 자료를 쉽게 넣을 수 있게 구성했습니다.

## 보는 방법

```bash
cd documents/hongseungpyo-site
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

`index.html`을 파일로 바로 열어도 되지만, 목소리 샘플·폰트가 정확히 불러와지도록 로컬 서버를 권합니다.

## 구성

```
index.html          전체 페이지 (Hero · 프로필 · 방송 작품 · 강의 · 시 · FAQ · 문의)
style.css           디자인 전체 (색·타이포·레이아웃·반응형)
app.js              헤더·모바일 메뉴·섹션 등장 효과·작품 탭 필터·목소리 플레이어
robots.txt          검색엔진·AI 크롤러(GPTBot·PerplexityBot·Google-Extended 등) 허용 + Sitemap
sitemap.xml         사이트맵 (https://imthesori-byte.github.io/-/)
assets/
  portrait-hero.webp         Hero 프로필 (데스크톱)
  portrait-hero-mobile.webp  Hero 프로필 (모바일 전용 크롭)
  portrait-booth.webp        프로필 섹션의 녹음 부스 사진
  g-*.webp                   강의 섹션 갤러리 (부스·교실·콘솔·마이크·믹서·팝필터·나무 간판)
  voice-sample.mp3           실제 육성 48초 (쇼츠 「낭독할 때 목이 금방 잠기시죠?」에서 추출)
  fonts/                     Noto Serif KR 5종 + Pretendard 가변 폰트 (로컬 내장)
  og-cover.jpg               SNS·메신저 공유 미리보기 (1200×630)
screenshots/        데스크톱·모바일 검수 스크린샷
```

## 검색·AI 검색(GEO) 설정

- `<head>`에 `Person` · `EducationalOrganization/LocalBusiness(더소리 BOOK&SPEECH)` · `Organization(한국낭독지도사협회)` · `Service(성우 녹음)` · `WebSite` · `FAQPage`를 `@graph` 하나로 묶은 JSON-LD를 넣었습니다.
- JSON-LD의 FAQ 문답은 페이지 `#faq` 섹션의 실제 문장을 그대로 옮겨 만들었습니다(`documents/seo-tools/build_jsonld.py`로 생성). 본문을 고치면 `python3 documents/seo-tools/build_jsonld.py documents/hongseungpyo-site/index.html`로 다시 뽑고, `check_seo.py`로 검사해 주세요.
- `og-cover.jpg`는 `documents/seo-tools/make_og_cover.py`로 만듭니다.
- `canonical` · `og:*` · `twitter:*`는 모두 `https://imthesori-byte.github.io/-/` 절대 주소 기준입니다.
- 수정 뒤에는 `?v=YYYYMMDD-N`으로 캐시 버전을 올려 확인합니다.

## 디자인 기준

| 항목 | 값 |
|---|---|
| 잉크 차콜 | `#12151C` (기본 배경) |
| 한지 미색 | `#FAF7F2` / `#F3ECE0` |
| 샴페인 골드 | `#C59B5F` |
| 딥 버건디 | `#6B2230` (시 섹션 라벨) |
| 제목 | Noto Serif KR 300–500 |
| 본문 | Pretendard |
| 섹션 폭 | 최대 1240px, 넉넉한 여백 |

## 앞으로 채울 것

### 1) 시 작품 넣기

`index.html`의 `poem-grid` 안에서 `article.poem` 하나를 복사해 아래처럼 바꾸면 됩니다.
(`is-pending` 클래스를 빼면 '수록 예정' 표시가 사라집니다.)

```html
<article class="poem reveal">
  <p class="poem-no">Ⅰ</p>
  <p class="poem-state">2026</p>
  <h3 class="poem-title">시 제목</h3>
  <p class="poem-excerpt">첫 두 줄을 여기에.</p>
  <p class="poem-audio">
    <span class="eq"><i></i><i></i><i></i><i></i></span>
    <audio controls src="assets/poem-01.mp3"></audio>
  </p>
</article>
```

낭독 음성이 준비되면 `assets/`에 mp3를 넣고 위처럼 연결하면 됩니다.
(지금은 음성 재생 대신 '낭독 음성 준비 중' 문구가 들어 있습니다.)

### 2) 목소리 샘플 바꾸기

`assets/voice-sample.mp3`를 같은 이름으로 교체하면 플레이어의 파형 길이가 자동으로 맞춰지지 않습니다.
파형 모양은 `app.js`의 `PEAKS` 배열에서 그리므로, 새 음성에 맞춰 파형을 다시 뽑아 주세요.
(48초 원본은 `downloads/shorts-voice-tip-real-20261128.mp4`의 오디오 트랙입니다.)

### 3) 작품 추가

`works-grid`에 `article.work`를 한 줄 추가하고 `data-cat`에 `ani` / `game` / `tv` / `book` / `film` 중 하나를 넣으면 탭 필터에 자동으로 걸립니다.
탭 옆 숫자는 직접 적어 둔 값이므로 함께 고쳐 주세요.

## 확인한 것

- 데스크톱 1440×900, 1920×1080, 1280×800, 태블릿 1024×768·768×1024, 모바일 390×844에서 가로 넘침 없음
- 작품 탭 필터(전체 24 / 애니 9 / 게임 6 / 방송·내레이션 4 / 오디오북 1 / 특촬·외화 4) 동작
- 목소리 플레이어 재생·일시정지·구간 이동(클릭/드래그/키보드) 동작, 실제 음성 48.05초 로드 확인
- 모바일 메뉴 열기/닫기, 섹션 이동 확인
- 콘솔 에러 없음
