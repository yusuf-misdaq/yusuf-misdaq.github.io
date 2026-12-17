#!/usr/bin/env python3
"""Cut out the people on the inspirations wall, as if with scissors by a slightly drunk hand.

For every wall entry with a picture, the person is found (rembg), then the cut line is drawn around them:
sometimes neat and close, sometimes wandering off and taking a bit of the background with it, in straight-ish
scissor strokes. Each person always gets the same cut (it is seeded by their name), so it doesn't change
between builds. The cut-outs go to media/cut/, and the copy of content/inspirations.json that gets published
points at them (the CMS copy in the repo is left alone). Anything that fails just keeps the original picture.

Run by the publish workflow:  python3 tools/cutout.py
"""
import hashlib, json, os, re, sys, zlib

VERSION = 'v2'
SRC = 'content/inspirations.json'
OUT = 'media/cut'
CACHE = os.path.expanduser('~/.cutcache')   # outside the site, so it is never published


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-') or 'person'


def cut(path, name, session, trim=0):
    import numpy as np, cv2
    try:
        import pillow_jxl  # noqa: F401  (JPEG XL in disguise)
    except Exception:
        pass
    from PIL import Image
    from rembg import remove
    im = Image.open(path).convert('RGB')
    if trim:   # trim the bottom off first (e.g. feet), as a percentage of the height
        im = im.crop((0, 0, im.width, max(1, round(im.height * (1 - min(90, float(trim)) / 100)))))
    im.thumbnail((1100, 1100))
    rgb = np.array(im)
    h, w = rgb.shape[:2]
    # when a picture has been trimmed, keep everything down to the trim line even where the finder was unsure
    # (e.g. a guitar held across the lap), so the cut takes in what's held, not just the person
    mask = np.array(remove(im, only_mask=True, session=session)) > (40 if trim else 128)
    # keep the person (the biggest pieces), drop stray specks
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), 8)
    if n <= 1:
        return None
    big = st[1:, cv2.CC_STAT_AREA].max()
    keep = np.zeros_like(mask)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= big * 0.04:
            keep |= lab == i
    m8 = keep.astype(np.uint8)
    # signed distance from the edge of the person: positive outside, negative inside
    sdf = cv2.distanceTransform(1 - m8, cv2.DIST_L2, 5) - cv2.distanceTransform(m8, cv2.DIST_L2, 5)
    rnd = np.random.default_rng(zlib.crc32(name.lower().encode()))
    q = rnd.random()
    s = max(h, w) / 900.0
    if q < 0.3:   amp, bias, eps = 2.5, 1.5, 1.4     # neat, close to the edge
    elif q < 0.75: amp, bias, eps = 16.0, 7.0, 3.2   # a bit loose here and there
    else:         amp, bias, eps = 36.0, 20.0, 6.5   # wandering off, taking background with it
    amp, bias, eps = amp * s, bias * s, eps * s

    def field(step):
        g = rnd.standard_normal((max(2, h // step + 2), max(2, w // step + 2))).astype(np.float32)
        f = cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        return f / (np.abs(f).max() + 1e-6)

    wobble = field(110) + 0.35 * field(34)
    wobble = np.where(wobble > 0, wobble, wobble * 0.35)   # it strays outwards more than it nicks the person
    inside = (sdf < bias + amp * wobble).astype(np.uint8)
    cs, _ = cv2.findContours(inside, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not cs:
        return None
    k = 4
    canvas = np.zeros((h * k, w * k), np.uint8)
    area = max(cv2.contourArea(c) for c in cs)
    for c in cs:
        if cv2.contourArea(c) < area * 0.04:
            continue
        poly = cv2.approxPolyDP(c, eps, True)   # scissor strokes: short straight runs
        cv2.fillPoly(canvas, [(poly.astype(np.int32) * k + k // 2)], 255, lineType=cv2.LINE_AA)
    alpha = cv2.resize(canvas, (w, h), interpolation=cv2.INTER_AREA)
    ys, xs = np.where(alpha > 8)
    pad = 6
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(h, ys.max() + pad), max(0, xs.min() - pad), min(w, xs.max() + pad)
    rgba = np.dstack([rgb, alpha])[y0:y1, x0:x1]
    out = Image.fromarray(rgba, 'RGBA')
    out.thumbnail((800, 800), Image.LANCZOS)   # plenty for the wall, even zoomed in; keeps each one small
    return out


def main():
    if not os.path.exists(SRC):
        return
    data = json.load(open(SRC, encoding='utf-8'))
    items = data.get('items', []) if isinstance(data, dict) else data
    todo = [x for x in items if isinstance(x, dict) and x.get('image') and not x.get('hidden') and not x.get('noCut')]
    if '--need' in sys.argv:
        print('true' if todo else 'false')
        return
    if not todo:
        print('cut-outs: no pictures yet')
        return
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(CACHE, exist_ok=True)
    session = None
    made = 0
    for x in todo:
        src = x['image'].lstrip('/')
        if not os.path.exists(src):
            continue
        trim = x.get('trimBottom') or 0
        key = hashlib.sha1(open(src, 'rb').read() + (VERSION + x.get('name', '') + str(trim)).encode()).hexdigest()[:16]
        dest = f"{OUT}/{slug(x.get('name', ''))}-{key}.webp"
        cached = f'{CACHE}/{key}.webp'
        try:
            if not os.path.exists(cached):
                if session is None:
                    from rembg import new_session
                    session = new_session('u2net')
                img = cut(src, x.get('name', ''), session, trim)
                if img is None:
                    continue
                img.save(cached, 'WEBP', quality=84, method=5)
            with open(cached, 'rb') as a, open(dest, 'wb') as b:
                b.write(a.read())
            x['image'] = dest
            made += 1
        except Exception as e:
            print('cut-out skipped for', x.get('name'), '-', e)
    json.dump(data, open(SRC, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(f'cut-outs: {made} of {len(todo)}')


if __name__ == '__main__':
    main()
