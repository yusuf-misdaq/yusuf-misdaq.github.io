#!/usr/bin/env python3
"""Shrink newly uploaded pictures that are bigger than the site needs.

Given a list of new files (one path per line), any picture over ~450 KB or wider/taller than 1800 px is
turned the right way up, resized to fit 1800 px, stripped of camera data and re-saved in the same format
(same name, so the CMS entry pointing at it keeps working). Files that wouldn't get smaller are left alone.
Run by .github/workflows/shrink.yml on each upload, so only new pictures are touched.
"""
import os, sys
from PIL import Image, ImageOps

MAX_SIDE, MAX_BYTES = 1800, 450_000


def shrink(path):
    ext = os.path.splitext(path)[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png', '.webp') or not os.path.exists(path):
        return False
    before = os.path.getsize(path)
    im = Image.open(path)
    if before <= MAX_BYTES and max(im.size) <= MAX_SIDE:
        return False
    im = ImageOps.exif_transpose(im)
    if max(im.size) > MAX_SIDE:
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    tmp = path + '.tmp'
    if ext in ('.jpg', '.jpeg'):
        im.convert('RGB').save(tmp, 'JPEG', quality=84, optimize=True, progressive=True)
    elif ext == '.webp':
        im.save(tmp, 'WEBP', quality=82, method=5)
    else:
        if im.mode not in ('RGBA', 'LA', 'P'):
            im = im.convert('RGB')
        im.save(tmp, 'PNG', optimize=True)
    after = os.path.getsize(tmp)
    if after < before:
        os.replace(tmp, path)
        print(f'{path}: {before // 1024} KB -> {after // 1024} KB, {im.size[0]}x{im.size[1]}')
        return True
    os.remove(tmp)
    return False


if __name__ == '__main__':
    paths = [l.strip() for l in open(sys.argv[1]) if l.strip()] if len(sys.argv) > 1 else []
    n = sum(shrink(p) for p in paths)
    print(f'shrank {n} of {len(paths)} new pictures')
