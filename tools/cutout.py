"""tools/raw/ 의 생성 원본(Gemini) → 배경 제거 · 워터마크 제거 · 웹용 압축 → assets/deco/

- 레이스(검은 배경): 밝기로 알파를 뽑아 레이스 구멍까지 투명하게
- 데이지(검은 배경): rembg(AI 배경 제거)
- 종이: 가운데를 잘라 상하좌우 거울 이어붙이기 → 이음매 없는 타일
사용법: python tools/cutout.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "tools" / "raw"
OUT = ROOT / "assets" / "deco"
OUT.mkdir(parents=True, exist_ok=True)


def load(name):
    im = Image.open(RAW / f"{name}.png").convert("RGB")
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    # 우하단 Gemini 표시(✦) 영역을 배경색으로 덮기
    s = int(min(w, h) * 0.18)
    a[h - s:, w - s:] = np.median(a[h - s:h - s // 2, w - s:w - s // 2].reshape(-1, 3), axis=0) if name in ("paper", "env_bg") else 0
    return a


def save_rgba(arr, name, max_side, pad=4):
    alpha = arr[..., 3]
    ys, xs = np.where(alpha > 8)
    arr = arr[max(ys.min() - pad, 0):ys.max() + pad, max(xs.min() - pad, 0):xs.max() + pad]
    im = Image.fromarray(arr.astype(np.uint8), "RGBA")
    im.thumbnail((max_side, max_side), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", "WEBP", quality=86, method=6)
    print(name, im.size, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")
    return im


def lace(name, max_side):
    a = load(name)
    lum = a.max(axis=2)
    alpha = np.clip((lum - 48) / (160 - 48), 0, 1)
    if name == "lace_strip":  # 리본 띠가 있는 줄만 남기기
        rows = np.where(alpha.mean(axis=1) > 0.2)[0]
        keep = np.zeros_like(alpha); keep[rows.min():rows.max() + 1] = 1
        alpha *= keep
    rgb = np.clip(a / np.maximum(alpha[..., None], 1e-3), 0, 255)  # 검은 배경 섞임 제거
    rgb = rgb * 0.97 + np.array([200, 222, 240]) * 0.03            # 아주 살짝 하늘빛 보정
    rgba = np.dstack([rgb, alpha * 255])
    return save_rgba(rgba, name, max_side)


def daisy(name, max_side, split=False):
    from rembg import remove, new_session
    a = load(name)
    im = Image.fromarray(a.astype(np.uint8))
    out = remove(im, session=new_session("isnet-general-use"), alpha_matting=True,
                 alpha_matting_foreground_threshold=240, alpha_matting_background_threshold=20)
    arr = np.asarray(out).astype(np.float32)
    # 가장자리의 검은 테두리 기운 줄이기
    arr[..., :3] = np.clip(arr[..., :3] * 1.03 + 4, 0, 255)
    if not split:
        return save_rgba(arr, name, max_side)
    lab, n = ndimage.label(arr[..., 3] > 40)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    k = 0
    objs = ndimage.find_objects(lab)
    for i, sz in enumerate(sizes, 1):
        if sz < 400:
            continue
        sl = objs[i - 1]
        piece = arr[sl].copy()
        piece[..., 3] *= (lab[sl] == i)
        save_rgba(piece, f"petal{k}", max_side)
        k += 1


def paper():
    a = load("paper")
    h, w = a.shape[:2]
    c = a[int(h * .15):int(h * .75), int(w * .15):int(w * .75)]
    tile = np.vstack([np.hstack([c, c[:, ::-1]]), np.hstack([c[::-1], c[::-1, ::-1]])])
    im = Image.fromarray(tile.astype(np.uint8)).resize((512, 512), Image.LANCZOS)
    im.save(OUT / "paper.jpg", "JPEG", quality=84, optimize=True, progressive=True)
    print("paper", im.size, (OUT / "paper.jpg").stat().st_size // 1024, "KB")


def organza():
    """오간자 원단: 큰 주름은 빼고 고운 결(직조)만 남긴 반투명 하늘색 타일 — 음영은 SVG에서 모양별로 입힘"""
    a = load("organza")[:760, :760]
    lum = a.mean(axis=2)
    weave = lum - ndimage.gaussian_filter(lum, 12)
    n = np.clip(0.5 + weave / (np.percentile(np.abs(weave), 99) * 2), 0, 1)
    sky = np.array([190, 222, 246], np.float32)
    rgb = np.clip(sky * (0.94 + 0.12 * n[..., None]), 0, 255)
    alpha = (0.34 + 0.22 * n) * 255
    tile = np.dstack([rgb, alpha])
    tile = np.vstack([np.hstack([tile, tile[:, ::-1]]), np.hstack([tile[::-1], tile[::-1, ::-1]])])
    im = Image.fromarray(tile.astype(np.uint8), "RGBA").resize((512, 512), Image.LANCZOS)
    im.save(OUT / "organza.webp", "WEBP", quality=88, method=6)
    print("organza", im.size, (OUT / "organza.webp").stat().st_size // 1024, "KB")


def env_bg():
    a = load("env_bg")
    h, w = a.shape[:2]
    im = Image.fromarray(a[: int(h * .93), : int(w * .96)].astype(np.uint8))
    im.thumbnail((900, 1600), Image.LANCZOS)
    im.save(OUT / "env_bg.jpg", "JPEG", quality=80, optimize=True, progressive=True)
    print("env_bg", im.size, (OUT / "env_bg.jpg").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    import sys
    only = sys.argv[1:]
    if only:
        for f in only:
            {"petals": lambda: daisy("daisy_petals", 90, split=True), "paper": paper, "env_bg": env_bg, "organza": organza}[f]()
        raise SystemExit
    daisy("daisy_sprig", 700)
    daisy("daisy_head", 240)
    daisy("daisy_petals", 90, split=True)
    paper()
    env_bg()
    organza()
