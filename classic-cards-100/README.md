# 「고전이 살아나는 목소리」 자체 판매 페이지 (`classic-cards-100/`)

- 배포 주소: https://imthesori-byte.github.io/-/classic-cards-100/
- 소스 저장소: `imthesori-byte/-` (main 브랜치) 의 `classic-cards-100/` 폴더
- 상품: 『고전이 살아나는 목소리 : 인문·문학 고전 단문 연기 카드 100선』 v1 일반판 — A4 107쪽 PDF · **24,000원** (VAT 포함)
- 시리즈: `THE SORI | VOICE ACTING CARDS SERIES 03` — 퍼블릭 도메인 원전 · 직접 새 번역/각색/창작(현대 번역문 0건) · `qr_url` 100개 슬롯 내장(v2 보이스 QR판 예고)

## 파일

| 파일 | 내용 |
|---|---|
| `index.html` | 페이지 전체 (히어로 · 카드 소개 · 미리보기 · 100선 구성 · 지은이 · 주문 · 1:1 코칭 · 시리즈 네비게이션 · FAQ · 푸터 · 약관 모달 · 라이트박스 · JSON-LD) |
| `assets/style.css` | `/speech-cards-100/` 의 스타일을 딥 버건디 테마(딥 버건디 `#4A1C24` × 웜 파피루스 아이보리 `#FAF6EE` × 앤틱 골드 `#B89552` × 딥 에스프레소 `#2B2320`)로 변환 |
| `assets/app.js` | 모바일 메뉴 · 등장 효과 · 라이트박스 · 약관 모달 · 주문서(FormSubmit AJAX + 폴백) · 계좌 복사 |
| `assets/cover.webp` | 대표 썸네일 1304×976 (딥 버건디 배경 + 표지·카드 목업) |
| `assets/preview-01…05.webp` | 미리보기 5장 — `downloads/classic-cards-100/preview-01-cover.png` ~ `preview-05-card-096.png` (1653×2339 → 900px 폭 WebP) |
| `assets/og-image.jpg` | OG 카드 1200×630 |
| `assets/tex-main.webp` `tex-page.webp` | 질감 배경 (딥 버건디 / 파피루스 아이보리) |

판매용 PDF 원본(`documents/classic-monologue-cards-100/고전이_살아나는_목소리_인문고전_단문_연기_카드_100선_v1_일반판.pdf`)은 공개 저장소에 커밋하지 않습니다.

## 미리보기 5장 = PDF 쪽 번호

| 파일 | PDF 쪽 | 내용 |
|---|---|---|
| `preview-01.webp` | p.1 | 표지 |
| `preview-02.webp` | p.2 | 이 책을 펼치며 & 쓰는 법 |
| `preview-03.webp` | p.6 | CARD 001 결단하지 못하는 왕자 · 『햄릿』 |
| `preview-04.webp` | p.66 | CARD 061 그 말을 네가 들었다면 · 『논어』 (고전 원문 + 새 직역 + 30초 상황 대사) |
| `preview-05.webp` | p.101 | CARD 096 진실을 숨긴 자의 밤 · 『주홍글씨』 (1인 2역 · 딥 에스프레소 톤) |

카드 쪽 번호 = 5 + 카드 번호. 100선 목차는 `documents/classic-monologue-cards-100/build/cards_data.py` 에서 뽑은 `work-addhoc/ebook-cards-build/classic_cards.json` 으로 생성합니다(작품명·작가 포함).

## 다시 만들 때 (제작 스크립트 — `work-addhoc/ebook-cards-build/`)

```bash
python3 work-addhoc/ebook-cards-build/render_covers.py   # cover.png(1304×976) · og.png(1200×630) 렌더
python3 work-addhoc/ebook-cards-build/make_assets.py     # WebP/JPG 변환 · 질감 합성
python3 work-addhoc/ebook-cards-build/build_theme.py     # 테마 style.css 변환 (+ 기존 4개 페이지에 시리즈 CSS 추가)
python3 work-addhoc/ebook-cards-build/build_pages.py     # index.html · app.js 생성 (TOC 100장 포함)
python3 work-addhoc/ebook-cards-build/patch_existing.py  # ebook · speech-cards-100 의 시리즈 네비게이션 갱신
```

## 주문서 (FormSubmit)

- 폼 `action`: `https://formsubmit.co/hkvoice@naver.com` · JS 는 `https://formsubmit.co/ajax/hkvoice@naver.com` 로 JSON 전송
- 숨은 필드: `_subject` = `[고전 단문 연기 카드 100선 주문] 고전이 살아나는 목소리 — 인문·문학 고전 단문 연기 카드 100선`, `_template` = `table`, `_captcha` = `false`, `_next` = `https://imthesori-byte.github.io/-/classic-cards-100/?sent=1#order`, `_honey`(스팸 방지)
- 전송 실패 시: 화면에 정리된 주문서 + `주문서 복사` / `메일로 보내기`(mailto:hkvoice@naver.com) / `문자로 보내기`(sms:01052748963) 폴백
- **처음 한 번은** `hkvoice@naver.com` 으로 오는 FormSubmit 인증 메일의 링크를 눌러야 실제 전달이 시작됩니다. (기존 `/speech-cards-100/` 에서 인증을 마쳤다면 같은 주소라 그대로 동작합니다.)

## 입금 계좌 (공개 안내)

- **카카오뱅크 3333-05-9247477 · 예금주 홍승표 · 24,000원**
- 주문 흐름: ① 계좌로 24,000원 입금 → ② 주문서 제출(입금자명이 다르면 입력) → ③ 입금 확인 후 24시간 이내 이메일로 PDF 발송.

## 약관 — 원전·저작권 조항

- 이용약관 제8조(저작권과 이용 범위)에 “원전은 저작재산권 보호기간(사망 후 70년)이 끝난 퍼블릭 도메인 고전이며, 이를 새로 번역·각색·창작한 대본과 편집물의 저작권은 홍승표에게 있습니다.” 항목이 추가되어 있습니다.

## 아직 비어 있는 것

- 카드결제: 토스페이먼츠 링크페이 연동 준비 중 (비활성 배지로만 표시).
- 통신판매업 신고번호: `신고 진행 중 (남양주시청)`.
- v2 보이스 QR판: 별도 준비 중 — v1 일반판에는 QR 코드가 없습니다.
- 가격 확정: 24,000원 (기존 100선 시리즈와 동일 기준 — 사용자 최종 확인 항목).
