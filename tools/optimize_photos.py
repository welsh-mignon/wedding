"""프로젝트 폴더의 원본 사진(*.jpg)을 파일명 순으로 정렬해 웹용으로 압축한다.

결과물
- assets/photos/01.jpg ...  (긴 변 1600px, JPEG q82)
- assets/photos/thumb/01.jpg ... (긴 변 480px, 커버/OG용 작은 버전)
- js/photos.js  (갤러리 순서·원본 파일명·가로 여부)
- assets/cover.jpg (파일명에 '포스터'가 들어간 사진 → 표지 전용, 갤러리에서는 제외)

사진을 추가/교체하면 이 스크립트만 다시 실행하면 된다:  python tools/optimize_photos.py
"""
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "photos"
THUMB = OUT / "thumb"
LONG, THUMB_LONG, Q = 1600, 480, 82

OUT.mkdir(parents=True, exist_ok=True)
THUMB.mkdir(parents=True, exist_ok=True)
for old in list(OUT.glob("*.jpg")) + list(THUMB.glob("*.jpg")):
    old.unlink()

COVER_KEY = "포스터"
jpgs = sorted((p for p in ROOT.iterdir() if p.suffix.lower() in (".jpg", ".jpeg")), key=lambda p: p.name)
for src in (p for p in jpgs if COVER_KEY in p.name):
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    im.thumbnail((1200, 1600), Image.LANCZOS)
    im.save(ROOT / "assets" / "cover.jpg", "JPEG", quality=88, optimize=True, progressive=True)
    print(f"cover.jpg <- {src.name} {im.size}")
srcs = [p for p in jpgs if COVER_KEY not in p.name]
photos = []
for i, src in enumerate(srcs, 1):
    name = f"{i:02d}.jpg"
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    w, h = im.size
    big = im.copy(); big.thumbnail((LONG, LONG), Image.LANCZOS)
    big.save(OUT / name, "JPEG", quality=Q, optimize=True, progressive=True)
    small = im.copy(); small.thumbnail((THUMB_LONG, THUMB_LONG), Image.LANCZOS)
    small.save(THUMB / name, "JPEG", quality=Q, optimize=True, progressive=True)
    photos.append({"src": f"assets/photos/{name}", "orig": src.name, "w": big.size[0], "h": big.size[1], "landscape": w > h})
    print(f"{name} <- {src.name} {big.size} {(OUT / name).stat().st_size // 1024}KB")

(ROOT / "js").mkdir(exist_ok=True)
(ROOT / "js" / "photos.js").write_text(
    "// tools/optimize_photos.py 가 자동 생성하는 파일입니다. 직접 수정하지 마세요.\n"
    "window.PHOTOS = " + json.dumps(photos, ensure_ascii=False, indent=2) + ";\n",
    encoding="utf-8",
)
print(len(photos), "photos")
