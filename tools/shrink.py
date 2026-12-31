#!/usr/bin/env python3
"""Tidy every newly uploaded picture: just the image, nothing else, and no bigger than the site needs.

For each new file (one path per line in the list given):
- all camera and editing data is removed (EXIF, GPS, XMP, comments, colour profiles), so the file is only an image;
- a phone photo is turned the right way up first, and a wide-colour photo is converted to standard colours,
  so nothing looks different afterwards;
- anything over ~450 KB or wider/taller than 1800 px is resized to fit 1800 px and re-saved.
JPEGs that only need their data removed are cleaned without re-compressing them. The file keeps its name,
so the CMS entry pointing at it keeps working. Run by .github/workflows/shrink.yml on each upload.
"""
import io, os, sys
from PIL import Image, ImageOps
for _mod in ('pillow_jxl', 'pillow_heif'):   # open JPEG XL and iPhone HEIC files too, if those readers are installed
    try:
        m = __import__(_mod)
        if _mod == 'pillow_heif':
            m.register_heif_opener()
    except Exception:
        pass
REAL = {'.jpg': 'JPEG', '.jpeg': 'JPEG', '.png': 'PNG', '.webp': 'WEBP'}

MAX_SIDE, MAX_BYTES = 1800, 450_000


def strip_jpeg(data):
    """Remove every APP and comment segment from a JPEG without touching the picture data (keeps JFIF and Adobe)."""
    if data[:2] != b'\xff\xd8':
        return None
    out, i = bytearray(b'\xff\xd8'), 2
    while i < len(data) - 1:
        if data[i] != 0xFF:
            return None
        m = data[i + 1]
        if m == 0xFF:
            i += 1
            continue
        if m == 0xDA:                      # start of scan: the rest is the picture itself
            out += data[i:]
            return bytes(out)
        if m == 0xD9 or 0xD0 <= m <= 0xD7 or m == 0x01:
            out += data[i:i + 2]
            i += 2
            continue
        n = int.from_bytes(data[i + 2:i + 4], 'big')
        seg = data[i:i + 2 + n]
        if not ((0xE1 <= m <= 0xEF and m != 0xEE) or m == 0xFE):
            out += seg
        i += 2 + n
    return bytes(out)


def to_srgb(im):
    icc = im.info.get('icc_profile')
    if not icc:
        return im, False
    try:
        from PIL import ImageCms
        src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
        if 'srgb' in (ImageCms.getProfileDescription(src) or '').lower():
            return im, False
        mode = 'RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB'
        return ImageCms.profileToProfile(im.convert(mode), src, ImageCms.createProfile('sRGB'), outputMode=mode), True
    except Exception:
        return im, False


def tidy(path):
    ext = os.path.splitext(path)[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png', '.webp') or not os.path.exists(path):
        return False
    before = os.path.getsize(path)
    raw = open(path, 'rb').read()
    im = Image.open(io.BytesIO(raw))
    if getattr(im, 'is_animated', False):  # moving pictures (e.g. a looping hero) are left alone: re-saving would freeze them
        return False
    # a file from the web can be another format in disguise (e.g. JPEG XL named .jpg) that most browsers can't show:
    # re-save it as what its name says
    disguised = (im.format or '').upper() != REAL[ext]
    turned = (im.getexif().get(0x0112, 1) or 1) != 1
    im, recoloured = to_srgb(im)
    big = before > MAX_BYTES or max(im.size) > MAX_SIDE
    if ext in ('.jpg', '.jpeg') and not (big or turned or recoloured or disguised):
        clean = strip_jpeg(raw)                 # data off, picture untouched
        if clean and len(clean) < before:
            open(path, 'wb').write(clean)
            print(f'{path}: data removed, {before // 1024} KB -> {len(clean) // 1024} KB')
            return True
        return False
    im = ImageOps.exif_transpose(im)
    if max(im.size) > MAX_SIDE:
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    buf = io.BytesIO()
    if ext in ('.jpg', '.jpeg'):
        im.convert('RGB').save(buf, 'JPEG', quality=84 if big else 92, optimize=True, progressive=True)
    elif ext == '.webp':
        im.save(buf, 'WEBP', quality=82 if big else 90, method=5)
    else:
        if im.mode not in ('RGBA', 'LA', 'P', 'L'):
            im = im.convert('RGB')
        im.save(buf, 'PNG', optimize=True)
    data = buf.getvalue()
    meta = any(k in im.info for k in ('exif', 'xmp', 'XML:com.adobe.xmp', 'comment', 'icc_profile')) or recoloured or turned or disguised
    if len(data) < before or meta or big:
        open(path, 'wb').write(data)
        print(f'{path}: {before // 1024} KB -> {len(data) // 1024} KB, {im.size[0]}x{im.size[1]}, data removed')
        return True
    return False


if __name__ == '__main__':
    paths = [l.strip() for l in open(sys.argv[1]) if l.strip()] if len(sys.argv) > 1 else []
    n = sum(tidy(p) for p in paths)
    print(f'tidied {n} of {len(paths)} new pictures')
