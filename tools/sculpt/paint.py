"""paint.py <id> <folder with low.glb, ao.png> <high.glb> <front.png> <left.png>: projects a champion's sheet on to the model, writes colour.png
Measurements and what the back looks like come from specs.json. No sheet shows a back, so it is built from the front's and side's own colours."""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pj import *; from parts import Parts; from scipy.spatial import cKDTree; from poly import Path
cid, D, hi, fp, lp = sys.argv[1:6]; S = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/specs.json'))[cid]; N = 2048; lo = trimesh.load(D + '/low.glb', force='mesh', process=False); H = trimesh.load(hi, force='mesh'); V, F, UV = np.asarray(lo.vertices), np.asarray(lo.faces), np.asarray(lo.visual.uv); VN = np.asarray(lo.vertex_normals); c0 = S['c']
P = np.zeros((N, N, 3), np.float32); Nn = np.zeros_like(P); on = np.zeros((N, N), bool); T = np.stack([UV[:, 0] * N - .5, (1 - UV[:, 1]) * N - .5], -1)
for f in F:
    a, b, c = T[f]; x0, y0 = np.floor(T[f].min(0)).astype(int) - 1; x1, y1 = np.ceil(T[f].max(0)).astype(int) + 1; x0, y0 = max(x0, 0), max(y0, 0); X, Y = np.meshgrid(np.arange(x0, min(x1, N - 1) + 1), np.arange(y0, min(y1, N - 1) + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(d) < 1e-9: continue
    v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w; e = -.02; k = (u >= e) & (v >= e) & (w >= e); W = np.stack([u, v, w], -1)[k]; yy, xx = Y[k], X[k]; P[yy, xx] = W @ V[f]; Nn[yy, xx] = W @ VN[f]; on[yy, xx] = True
p = P[on]; n = Nn[on]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
A, ma = pic(fp); L, ml = pic(lp)
if S.get('flip'): L, ml = L[:, ::-1].copy(), ml[:, ::-1].copy()
front, left = View(H.vertices, H.faces, ma, 'front'), View(H.vertices, H.faces, ml, 'left')
class Back(View):
    def __init__(s, o): s.__dict__.update(o.__dict__); s.axis = 'front'; q = trimesh.sample.sample_surface(H, 5_000_000, seed=2)[0]; h, w = s.mask.shape; r = s.px(q); i = (r[:, 1] // 2).astype(int).clip(0, h // 2 - 1) * (w // 2) + (r[:, 0] // 2).astype(int).clip(0, w // 2 - 1); d = np.full(h * w // 4, -9.); np.maximum.at(d, i, -q[:, 2]); s.depth = nd.grey_closing(d.reshape(h // 2, w // 2), 3)
back = Back(front); hv = np.asarray(H.vertices); hq = front.px(hv); parts = Parts(S, hq[:, 0], hq[:, 1], hv[:, 2] * front.k); fq = front.px(p); o = parts.of(np.c_[fq, p[:, 2] * front.k]); py = fq[:, 1]; fx = fq[:, 0]; print({k: int(v.sum()) for k, v in o.items() if v.dtype == bool})
cape = np.zeros(len(p), bool)  # a cape: [outline, how far behind] pieces, painted outside and (darker) inside
for q, z_ in S.get('cape', [[], []])[1]: cape |= Path(q).contains_points(fq) & (-p[:, 2] * front.k > z_)
tail = np.zeros(len(p), bool)
if 'tail' in S:  # a ponytail hanging clear of the back: [top, bottom, how far behind], its own part so nothing else is painted on it
    tail = (py > S['tail'][0]) & (py < S['tail'][1]) & (-p[:, 2] * front.k > S['tail'][2]); o['body'] &= ~tail; o['head'] &= ~tail
packs = [Path(q[0]).contains_points(fq) & (-p[:, 2] * front.k > q[1]) for q in S.get('packs', [])]  # things worn on the back, like a quiver: [outline, how far behind, colour, ends of its axis, where its bands are]
for m in packs: [o[k].__iand__(~m) for k in ('body', 'head', 'armR', 'armL')]
rng = np.random.default_rng(3); yy, xx = np.mgrid[:1600, :1600].astype(np.float32); sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
soft = lambda s: nd.gaussian_filter(rng.normal(size=(1600, 1600)), s) * s * 3.5
inside = lambda q: Path(q).contains_points(np.c_[xx.ravel(), yy.ravel()]).reshape(1600, 1600)
def patch(img, m):  # what is under m, filled in from the same rows either side of it, then from the nearest place
    keep = ~m & ml; out = img.copy(); r = np.arange(1600)
    for y in np.where(m.any(1))[0]:
        k = np.where(keep[y])[0]
        if len(k) > 12: out[y] = np.where(keep[y][:, None], img[y], img[y][k[np.abs(r[:, None] - k[None]).argmin(1)]])
    s = nd.gaussian_filter(out, (6, 2, 0)); return np.where(m[..., None], s, out)
under_arm = np.zeros((1600, 1600), bool)
for q in [S['sideArm']] + S.get('sideOff', []): under_arm |= inside(q)
Lb = patch(L, nd.binary_dilation(under_arm, iterations=S.get('armGrow', 12)) & ml); mb = ml.copy()
for q in S.get('sideDrop', []): mb &= ~inside(q)
# ---- the back picture
B = A.copy()
def col(src):
    if not isinstance(src[0], str): return np.array(src, float)
    im = {'A': A, 'L': L}[src[0]]; x0, y0, x1, y1 = src[1:]; q = im[y0:y1, x0:x1].reshape(-1, 3); g = q.sum(1); return np.median(q[g >= np.percentile(g, 35)], 0)
def stuff(kind, c):
    if kind == 'cloth': return c * (1 + .04 * soft(30)[..., None] + .03 * soft(5)[..., None])
    if kind == 'fold': f = nd.gaussian_filter1d(nd.gaussian_filter1d(rng.normal(size=(1600, 1600)), 16, axis=1), 170, axis=0); return c * (1 + .13 * (f / f.std())[..., None].clip(-1.6, 1.6) + .03 * soft(5)[..., None])  # cloth hanging in folds
    if kind == 'fur': return c * (1 - .10 * np.abs(soft(4))[..., None] + .05 * soft(9)[..., None])
    if kind == 'hair': return c * (1 + .13 * (nd.gaussian_filter1d(nd.gaussian_filter1d(rng.normal(size=(1600, 1600)), 3, axis=1), 40, axis=0) * 26)[..., None])
    if kind == 'hide': return c * (1 + .08 * soft(14)[..., None])
    if kind == 'rock': return c * (1 + .10 * soft(40)[..., None] + .05 * soft(8)[..., None])
def put(m, colour, soften=2.5): global B; a = nd.gaussian_filter(m.astype(np.float32), soften)[..., None]; B = B * (1 - a) + colour * a
edges = np.array([(np.where(r)[0].min(), np.where(r)[0].max()) if r.any() else (0, 0) for r in mb]); half = np.array([np.abs(np.where(r)[0] - c0).max() if r.any() else 1 for r in ma])
for op in S['back']:
    k = op[0]
    if k == 'poly': _, kind, src, q = op; m = inside(q) | inside([[2 * c0 - x, y] for x, y in q]); put(m, stuff(kind, col(src) if isinstance(src[0], str) else np.array(src, float)))
    if k == 'line': _, src, wide, q = op; q = np.array(q, float); ax = np.abs(xx - c0); m = (np.abs(yy - np.interp(ax, q[:, 0], q[:, 1])) < wide / 2) & (ax <= q[-1, 0]) & (ax >= q[0, 0]); put(m, stuff('cloth', col(src) if isinstance(src[0], str) else np.array(src, float)), 1.2)
    if k == 'flame':  # fire licking up from a hem: how far up it starts, where the hem is
        _, y0, y1, wide = op; f = nd.gaussian_filter1d(nd.gaussian_filter1d(rng.normal(size=(1600, 1600)), 11, axis=1), 90, axis=0); f = f / f.std(); f = (f + f[:, np.clip(2 * c0 - np.arange(1600), 0, 1599).astype(int)]) / 1.4; v = (yy - y0) / (y1 - y0) + .22 * f; stops = [0, .22, .5, .8, 1.1, 1.5]; cs = np.array([[58, 48, 48], [104, 30, 20], [178, 52, 22], [232, 104, 30], [252, 164, 58], [255, 204, 110]], float); im = np.stack([np.interp(v, stops, cs[:, c]) for c in range(3)], -1); put((v > 0) & (np.abs(xx - c0) < wide), im)
    if k == 'wrap':  # the back edge of the side view, opened out from the middle of the back to its outline
        _, y0, y1, wide, w = op; r = np.arange(1600); e = nd.gaussian_filter1d(edges[:, 1].astype(float), 4); h = nd.gaussian_filter1d(np.minimum(half, wide).astype(float), 6); u = (np.abs(xx - c0) / h[:, None]).clip(0, 1); sx = (e[:, None] - 14 - (1 - u) * w); im = np.stack([nd.map_coordinates(Lb[..., c], [yy, sx], order=1, mode='nearest') for c in range(3)], -1); put((yy > y0) & (yy < y1) & (np.abs(xx - c0) < wide), im)
Image.fromarray(np.hstack([A, B, Lb]).clip(0, 255).astype('uint8')[80:1520]).save(D + '/back-picture.png')
def look(v, img, mask, w, inner=S.get('inner', 9)):
    r = v.px(p); seen = w > v.depth[(r[:, 1] // 2).astype(int).clip(0, 799), (r[:, 0] // 2).astype(int).clip(0, 799)] - .018; q = r.copy()
    if 'warp' in S: q[:, 1] = np.interp(q[:, 1], *S['warp'])
    safe = nd.binary_erosion(mask, iterations=inner); _, idx = nd.distance_transform_edt(~safe, return_indices=True); i, j = q[:, 1].astype(int).clip(0, 1599), q[:, 0].astype(int).clip(0, 1599); far = ~safe[i, j]
    y, x = np.where(far, idx[0][i, j], q[:, 1]), np.where(far, idx[1][i, j], q[:, 0]); return np.stack([nd.map_coordinates(img[..., c], [y, x], order=1) for c in range(3)], -1), seen
Cf, sf = look(front, A, ma, p[:, 2]); limb = o['armR'] | o['armL'] | o['legR'] | o['legL']
Cb, sb = look(back, B, ma, -p[:, 2]); Ca, _ = look(back, A, ma, -p[:, 2]); Cb[limb] = Ca[limb]
wf = sm(n[:, 2], -.12, .30) * sf; wb = sm(-n[:, 2], -.12, .30) * sb
# ---- the sides: each part's own stretch of the side view, row by row, so a difference in depth does not matter
Cl = np.zeros_like(Cf); side = np.zeros(len(p)); out_ = n[:, 0] * np.where(o['armR'] | o['legR'], -1, np.where(o['armL'] | o['legL'], 1, np.sign(fx - c0)))
def rows(sel, img, m, lo_, hi_):
    if sel.sum() < 50: return
    r = py[sel].astype(int).clip(0, 1599); z = -p[sel, 2] * front.k; a0 = np.full(1600, 1e9); a1 = np.full(1600, -1e9); np.minimum.at(a0, r, z); np.maximum.at(a1, r, z); m = m & (xx > lo_[:, None]) & (xx < hi_[:, None]); has = m.sum(1) > 24; g = (a1 > a0); k = np.arange(1600)
    if not (g & has).any(): return
    e0 = np.array([np.where(q)[0].min() if q.any() else 0 for q in m]); e1 = np.array([np.where(q)[0].max() if q.any() else 0 for q in m]); f = lambda a, b, s: nd.gaussian_filter1d(np.interp(k, k[b], a[b]).astype(float), s)
    good = nd.binary_erosion(m, iterations=S.get('inner', 9) - 3); _, gi = nd.distance_transform_edt(~good, return_indices=True); img = img[gi[0], gi[1]]  # never the paper around it
    a0, a1, e0, e1 = f(a0, g, 5), f(a1, g, 5), f(e0, has, 3), f(e1, has, 3); t = ((z - a0[r]) / (a1[r] - a0[r])).clip(0, 1); x = e0[r] + 11 + t * (e1[r] - e0[r] - 22); yk = np.where(has)[0]; y = py[sel].clip(yk.min() + 10, yk.max() - 10); Cl[sel] = np.stack([nd.map_coordinates(img[..., c], [y, x], order=1, mode='nearest') for c in range(3)], -1)
wide0, wide1 = np.zeros(1600), np.full(1600, 1600.); sa = inside(S['sideArm']) & ml; clamp = np.array(S.get('legx', [[0, 0, 1600]]), float); r_ = np.arange(1600); From = S.get('sideFrom', {}); legtop = S.get('legtop', 0)
mh = ml & ~sa
for q in S.get('headDrop', []): mh &= ~inside(q)
rows(o['head'], L, mh, wide0, wide1); rows(o['body'], Lb, mb, wide0, wide1)
for k in 'RL':
    rows(o['arm' + k], L, sa, wide0, wide1); rows(o['leg' + k], L, ml & ~sa, np.interp(r_, clamp[:, 0], clamp[:, 1]), np.interp(r_, clamp[:, 0], clamp[:, 2]))
    side += o['arm' + k] * sm(out_, .55, .85) * (py > From.get(k, 0)); side += o['leg' + k] * sm(np.abs(n[:, 0]), .55, .85) * (py > legtop)
side += o['head'] * sm(out_, *S.get('headSide', [.45, .8])) + o['body'] * sm(out_, *S.get('bodySide', [.6, .88])) * (np.abs(fx - c0) > S.get('bodyFrom', 90)); side *= (S.get('sides', 1))
for a, b in S.get('bodySideOff', []): side[o['body'] & (py > a) & (py < b)] = 0
tot = np.stack([wf * (1 - side), wb * (1 - side), side], -1); s = tot.sum(-1); colr = (Cf * tot[:, :1] + Cb * tot[:, 1:2] + Cl * tot[:, 2:3]) / np.maximum(s, 1e-6)[:, None]
ok = s > .15; print('painted directly %.2f' % ok.mean()); lab = sum(i * o[k] for i, k in enumerate(('armR', 'armL', 'legR', 'legL', 'head'), 1)); feat = np.c_[p, n * .06, lab * .08]; pick = rng.choice(np.where(ok)[0], min(400000, int(ok.sum())), replace=False); dd, ii = cKDTree(feat[pick]).query(feat[~ok], k=6); g = 1 / (dd + 1e-4); colr[~ok] = (colr[pick][ii] * g[..., None]).sum(1) / g.sum(1, keepdims=True)
if cape.any(): im = stuff('fold', col(S['cape'][0])); colr[cape] = np.stack([nd.map_coordinates(im[..., i], [py[cape], fx[cape]], order=1) for i in range(3)], -1) * (1 - .5 * sm(n[cape, 2], -.1, .35))[:, None]
for m, (_, _, c, (a_, b_), at) in zip(packs, S.get('packs', [])):
    a_, b_ = np.array(a_, float), np.array(b_, float); t = (fq[m] - a_) @ (b_ - a_) / ((b_ - a_) ** 2).sum(); im = stuff('hide', col(c)); c_ = np.stack([nd.map_coordinates(im[..., i], [py[m], fx[m]], order=1) for i in range(3)], -1); near = np.min([np.abs(t - v) for v in at], 0); c_ *= np.where(near < .012, .45, np.where(near < .03, 1.25, 1))[:, None]; colr[m] = c_
if tail.any(): im = stuff('hair', col(S['tail'][3])); z_ = -p[tail, 2] * front.k; colr[tail] = np.stack([nd.map_coordinates(im[..., c], [py[tail], (fx[tail] + z_).clip(0, 1599)], order=1) for c in range(3)], -1)
ao = np.asarray(Image.open(D + '/ao.png').convert('L').resize((N, N))).astype(np.float32)[on] / 255; ao = np.where(py > 1330, np.maximum(ao, .75), ao)
if S.get('glow'): hot = sm(colr.max(1) - colr.min(1), 90, 150) * sm(colr.max(1), 170, 225); hot *= (colr[:, 2] > colr[:, 0]) if S['glow'] == 'blue' else (colr[:, 0] > colr[:, 2] + 60); ao = ao + (1 - ao) * hot
colr = colr * (.62 + .38 * ao[:, None] ** .8)
out = np.zeros((N, N, 3), np.float32); out[on] = colr; _, idx = nd.distance_transform_edt(~on, return_indices=True); out = out[idx[0], idx[1]]; Image.fromarray(out.clip(0, 255).astype('uint8')).save(D + '/colour.png')
