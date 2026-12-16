"""Render a great-circle flight or the season finale to an MP4."""
import argparse
import json
from pathlib import Path

import imageio_ffmpeg as ff
import moderngl
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from render import VERTEX

ROOT = Path(__file__).resolve().parent


def vector(lon, lat):
    if not (-180 <= lon <= 180 and -90 <= lat <= 90):
        raise ValueError("Expected longitude [-180,180], latitude [-90,90]")
    x, y = np.radians([lon, lat])
    return np.array([np.cos(y)*np.sin(x), np.sin(y), np.cos(y)*np.cos(x)])


def caption(size, title, font):
    im = Image.new("RGBA", size)
    if title:
        w, h = size
        draw = ImageDraw.Draw(im)
        for px in range(round(h*.084), 5, -1):
            face = ImageFont.truetype(str(font), px) if font else ImageFont.load_default(size=px)
            if draw.textlength(title, font=face) <= w*.44:
                break
        draw.text((w*.055, h*.5), title, font=face, fill="white", anchor="lm")
    return im


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--start", nargs=2, type=float, metavar=("LON", "LAT"), default=[121.474, 31.23])
    parser.add_argument("--end", nargs=2, type=float, metavar=("LON", "LAT"), default=[6.983, 50.938])
    parser.add_argument("--title", default="")
    parser.add_argument("--font", type=Path)
    parser.add_argument("--finale", action="store_true", help="Pull back and light up tour locations")
    parser.add_argument("--tour", type=Path, default=ROOT/"tour.json", help="Locations for --finale")
    parser.add_argument("--height", type=int, default=720, choices=[360, 540, 720, 1080, 1440, 2160])
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--seconds", type=float)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    seconds = args.seconds if args.seconds is not None else (4.32 if args.finale else 2.85)
    if args.fps < 1 or not np.isfinite(seconds) or seconds*args.fps < 2:
        parser.error("Use positive fps and at least two frames")
    points = []
    if args.finale:
        if args.title:
            parser.error("--title is for flights only")
        stops = json.loads(args.tour.read_text(encoding="utf-8-sig"))
        if not 1 <= len(stops) <= 64:
            parser.error("Expected 1 to 64 stops")
        points = [tuple(vector(s["lon"], s["lat"])) for s in sorted(stops, key=lambda s: -s["lon"])]
    elif np.linalg.norm(vector(*args.start) + vector(*args.end)) < .0001:
        parser.error("For opposite points, split the flight at an intermediate city")

    size = (args.height*16//9, args.height)
    ctx = moderngl.create_standalone_context(require=330)
    program = ctx.program(vertex_shader=VERTEX, fragment_shader=(ROOT/"globe.frag").read_text("utf8"))
    quad = ctx.vertex_array(program, [])
    fb = ctx.simple_framebuffer(size, components=4)
    fb.use()
    textures = []
    for name, filename, mode in [("day", "daymap.jpg", "RGB"), ("night", "nightmap.jpg", "RGB"),
                                  ("cloud", "clouds.jpg", "L"), ("caption", None, "RGBA")]:
        if filename:
            with Image.open(ROOT/"assets"/"earth"/filename) as source:
                im = source.convert(mode)
        else:
            im = caption(size, args.title, args.font)
        tex = ctx.texture(im.size, len(mode), im.tobytes(), alignment=1)
        tex.repeat_x = name != "caption"
        tex.repeat_y = False
        tex.build_mipmaps()
        tex.use(len(textures))
        program[name].value = len(textures)
        textures.append(tex)

    program["origin"].value = tuple(args.start)
    program["destination"].value = tuple(args.end)
    program["resolution"].value = size
    program["hasTitle"].value = float(bool(args.title))
    program["count"].value = len(points)
    program["locations"].value = points + [(0., 0., 1.)]*(64-len(points))
    out = args.out or Path("finale.mp4" if args.finale else "flight.mp4")
    out.parent.mkdir(parents=True, exist_ok=True)
    frames = round(seconds*args.fps)
    writer = ff.write_frames(str(out.resolve()), size, fps=args.fps, codec="libx264",
                             quality=None, macro_block_size=1,
                             output_params=["-crf", "16", "-preset", "veryfast", "-movflags", "+faststart"])
    try:
        writer.send(None)
        for index in range(frames):
            program["travel"].value = index/(frames-1)
            program["clock"].value = index/args.fps
            quad.render(vertices=3)
            writer.send(fb.read(components=3, alignment=1))
    finally:
        writer.close()
        ctx.release()
    print(out.resolve())


if __name__ == "__main__":
    main()
