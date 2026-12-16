"""Render an original logo reveal, or use your own transparent PNG and video."""
import argparse
from pathlib import Path

import imageio_ffmpeg as ff
import moderngl as gl
import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont, ImageOps
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parent
COLORS = dict(cross="22dfc6", hive="ffe23c", slash="ffea40", spiral="84d6ff",
              petals="ffbd26", wing="32f995", jaw="ff3346", claws="ff8746")
VERTEX = """#version 330
void main(){
    vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(2.*pos-1.,0.,1.);
}"""


def badge(path, color):
    if path:
        im = Image.open(path).convert("RGBA")
        low, high = im.getchannel("A").getextrema()
        if low >= 128 or high < 128:
            raise ValueError("Logo needs a visible shape and a transparent background.")
    else:
        im = Image.new("RGBA", (800, 800))
        draw = ImageDraw.Draw(im)
        draw.polygon([(400, 36), (746, 653), (572, 653), (400, 337),
                      (230, 653), (54, 653)], fill=color)
        draw.polygon([(400, 454), (515, 666), (400, 751), (285, 666)], fill=color)
    im = ImageOps.contain(im.crop(im.getchannel("A").getbbox()), (662, 662),
                          method=Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (768, 768))
    canvas.paste(im, ((768-im.width)//2, (768-im.height)//2))
    pixels = np.asarray(canvas)
    mask = pixels[:, :, 3] >= 128
    if not mask.any():
        raise ValueError("Logo silhouette is empty after scaling.")
    sdf = (distance_transform_edt(~mask) - distance_transform_edt(mask)) / 768
    return sdf.astype("f4"), pixels[:, :, :3].copy()


def label(size, text, font):
    im = Image.new("RGBA", size)
    if text:
        draw = ImageDraw.Draw(im)
        w, h = size
        px = round(h*.068)
        while px > 9:
            face = ImageFont.truetype(str(font), px) if font else ImageFont.load_default(size=px)
            if draw.textlength(text, font=face) < w*.86:
                break
            px -= 2
        draw.text((w//2, round(h*.765)), text, font=face, fill="white", anchor="mt")
    return np.asarray(im)


def render(args):
    size = (args.height*16//9, args.height)
    color = ImageColor.getrgb("#"+(args.color or COLORS[args.style]).lstrip("#"))
    if len(color) != 3:
        raise ValueError("Use an RGB hex color, e.g. FF8746.")
    if args.hold < .4 or args.duration < .65:
        raise ValueError("Use hold >= 0.4 and duration >= 0.65 (seconds).")
    if args.out.exists():
        raise FileExistsError(f"Choose a new --out path. File exists: {args.out}")
    sdf, pigment = badge(args.logo, color)
    ctx = gl.create_standalone_context(require=330)
    shader = (ROOT/"transition.frag").read_text(encoding="utf-8")
    program = ctx.program(vertex_shader=VERTEX, fragment_shader=shader)
    quad = ctx.vertex_array(program, [])
    fb = ctx.simple_framebuffer(size, components=4)
    fb.use()
    textures = []

    def attach(name, a):
        shape = (a.shape[1], a.shape[0])
        tex = ctx.texture(shape, 1 if a.ndim == 2 else a.shape[2], a.tobytes(),
                          dtype="f4" if a.ndim == 2 else "f1", alignment=1)
        tex.repeat_x = tex.repeat_y = False
        tex.use(len(textures))
        program[name].value = len(textures)
        textures.append(tex)
        return tex

    attach("logo0", sdf)
    attach("logo1", pigment)
    attach("type1", label(size, args.title, args.font))
    reel = attach("reel", np.zeros((size[1], size[0], 3), dtype="u1"))
    delay = round(.2 * args.fps)
    cut = delay + round(args.hold * args.fps)
    for name, value in dict(style=list(COLORS).index(args.style),
                            accent=tuple(v/255 for v in color), resolution=size,
                            land=delay/args.fps, hold=(cut-delay)/args.fps,
                            demo=not bool(args.video)).items():
        program[name].value = value
    reader = None
    if args.video:
        w, h = size
        filters = f"fps={args.fps},scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h}"
        reader = ff.read_frames(str(args.video.resolve()), output_params=["-vf", filters])
        next(reader)  # stream metadata
    args.out.parent.mkdir(parents=True, exist_ok=True)
    writer = ff.write_frames(str(args.out.resolve()), size, fps=args.fps,
                             codec="libx264", quality=None, macro_block_size=1,
                             output_params=["-crf", "16", "-preset", "veryfast", "-movflags", "+faststart"])
    raw = None
    try:
        writer.send(None)
        for j in range(cut + round(args.duration*args.fps)):
            if reader and j >= cut:
                frame = next(reader, None)
                if frame is None:
                    if raw is None:
                        raise ValueError("The video contains no decodable frames.")
                    if (j-cut)/args.fps >= .60:
                        break
                    frame = raw
                raw = frame
                if (j-cut)/args.fps >= .61:
                    writer.send(raw)
                    continue
                reel.write(raw)
            program["clock"].value = j/args.fps
            quad.render(mode=gl.TRIANGLES, vertices=3)
            writer.send(fb.read(components=3, alignment=1))
    finally:
        writer.close()
        if reader:
            reader.close()
        ctx.release()
    if not args.out.is_file() or not args.out.stat().st_size:
        raise RuntimeError("No output. Check FFmpeg messages.")
    print(args.out)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--logo", type=Path)
    p.add_argument("--video", type=Path)
    p.add_argument("--title", default="")
    p.add_argument("--font", type=Path)
    p.add_argument("--style", choices=COLORS, default="spiral")
    p.add_argument("--color", help="Hex accent, for example 22DFC6")
    p.add_argument("--height", choices=[360, 720, 1080], type=int, default=720)
    p.add_argument("--fps", choices=[24, 25, 30, 50, 60], type=int, default=30)
    p.add_argument("--hold", type=float, default=1.1)
    p.add_argument("--duration", type=float, default=1.8)
    p.add_argument("--out", type=Path, default=Path("reveal.mp4"))
    render(p.parse_args())
