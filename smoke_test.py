"""Render and decode all eight presets using only generated assets."""
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import imageio_ffmpeg as ff
import numpy as np
from PIL import Image, ImageDraw

from render import COLORS, ROOT


def check(path, frames):
    it = ff.read_frames(str(path))
    meta = next(it)
    assert meta["size"] == (640, 360) and meta["fps"] == 30
    samples = [np.frombuffer(x, dtype=np.uint8).mean() for x in it]
    assert len(samples) == frames, (len(samples), frames)
    assert max(samples) - min(samples) > 1


def render(path, *args):
    subprocess.run([sys.executable, str(ROOT/"render.py"), "--height", "360",
                    "--out", str(path), *args], check=True)


with TemporaryDirectory() as folder:
    base = Path(folder)
    for style in COLORS:
        path = base/(style+".mp4")
        render(path, "--style", style, "--title", style.upper(), "--duration", "1")
        check(path, 69)
    logo = Image.new("RGBA", (240, 160))
    ImageDraw.Draw(logo).regular_polygon((120, 80, 76), 5, fill="#ffcc44")
    logo.save(base/"example.png")
    render(base/"custom.mp4", "--logo", str(base/"example.png"), "--video", str(path),
           "--style", "slash", "--duration", "1")
    check(base/"custom.mp4", 69)
    print("OK: eight styles, custom PNG and video.")
