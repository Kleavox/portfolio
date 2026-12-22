#!/usr/bin/env python3
"""Compose the social preview cards, the touch icon and the board pictures.

Every project in app/src/data/content.json gets og/<slug>.png, the home
page gets og/default.png, and app/public/apple-touch-icon.png is the favicon's
mark on paper. The text, the colours and the fonts are the site's
own: the copy is read from content.json, the colours are the light theme's
tokens in global.css, and the faces are the self-hosted variable fonts.

A project with a 3D board also shows its render. Capturing it is manual,
because a headless WebGL render in CI is a whole dependency tree for one
image that changes only when the board does:

    1. serve the site in the light theme and open /work/<slug>/
    2. scroll until the walkthrough mounts and the board is whole
    3. hide the chrome, so only the canvas and its glow remain:
         document.querySelectorAll(
           'header.sticky, svg, ul.pointer-events-none, div.pointer-events-none'
         ).forEach(e => { e.style.display = 'none' })
    4. move the pointer off the board, screenshot the viewport, save it
    5. pass the file to this script

    python scripts/build-og.py deltat32=<shot.png>

The same shot also becomes the home page's picture, work/<slug>-light.webp.
Take it again in the dark theme and pass it as <slug>@dark=<shot.png> for
work/<slug>-dark.webp.

A project with a board and no shot is skipped, so its last card stays.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "app" / "public"
OUT = PUBLIC / "og"
PICTURES = PUBLIC / "work"
CONTENT = ROOT / "app" / "src" / "data" / "content.json"
CSS = ROOT / "app" / "src" / "styles" / "global.css"
FONTS = ROOT / "app" / "node_modules" / "@fontsource-variable"
SANS = FONTS / "bricolage-grotesque" / "files" / "bricolage-grotesque-latin-opsz-normal.woff2"
SERIF = FONTS / "source-serif-4" / "files" / "source-serif-4-latin-opsz-normal.woff2"

CARD = (1200, 630)
MARGIN = 72


def tokens(scheme: int) -> dict[str, tuple[int, int, int]]:
    css = CSS.read_text(encoding="utf-8")
    pairs = re.findall(r"--color-([a-z-]+):\s*light-dark\(#([0-9a-f]{6}),\s*#([0-9a-f]{6})\)", css, re.I)
    return {
        pair[0]: tuple(int(pair[1 + scheme][i : i + 2], 16) for i in (0, 2, 4)) for pair in pairs
    }


COLOR = tokens(0)
DARK = tokens(1)


def font(path: Path, size: int, weight: int) -> ImageFont.FreeTypeFont:
    face = ImageFont.truetype(str(path), size)
    axes = {axis["name"]: axis for axis in face.get_variation_axes()}
    values = []
    for name, axis in axes.items():
        wanted = weight if name == b"Weight" else size * 0.75
        values.append(max(axis["minimum"], min(axis["maximum"], wanted)))
    face.set_variation_by_axes(values)
    return face


def wrap(text: str, face: ImageFont.FreeTypeFont, width: int) -> list[str]:
    lines: list[str] = []
    for word in text.split():
        if lines and face.getlength(f"{lines[-1]} {word}") <= width:
            lines[-1] = f"{lines[-1]} {word}"
        else:
            lines.append(word)
    return lines


def tracked(draw: ImageDraw.ImageDraw, at, text: str, face, fill, tracking: float) -> None:
    x, y = at
    for char in text:
        draw.text((x, y), char, font=face, fill=fill)
        x += face.getlength(char) + tracking


def mark_image(size: int) -> Image.Image:
    """The favicon's mark (app/public/favicon.svg) on a clear ground, drawn at
    four times the size and scaled down, because ImageDraw does not smooth."""
    scale = 4
    unit = size * scale / 32
    layer = Image.new("RGBA", (size * scale, size * scale), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    trace = [(8 * unit, 24 * unit), (18 * unit, 24 * unit), (24 * unit, 18 * unit), (24 * unit, 8 * unit)]
    draw.line(trace, fill=COLOR["accent"], width=round(4 * unit), joint="curve")
    for cx, cy in ((8, 24), (24, 8)):
        outer, inner = 5.5 * unit, 2 * unit
        draw.ellipse((cx * unit - outer, cy * unit - outer, cx * unit + outer, cy * unit + outer), fill=COLOR["ink"])
        draw.ellipse((cx * unit - inner, cy * unit - inner, cx * unit + inner, cy * unit + inner), fill=COLOR["paper"])
    return layer.resize((size, size), Image.LANCZOS)


def mark(card: Image.Image, x: int, y: int, size: int) -> None:
    image = mark_image(size)
    card.paste(image, (x, y), image)


def touch_icon() -> Image.Image:
    icon = Image.new("RGB", (180, 180), COLOR["paper"])
    mark(icon, 18, 18, 144)
    return icon


def board_bbox(image: Image.Image, ground: tuple[int, int, int] = COLOR["paper"]) -> tuple[int, int, int, int]:
    """Find the board on the paper.

    The glow behind it differs from the paper by a few levels only, so a pixel
    that differs by more than 40 on any channel belongs to the board or its
    shadow; the fallback keeps this honest if a render breaks that.
    """
    diff = ImageChops.difference(image, Image.new("RGB", image.size, ground))
    box = diff.point(lambda v: 255 if v > 40 else 0).getbbox()
    if box is None or (box[2] - box[0]) < 80 or (box[3] - box[1]) < 80:
        width, height = image.size
        return (width // 6, height // 8, width * 5 // 6, height * 7 // 8)
    pad = 24
    return (
        max(0, box[0] - pad),
        max(0, box[1] - pad),
        min(image.width, box[2] + pad),
        min(image.height, box[3] + pad),
    )


def place_board(card: Image.Image, shot: Path, plate: tuple[int, int]) -> None:
    source = Image.open(shot).convert("RGB")
    cropped = source.crop(board_bbox(source))
    scale = min(plate[0] / cropped.width, plate[1] / cropped.height)
    board = cropped.resize((round(cropped.width * scale), round(cropped.height * scale)), Image.LANCZOS)
    feather = Image.new("L", board.size, 255)
    edge = ImageDraw.Draw(feather)
    fade = 40
    for step in range(fade):
        edge.rectangle(
            (step, step, board.width - 1 - step, board.height - 1 - step),
            outline=int(255 * step / fade),
        )
    x = CARD[0] - MARGIN + 24 - plate[0] + (plate[0] - board.width) // 2
    card.paste(board, (x, (CARD[1] - board.height) // 2), feather)


def picture(shot: Path, ground: tuple[int, int, int]) -> Image.Image:
    """The board at 3:2 for the home page, centred on what board_bbox finds."""
    source = Image.open(shot).convert("RGB")
    left, top, right, bottom = board_bbox(source, ground)
    width = max(right - left, (bottom - top) * 3 / 2) * 1.22
    height = width * 2 / 3
    cx, cy = (left + right) / 2, (top + bottom) / 2
    box = (round(cx - width / 2), round(cy - height / 2), round(cx + width / 2), round(cy + height / 2))
    framed = Image.new("RGB", (box[2] - box[0], box[3] - box[1]), ground)
    framed.paste(source, (-box[0], -box[1]))
    return framed.resize((1200, 800), Image.LANCZOS)


def facts(draw, x: int, y: int, rows: list[tuple[str, str]], width: int) -> None:
    label = font(SANS, 20, 600)
    value = font(SERIF, 24, 400)
    for name, text in rows:
        draw.text((x, y + 3), name, font=label, fill=COLOR["quiet"])
        for line in wrap(text, value, width - 130):
            draw.text((x + 130, y), line, font=value, fill=COLOR["muted"])
            y += 34
        y += 8


def lede(project: dict) -> str:
    text = project.get("description") or project["summary"]
    return re.split(r"(?<=\.)\s+(?=[A-Z])", text, maxsplit=1)[0]


def project_card(project: dict, owner: str, shot: Path | None) -> Image.Image:
    card = Image.new("RGB", CARD, COLOR["paper"])
    if shot:
        place_board(card, shot, (560, 520))
    draw = ImageDraw.Draw(card)
    width = 480 if shot else 860

    mark(card, MARGIN, 64, 40)
    draw.text((MARGIN + 56, 70), owner, font=font(SANS, 24, 600), fill=COLOR["ink"])

    title = font(SANS, 88, 800)
    tracked(draw, (MARGIN - 4, 150), project["name"], title, COLOR["ink"], -0.035 * 88)

    y = 274
    body = font(SERIF, 30, 400)
    for line in wrap(lede(project), body, width)[:4]:
        draw.text((MARGIN, y), line, font=body, fill=COLOR["ink"])
        y += 42

    y += 22
    draw.line((MARGIN, y, MARGIN + 96, y), fill=COLOR["accent"], width=3)
    rows = [("Status", project.get("status", ""))]
    if project.get("stack"):
        rows.append(("Stack", project["stack"]))
    facts(draw, MARGIN, y + 26, [row for row in rows if row[1]], width)
    return card


def default_card(profile: dict) -> Image.Image:
    card = Image.new("RGB", CARD, COLOR["paper"])
    draw = ImageDraw.Draw(card)
    mark(card, MARGIN, 64, 56)
    name = font(SANS, 136, 800)
    tracked(draw, (MARGIN - 6, 190), profile["name"], name, COLOR["ink"], -0.045 * 136)
    y = 372
    headline = font(SANS, 40, 600)
    for line in wrap(profile["headline"], headline, 860):
        draw.text((MARGIN, y), line, font=headline, fill=COLOR["ink"])
        y += 52
    draw.line((MARGIN, y + 30, MARGIN + 96, y + 30), fill=COLOR["accent"], width=3)
    return card


def main() -> int:
    shots: dict[str, Path] = {}
    dark: dict[str, Path] = {}
    for argument in sys.argv[1:]:
        if "=" not in argument:
            print(f"expected slug=path or slug@dark=path, got {argument!r}", file=sys.stderr)
            return 2
        slug, path = argument.split("=", 1)
        if slug.endswith("@dark"):
            dark[slug.removesuffix("@dark")] = Path(path)
        else:
            shots[slug] = Path(path)

    content = json.loads(CONTENT.read_text(encoding="utf-8"))
    projects = {project["slug"]: project for project in content["projects"]}
    for slug, shot in [*shots.items(), *dark.items()]:
        if slug not in projects:
            print(f"no project named {slug!r} in content.json", file=sys.stderr)
            return 1
        if not shot.exists():
            print(f"missing {shot}", file=sys.stderr)
            return 1

    OUT.mkdir(parents=True, exist_ok=True)
    owner = content["profile"]["name"]
    for slug, project in projects.items():
        if project.get("model") and slug not in shots:
            print(f"skipped {slug}: it has a board, pass {slug}=<shot.png>")
            continue
        project_card(project, owner, shots.get(slug)).save(OUT / f"{slug}.png", optimize=True)
        print(f"wrote {OUT / (slug + '.png')}")

    default_card(content["profile"]).save(OUT / "default.png", optimize=True)
    print(f"wrote {OUT / 'default.png'}")
    touch_icon().save(PUBLIC / "apple-touch-icon.png", optimize=True)
    print(f"wrote {PUBLIC / 'apple-touch-icon.png'}")

    PICTURES.mkdir(parents=True, exist_ok=True)
    for scheme, given, ground in (("light", shots, COLOR["paper"]), ("dark", dark, DARK["paper"])):
        for slug, shot in given.items():
            target = PICTURES / f"{slug}-{scheme}.webp"
            picture(shot, ground).save(target, quality=82, method=6)
            print(f"wrote {target}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
