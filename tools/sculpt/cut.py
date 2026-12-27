"""cut.py <champion id> <sheet.jpg> <out folder>: clean views on white, 1600 x 1600, the figure 1400 tall. Boxes and rubbings-out are in cuts.json"""
import sys, json, numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as nd
cid, src, out = sys.argv[1:4]; C = json.load(open(__file__.rsplit('/', 1)[0] + '/cuts.json'))[cid]; K = 4
def cut(box, name, rub=(), thr=42, turn=0, glow=False, square=False, keep=None, holes=0):
    sh = Image.open(src).convert('RGB'); paper = np.median(np.asarray(sh.crop((505, 195, 700, 200))).reshape(-1, 3), 0); big = sh.crop(box).resize(((box[2] - box[0]) * K, (box[3] - box[1]) * K), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 90, 2))
    a = np.asarray(big).astype(float); corner = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0); d = ImageDraw.Draw(big)
    for p in rub: d.polygon([((x - box[0]) * K, (y - box[1]) * K) for x, y in p], fill=tuple(int(v) for v in corner))
    a = np.asarray(big).astype(float); near = (np.abs(a - corner).sum(-1) < thr) | (glow and (a.min(-1) > -1) & (a.max(-1) > 215) & (a[..., 1] > 185))
    pad = np.pad(near, 1, constant_values=True); lab, _ = nd.label(pad); bg = (lab == lab[0, 0])[1:-1, 1:-1]; m = nd.binary_opening(~bg, iterations=4); lab, n = nd.label(m); size = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i in range(n) if size[i] > (keep or .02) * size.max()]) if not square else lab == 1 + int(np.argmax(size)); m = nd.binary_dilation(m, iterations=3) & ~bg
    if holes: h = nd.binary_opening(np.abs(a - corner).max(-1) < holes, iterations=3); lab, n = nd.label(h); size = nd.sum(h, lab, range(1, n + 1)); m &= ~nd.binary_dilation(np.isin(lab, [i + 1 for i in range(n) if size[i] > 900]), iterations=2)
    al = Image.fromarray((nd.binary_erosion(m) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)); c = Image.new('RGB', big.size, 'white'); c.paste(big, (0, 0), al)
    if turn: c = c.rotate(turn, Image.BICUBIC, True, fillcolor='white'); al = al.rotate(turn, Image.BICUBIC, True)
    bb = al.point(lambda v: 255 if v > 128 else 0).getbbox(); c = c.crop(bb); f = 1400 / max(c.size) if square else 1400 / c.height; c = c.resize((round(c.width * f), round(c.height * f)), Image.LANCZOS)
    o = Image.new('RGB', (1600, 1600), 'white'); o.paste(c, ((1600 - c.width) // 2, (1600 - c.height) // 2)); o.save(f'{out}/{name}.png'); return o
for name, v in C.items(): cut(name=name, **v)
