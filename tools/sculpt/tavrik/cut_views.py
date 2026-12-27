import sys
from PIL import Image, ImageDraw, ImageFilter
from collections import deque
src, out = sys.argv[1:3]
sheet = Image.open(src).convert('RGB')
ImageDraw.Draw(sheet).rectangle((667, 180, 700, 350), fill=sheet.getpixel((505, 202)))   # the harpoon beside the front view
def cut(box, name, H=1400):
    im = sheet.crop(box); k = 4
    im = im.resize((im.width * k, im.height * k), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 90, 2))
    # flood the paper colour from the border, so cream fur inside the ink line is kept
    w, h = im.size; px = im.load(); paper = px[2, 2]; seen = bytearray(w * h); q = deque()
    near = lambda c: sum(abs(a - b) for a, b in zip(c, paper)) < 42
    for x in range(w): q.extend([(x, 0), (x, h - 1)])
    for y in range(h): q.extend([(0, y), (w - 1, y)])
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or seen[y * w + x] or not near(px[x, y]): continue
        seen[y * w + x] = 1; q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    mask = Image.frombytes('L', (w, h), bytes(0 if s else 255 for s in seen)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    bb = mask.point(lambda v: 255 if v > 128 else 0).getbbox(); im, mask = im.crop(bb), mask.crop(bb)
    f = H / im.height; im = im.resize((round(im.width * f), H), Image.LANCZOS); mask = mask.resize(im.size, Image.LANCZOS)
    c = Image.new('RGB', (1600, 1600), 'white'); c.paste(im, ((1600 - im.width) // 2, 100), mask); c.save(f'{out}/{name}.png'); print(name, c.size, bb)
    return c
a = cut((503, 200, 676, 588), 'front'); b = cut((708, 200, 808, 588), 'left')
s = Image.new('RGB', (1600, 800)); s.paste(a.resize((800, 800)), (0, 0)); s.paste(b.resize((800, 800)), (800, 0)); s.save(f'{out}/both.png')
