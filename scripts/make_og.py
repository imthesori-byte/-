#!/usr/bin/env python3
"""칼럼 게시판 대표 이미지(OG 카드, 1200×630)를 만든다.
   python3 scripts/make_og.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "columns" / "assets" / "og-columns.png"
FONT_DIR = Path("/workspace/fonts")

W, H = 1200, 630
BG = (250, 247, 242)
INK = (28, 26, 23)
BURG = (107, 34, 48)
GOLD = (197, 155, 95)
GOLD_D = (168, 124, 63)
MUTE = (125, 118, 108)
SOFT = (76, 71, 65)

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)

serif_b = str(FONT_DIR / "NanumMyeongjo-Bold.ttf")
serif_r = str(FONT_DIR / "NanumMyeongjo-Regular.ttf")
sans_b = str(FONT_DIR / "NanumGothic-Bold.ttf")
sans_r = str(FONT_DIR / "NanumGothic-Regular.ttf")

f_mark = ImageFont.truetype(serif_b, 92)
f_sub = ImageFont.truetype(serif_r, 34)
f_small = ImageFont.truetype(sans_r, 24)
f_tag = ImageFont.truetype(sans_b, 22)

d.rectangle([42, 42, W - 42, H - 42], outline=(226, 215, 197), width=2)
d.rectangle([58, 58, W - 58, H - 58], outline=GOLD, width=1)

d.text((96, 104), "THE SORI  ·  COLUMN ARCHIVE", font=f_tag, fill=GOLD_D)
d.text((92, 158), "더소리 칼럼", font=f_mark, fill=BURG)
d.line([96, 286, 300, 286], fill=GOLD, width=3)

d.text((96, 318), "목소리와 낭독에 관한 기록", font=f_sub, fill=INK)
d.text((96, 374), "성우 홍승표의 발성·낭독·어린이 스피치·낭독지도사 칼럼", font=f_small, fill=SOFT)

d.text((96, 452), "30년 차 성우  ·  (사)한국성우협회 정회원", font=f_small, fill=MUTE)
d.text((96, 488), "한국낭독지도사협회 회장  ·  다산 더소리 BOOK&SPEECH 원장", font=f_small, fill=MUTE)
d.text((96, 538), "imthesori-byte.github.io/-/columns", font=f_small, fill=GOLD_D)

cx, cy = 985, 300
d.polygon([(cx, cy - 46), (cx + 34, cy), (cx, cy + 46), (cx - 34, cy)], outline=GOLD, width=2)
d.line([cx, cy - 96, cx, cy - 62], fill=GOLD, width=2)
d.line([cx, cy + 62, cx, cy + 96], fill=GOLD, width=2)

OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT, optimize=True)
print(f"saved {OUT}")
