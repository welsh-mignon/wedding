"""배경음악을 모바일용으로 압축 (96kbps) → assets/audio/bgm.mp3
사용법: python tools/encode_bgm.py [원본.mp3]   (기본: 음원1.mp3)
필요: pip install imageio-ffmpeg
"""
import subprocess, sys
from pathlib import Path
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
src = ROOT / (sys.argv[1] if len(sys.argv) > 1 else "음원1.mp3")
dst = ROOT / "assets" / "audio" / "bgm.mp3"
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y", "-i", str(src),
                "-vn", "-map_metadata", "-1", "-ac", "2", "-ar", "44100", "-b:a", "96k", str(dst)], check=True)
print(dst, dst.stat().st_size // 1024, "KB")
