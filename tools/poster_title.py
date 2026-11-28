"""Vaihtaa julisteen otsikon.
1) Poistaa vanhan oranssin otsikon (inpaint) ja tallentaa tekstittömän pohjan tools/poster-notitle.webp
2) Piirtää uuden otsikon vinoon, julisteen tyyliin.
Käyttö: python3 tools/poster_title.py "PIKALUISTELU"
"""
import sys, os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
here = os.path.dirname(__file__); root = os.path.dirname(here)
base = os.path.join(here, 'poster-notitle.webp')
title = sys.argv[1] if len(sys.argv) > 1 else 'PIKALUISTELU'

if not os.path.exists(base):
    im = cv2.cvtColor(np.array(Image.open(os.path.join(root, 'assets/poster.webp')).convert('RGB')), cv2.COLOR_RGB2BGR)
    b, g, r = [im[..., i].astype(int) for i in range(3)]
    mask = ((r > 120) & (r - g > 55) & (r - b > 70)).astype(np.uint8) * 255
    mask[230:] = 0                                   # vain otsikkoalue
    mask = cv2.dilate(mask, np.ones((7, 7), np.uint8))
    out = cv2.inpaint(im, mask, 9, cv2.INPAINT_TELEA)
    soft = cv2.GaussianBlur(out, (0, 0), 3)
    m3 = cv2.GaussianBlur(mask, (0, 0), 2)[..., None] / 255.0
    out = (out * (1 - m3) + soft * m3).astype(np.uint8)
    Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)).save(base, 'WEBP', quality=92)

poster = Image.open(base).convert('RGB')
W, H = poster.size
font_path = '/usr/share/fonts/truetype/google-fonts/ofl/anton/Anton-Regular.ttf'
size = 150
while True:
    font = ImageFont.truetype(font_path, size)
    l, t, r_, b_ = font.getbbox(title)
    if r_ - l < W * .84 or size < 40: break
    size -= 4
tw, th = r_ - l, b_ - t
pad = 60
layer = Image.new('RGBA', (tw + pad * 2, th + pad * 2), (0, 0, 0, 0))
d = ImageDraw.Draw(layer)
d.text((pad - l, pad - t), title, font=font, fill=(236, 74, 31, 255))
# kulunut painojälki kuten alkuperäisessä
rng = np.random.default_rng(3)
a = np.array(layer)
noise = rng.random(a.shape[:2])
a[..., 3] = np.where((noise < .035) & (a[..., 3] > 0), 120, a[..., 3])
layer = Image.fromarray(a)
# vinous ja nousu oikealle
shear = .22
layer = layer.transform((int(layer.width + layer.height * shear), layer.height), Image.AFFINE,
                        (1, shear, -layer.height * shear, 0, 1, 0), resample=Image.BICUBIC)
layer = layer.rotate(4.5, resample=Image.BICUBIC, expand=True)
shadow = Image.new('RGBA', layer.size, (0, 0, 0, 0)); shadow.putalpha(layer.split()[3].point(lambda v: int(v * .55)))
shadow = shadow.filter(ImageFilter.GaussianBlur(5))
x = (W - layer.width) // 2 + 6; y = 98 - layer.height // 2
poster.paste((10, 20, 40), (x + 5, y + 7), shadow)
poster.paste(layer, (x, y), layer)
poster.save(os.path.join(root, 'assets/poster.webp'), 'WEBP', quality=88)
print('ok', size, layer.size)
