"""Draws every icon and splash image of the Android and iOS apps.

    python scripts/app-icons.py        (needs Pillow)

The largest complete logo file is 400 px and the App Store wants 1024, so the
mark is redrawn here from the original's measured geometry and colours instead
of being enlarged. Coordinates are those of the 400 x 400 original.
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

WEB = Path(__file__).resolve().parent.parent
RES = WEB / 'android/app/src/main/res'
IOS = WEB / 'ios/App/App/Assets.xcassets'
WHITE = (255, 255, 255, 255)
LINE = (231, 234, 238, 255)
C, R = 200, 188  # centre and radius of the navy disc
BACKGROUND = [(0.0, (11, 37, 69)), (0.55, (19, 49, 92)), (1.0, (11, 87, 97))]
CORE = [(0.0, (33, 222, 172)), (1.0, (21, 195, 154))]
CORE_R, DOT_R, DOTS = 31, 13.6, [(128, 74.5), (343.2, 199.5), (248, 228)]
RX, RY, STROKE = 143.5, 56, 10


def gradient(size, stops):
    """Top-left to bottom-right gradient filling a square."""
    ramp = Image.new('RGB', (1024, 1))
    for i in range(1024):
        t = i / 1023
        for (t0, a), (t1, b) in zip(stops, stops[1:]):
            if t <= t1:
                k = (t - t0) / (t1 - t0)
                ramp.putpixel((i, 0), tuple(round(x + (y - x) * k) for x, y in zip(a, b)))
                break
    # Each output pixel (x, y) reads the ramp at (x + y) / 2.
    k = 1023 / (2 * max(size - 1, 1))
    return ramp.transform((size, size), Image.Transform.AFFINE, (k, k, 0, 0, 0, 0)).convert('RGBA')


def disc(size, box):
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).ellipse(box, fill=255)
    return mask


def atom(size, scale):
    """The mark without its disc, centred, `scale` output px per original px."""
    ss = 4
    n, k = size * ss, scale * ss
    out = Image.new('RGBA', (n, n), (255, 255, 255, 0))
    mid = n / 2
    for angle in (0, 60, 120):
        ring = Image.new('L', (n, n), 0)
        d = ImageDraw.Draw(ring)
        a, b = (RX + STROKE / 2) * k, (RY + STROKE / 2) * k
        d.ellipse((mid - a, mid - b, mid + a, mid + b), fill=255)
        a, b = (RX - STROKE / 2) * k, (RY - STROKE / 2) * k
        d.ellipse((mid - a, mid - b, mid + a, mid + b), fill=0)
        out.paste(LINE, (0, 0), ring.rotate(angle, Image.Resampling.BICUBIC))
    r = round(CORE_R * k)
    core = gradient(2 * r, CORE)
    out.paste(core, (round(mid) - r, round(mid) - r), disc(2 * r, (0, 0, 2 * r - 1, 2 * r - 1)))
    d = ImageDraw.Draw(out)
    for x, y in DOTS:
        x, y, r = mid + (x - C) * k, mid + (y - C) * k, DOT_R * k
        d.ellipse((x - r, y - r, x + r, y + r), fill=WHITE)
    return out.resize((size, size), Image.Resampling.LANCZOS)


def square_icon(size):
    icon = gradient(size, BACKGROUND)
    icon.alpha_composite(atom(size, size / (2 * R)))
    return icon


def round_logo(size):
    big = disc(size * 4, (0, 0, size * 4 - 1, size * 4 - 1)).resize((size, size), Image.Resampling.LANCZOS)
    logo = square_icon(size)
    logo.putalpha(big)
    return logo


def on_canvas(width, height, logo, color=(255, 255, 255, 255)):
    canvas = Image.new('RGBA', (width, height), color)
    canvas.alpha_composite(round_logo(logo), ((width - logo) // 2, (height - logo) // 2))
    return canvas


def save(image, path, opaque=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    (image.convert('RGB') if opaque else image).save(path, optimize=True)


def main():
    # iOS: one 1024 px icon (no transparency allowed) and one splash image.
    save(square_icon(1024), IOS / 'AppIcon.appiconset/AppIcon-512@2x.png', opaque=True)
    splash = on_canvas(2732, 2732, 380)
    for name in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'):
        save(splash, IOS / 'Splash.imageset' / name, opaque=True)

    # Android: the launcher crops a 108 dp square to its own shape and only the
    # middle 66 dp is guaranteed visible, so the mark spans 60 dp of it.
    for density, dp in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
        folder = RES / f'mipmap-{density}'
        layer = round(108 * dp)
        save(gradient(layer, BACKGROUND), folder / 'ic_launcher_background.png', opaque=True)
        save(atom(layer, 60 * dp / 315), folder / 'ic_launcher_foreground.png')
        save(round_logo(round(48 * dp)), folder / 'ic_launcher.png')
        save(round_logo(round(48 * dp)), folder / 'ic_launcher_round.png')
    # Splash icon on Android 12+: 288 dp canvas of which a 192 dp circle shows.
    save(on_canvas(1152, 1152, 480, (255, 255, 255, 0)), RES / 'drawable-xxxhdpi/splash_icon.png')
    for path in sorted(RES.glob('drawable*/splash.png')):
        width, height = Image.open(path).size
        save(on_canvas(width, height, round(min(width, height) * 0.27)), path, opaque=True)


if __name__ == '__main__':
    main()
