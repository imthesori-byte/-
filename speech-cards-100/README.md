# 「새해·행사 즉시 스피치 카드 100선」 자체 판매 페이지 (`speech-cards-100/`)

- 배포 주소: https://imthesori-byte.github.io/-/speech-cards-100/
- 소스 저장소: `imthesori-byte/-` (main 브랜치) 의 `speech-cards-100/` 폴더
- 이 폴더는 `documents/hongseungpyo-site/speech-cards-100/` 원본 사본과 같은 내용입니다.
- 상품: 『새해·행사 즉시 스피치 카드 100선』 v1 일반판 — A4 106쪽 PDF · **24,000원** (VAT 포함)

## 파일

| 파일 | 내용 |
|---|---|
| `index.html` | 페이지 전체 (히어로 · 카드 소개 · 미리보기 · 100선 구성 · 지은이 · 주문 · 1:1 코칭 · 함께 보는 책 · FAQ · 푸터 · 약관 모달 · 라이트박스 · JSON-LD) |
| `assets/style.css` | `/ebook/` B안 디자인 토큰을 그대로 잇고, 100선 아코디언 · 상품 정보 카드 · 함께 보는 책 카드를 더함 |
| `assets/app.js` | 모바일 메뉴 · 등장 효과 · 라이트박스 · 약관 모달 · 주문서(FormSubmit AJAX + 폴백) · 계좌 복사 |
| `assets/cover.webp` | 히어로 대표 이미지 — `documents/speech-cards-100/kmong-package/01-main-thumbnail.png` (1304×976 → WebP 78KB) |
| `assets/detail-01.webp` `detail-02.webp` | 크몽 상세이미지 1·2를 웹용 WebP로 변환 (860px 폭) |
| `assets/detail-03.webp` | 상세이미지 3의 **자체 판매용 판본** — 크몽 전용 문구 3곳(전달 방법·환불 안내·하단 CTA)을 자체 판매(계좌이체 → 이메일 발송) 흐름으로 바꿔 다시 렌더 (`work-addhoc/speech-cards-build/detail-03-self.html`) |
| `assets/preview-01…06.webp` | 미리보기 6장 — `kmong-package/preview/01~06.png` (1653×2339 → 900px 폭 WebP) |
| `assets/og-image.jpg` | OG 카드 1200×630 — `work-addhoc/speech-cards-build/render_self_assets.py` 로 생성 |
| `assets/tex-page.webp` `tex-burgundy.webp` | PDF B안의 종이·버건디 질감 (섹션 배경) |

크몽 패키지 원본(`documents/speech-cards-100/kmong-package/`)은 건드리지 않았습니다.

## 다시 만들 때 (제작 스크립트 — `work-addhoc/speech-cards-build/`)

```bash
# 상세이미지 3(자체 판매판) + OG 이미지 다시 렌더
python3 work-addhoc/speech-cards-build/render_self_assets.py
# WebP/JPG 변환 (cover · detail-01~03 · preview-01~06 · og-image.jpg · 질감)
python3 work-addhoc/speech-cards-build/make_assets.py
# 100선 카테고리 아코디언 조각 생성 → index.html 의 .toc-cats 블록에 반영
python3 work-addhoc/speech-cards-build/build_toc_fragment.py
# 로컬 QA (Playwright)
python3 work-addhoc/speech-cards-build/test_page.py work-addhoc/ebook-site speech-cards-screenshots
```

## 주문서 (FormSubmit)

- 폼 `action`: `https://formsubmit.co/hkvoice@naver.com` · JS 는 `https://formsubmit.co/ajax/hkvoice@naver.com` 로 JSON 전송
- 숨은 필드: `_subject` = `[스피치 카드 100선 주문] 새해·행사 즉시 스피치 카드 100선`, `_template` = `table`, `_captcha` = `false`, `_next` = `https://imthesori-byte.github.io/-/speech-cards-100/?sent=1#order`, `_honey`(스팸 방지)
- 전달 필드: 상품, 성함, 연락처, 이메일, 입금자명, 문의메모, 동의 + `_replyto`(구매자 이메일)
- 전송 실패 시: 화면에 정리된 주문서 + `주문서 복사` / `메일로 보내기`(mailto:hkvoice@naver.com) / `문자로 보내기`(sms:01052748963) 폴백
- **처음 한 번은** `hkvoice@naver.com` 으로 오는 FormSubmit 인증 메일의 링크를 눌러야 실제 전달이 시작됩니다.

## 입금 계좌 (공개 안내 · 2026-12-29 확정)

- **카카오뱅크 3333-05-9247477 · 예금주 홍승표 · 24,000원** — 사용자가 공개 웹페이지 노출을 고지받고 직접 선택한 계좌.
- 표시 위치: `index.html` 의 `#order` · `.pay-box` 안 `.acct-box`(은행·계좌번호·예금주·금액·`계좌 복사` 버튼) 와 `hero-note`, 주문 lede, 3단계 안내, `.form-note`, FAQ(화면·JSON-LD `FAQPage`), 약관 제5·6조, 개인정보처리방침 목적, `detail-03.webp` 하단 문구.
- 주문 흐름: **① 계좌로 24,000원 입금 → ② 주문서 제출(입금자명이 다르면 입력) → ③ 입금 확인 후 24시간 이내 이메일로 PDF 발송.**
- `assets/app.js`: `ACCOUNT_NUMBER`(복사 값 `3333-05-9247477`) · `ACCOUNT_LABEL`. `[data-copy-account]` 버튼이 클립보드 복사 후 토스트(`.acct-toast`, 주문 접수 카드에서는 `.result-toast`)를 띄운다. 주문서 성공 카드에도 `계좌번호 복사` 버튼이 생긴다.

## 아직 비어 있는 것 (확정 정보가 들어오면 반영)

- 카드결제: 토스페이먼츠 링크페이 연동 준비 중 (비활성 배지로만 표시 — 작동하는 척하는 버튼 없음).
- 통신판매업 신고번호: `신고 진행 중 (남양주시청)` — 번호가 나오면 `index.html` 푸터·약관 3곳(문구 검색: `통신판매업 신고`)을 갱신.
- v2 보이스 QR판: 별도 준비 중 — 출시 일정·구성이 확정되면 상품 정보 카드(`.spec-note`)·FAQ 3번·`detail-03.webp` 를 갱신.
- 가격·계좌를 바꿀 때는 `index.html` 전체의 `24,000` · `3333-05-9247477` · `카카오뱅크` 와 `app.js` 의 두 상수, `detail-03-self.html` 문구를 함께 고치고 다시 렌더한다.
