# 『소심한 성우의 말하기 수업』 자체 판매 페이지 (`ebook/`)

- 배포 주소: https://imthesori-byte.github.io/-/ebook/
- 소스 저장소: `imthesori-byte/-` (main 브랜치) 의 `ebook/` 폴더
- 이 폴더는 `documents/hongseungpyo-site/ebook/` 원본 사본과 같은 내용입니다.

## 파일

| 파일 | 내용 |
|---|---|
| `index.html` | 페이지 전체 (히어로 · 책 소개 · 미리보기 · 목차 · 지은이 · 주문 · 1:1 코칭 · FAQ · 푸터 · 약관 모달 · 라이트박스 · JSON-LD) |
| `assets/style.css` | B안 디자인 토큰(딥 버건디 `#5C1F26` × 크림 `#F8F4EC` × 딥 차콜 `#23201D` × 골드 `#C8A97E`), 반응형 |
| `assets/app.js` | 모바일 메뉴 · 등장 효과 · 라이트박스 · 약관 모달 · 주문서(FormSubmit AJAX + 폴백) |
| `assets/cover.webp` | 대표 표지 — `documents/ebook-speech-comm/kmong-package-12pt/01-main-thumbnail-2x.png` (1304×976) |
| `assets/detail-01.webp` `detail-02.webp` | 크몽 상세이미지 1·2 그대로 (860px 폭) |
| `assets/detail-03.webp` | 상세이미지 3의 **자체 판매용 판본** — 크몽 전용 문구 4곳을 자체 판매 흐름으로 바꿔 다시 렌더 (`documents/ebook-speech-comm/ebook-page-build/detail-03-self.html`) |
| `assets/preview-01…06.webp` | 미리보기 6장 — `kmong-package-12pt/preview/01~06.png` |
| `assets/og-image.jpg` | OG 카드 1200×630 — `ebook-page-build/render_self_assets.py` 로 생성 |
| `assets/tex-page.webp` `tex-burgundy.webp` | PDF B안의 종이·버건디 질감 (섹션 배경) |

## 다시 만들 때 (제작 스크립트)

```bash
# 상세이미지 3(자체 판매판) + OG 이미지 다시 렌더
python3 documents/ebook-speech-comm/ebook-page-build/render_self_assets.py
# detail-03-self.png(860×2484) → webp quality 82 로 변환해 양쪽 assets/detail-03.webp 에 둔다
python3 -c "from PIL import Image; Image.open('documents/ebook-speech-comm/ebook-page-build/detail-03-self.png').convert('RGB').save('work-addhoc/ebook-site/ebook/assets/detail-03.webp','WEBP',quality=82,method=6)"
cp work-addhoc/ebook-site/ebook/assets/detail-03.webp documents/hongseungpyo-site/ebook/assets/detail-03.webp
# (그 밖의 webp 변환은 PIL 로 kmong-package-12pt 원본에서 변환)

# 로컬 QA (Playwright: 이미지·라이트박스·약관 모달·주문서 성공/폴백 모의·모바일)
python3 documents/ebook-speech-comm/ebook-page-build/test_page.py work-addhoc/ebook-site ebook-screenshots
```

## 주문서 (FormSubmit)

- 폼 `action`: `https://formsubmit.co/hkvoice@naver.com` · JS 는 `https://formsubmit.co/ajax/hkvoice@naver.com` 로 JSON 전송
- 숨은 필드: `_subject` = `[전자책 주문] 소심한 성우의 말하기 수업`, `_template` = `table`, `_captcha` = `false`, `_next` = `https://imthesori-byte.github.io/-/ebook/?sent=1#order`, `_honey`(스팸 방지)
- 전달 필드: 상품, 성함, 연락처, 이메일, 입금자명, 문의메모, 동의 + `_replyto`(구매자 이메일)
- 전송 실패 시: 화면에 정리된 주문서 + `주문서 복사` / `메일로 보내기`(mailto) / `문자로 보내기`(sms) 폴백
- **처음 한 번은** `hkvoice@naver.com` 으로 오는 FormSubmit 인증 메일의 링크를 눌러야 실제 전달이 시작된다.

## 입금 계좌 (공개 안내 · 2026-12-29 확정)

- **카카오뱅크 3333-05-9247477 · 예금주 홍승표 · 14,000원** — 사용자가 공개 웹페이지 노출을 고지받고 직접 선택한 계좌.
- 표시 위치: `index.html` 의 `#order` · `.pay-box` 안 `.acct-box`(은행·계좌번호·예금주·금액·`계좌 복사` 버튼) 와 `hero-note`, 주문 lede, 3단계 안내, `.form-note`, FAQ(화면·JSON-LD `FAQPage`), 약관 제5·6조, 개인정보처리방침 목적, `detail-03.webp` 하단 문구.
- 주문 흐름: **① 계좌로 14,000원 입금 → ② 주문서 제출(입금자명이 다르면 입력) → ③ 입금 확인 후 24시간 이내 이메일로 PDF 발송.** "입금 계좌를 개별 안내" 문구는 남기지 않는다.
- `assets/app.js`: `ACCOUNT_NUMBER`(복사 값 `3333-05-9247477`) · `ACCOUNT_LABEL`. `[data-copy-account]` 버튼이 클립보드 복사 후 토스트(`.acct-toast`, 주문 접수 카드에서는 `.result-toast`)를 띄운다. 주문서 성공 카드에도 `계좌번호 복사` 버튼이 생긴다.
- 계좌번호를 바꿀 때는 `index.html` 전체의 `3333-05-9247477` · `카카오뱅크` 와 `app.js` 의 두 상수, `detail-03-self.html` 하단 문구를 함께 고치고 `detail-03.webp` 를 다시 렌더한다.

## 아직 비어 있는 것 (확정 정보가 들어오면 반영)

- 카드결제: 토스페이먼츠 링크페이 연동 준비 중 (비활성 배지로만 표시 — 작동하는 척하는 버튼 없음).
- 통신판매업 신고번호: `신고 진행 중 (남양주시청)` — 번호가 나오면 `index.html` 푸터·약관 3곳(문구 검색: `통신판매업 신고`)을 갱신.
- 가격: `14,000원` — `index.html` 의 `14,000` 과 JSON-LD `"price": "14000"` 을 함께 바꿀 것.
