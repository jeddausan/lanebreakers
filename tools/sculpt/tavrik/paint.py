"""paint.py <folder with low.glb, ao.png> <high.glb> <front.png> <left.png>: projects the sheet on to Tavrik, writes colour.png"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from pj import *; from scipy.spatial import cKDTree
D, hi, fp, lp = sys.argv[1:5]; N = 2048; lo = trimesh.load(D + '/low.glb', force='mesh', process=False); H = trimesh.load(hi, force='mesh'); V, F, UV = np.asarray(lo.vertices), np.asarray(lo.faces), np.asarray(lo.visual.uv); VN = np.asarray(lo.vertex_normals)
# every texel: where it is on the body and which way it faces
P = np.zeros((N, N, 3), np.float32); Nn = np.zeros_like(P); on = np.zeros((N, N), bool); T = np.stack([UV[:, 0] * N - .5, (1 - UV[:, 1]) * N - .5], -1)
for f in F:
    a, b, c = T[f]; x0, y0 = np.floor(T[f].min(0)).astype(int) - 1; x1, y1 = np.ceil(T[f].max(0)).astype(int) + 1; x0, y0 = max(x0, 0), max(y0, 0); X, Y = np.meshgrid(np.arange(x0, min(x1, N - 1) + 1), np.arange(y0, min(y1, N - 1) + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(d) < 1e-9: continue
    v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w; e = -.02; k = (u >= e) & (v >= e) & (w >= e); W = np.stack([u, v, w], -1)[k]; yy, xx = Y[k], X[k]; P[yy, xx] = W @ V[f]; Nn[yy, xx] = W @ VN[f]; on[yy, xx] = True
p = P[on]; n = Nn[on]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; print('texels', len(p))
A, ma = pic(fp); L, ml = pic(lp); gap = nd.binary_dilation((A.min(-1) > 222) & ma & (np.indices(ma.shape)[0] > 560) & (np.indices(ma.shape)[0] < 1000), iterations=3); _, gi = nd.distance_transform_edt(gap, return_indices=True); A = A[gi[0], gi[1]]
front, left = View(H.vertices, H.faces, ma, 'front'), View(H.vertices, H.faces, ml, 'left')
class Back(View):
    def __init__(s, o): s.__dict__.update(o.__dict__); s.axis = 'front'; q = trimesh.sample.sample_surface(H, 5_000_000, seed=2)[0]; h, w = s.mask.shape; r = s.px(q); i = (r[:, 1] // 2).astype(int).clip(0, h // 2 - 1) * (w // 2) + (r[:, 0] // 2).astype(int).clip(0, w // 2 - 1); d = np.full(h * w // 4, -9.); np.maximum.at(d, i, -q[:, 2]); s.depth = nd.grey_closing(d.reshape(h // 2, w // 2), 3)
back = Back(front)
# ---- the back picture: the front one with everything that is only on the front painted over
rng = np.random.default_rng(3); yy, xx = np.mgrid[:1600, :1600].astype(np.float32)
def fill(x0, y0, x1, y1): t = A[y0:y1, x0:x1]; t = np.concatenate([t, t[:, ::-1]], 1); t = np.concatenate([t, t[::-1]], 0); return np.tile(t, (1600 // t.shape[0] + 1, 1600 // t.shape[1] + 1, 1))[:1600, :1600]
soft = lambda s: nd.gaussian_filter(rng.normal(size=(1600, 1600)), s) * s * 3.5
def paint(img, m, col, soften=2.5): a = nd.gaussian_filter(m.astype(np.float32), soften)[..., None]; img[:] = img * (1 - a) + col * a
teal = np.median(A[860:960, 880:960].reshape(-1, 3), 0); lap = A[260:400, 640:760].reshape(-1, 3); fur = np.median(lap[lap.min(-1) > 150], 0); hr = L[115:235, 760:865].reshape(-1, 3); hair = np.median(hr[(hr.max(-1) > 95) & (hr[:, 0] - hr[:, 2] < 50)], 0); belt = np.median(A[690:720, 850:880].reshape(-1, 3), 0); print('teal', teal, 'fur', fur, 'hair', hair, 'belt', belt)
cloth = teal * (1 + .035 * soft(30)[..., None] + .03 * soft(5)[..., None]); wool = fur * (1 - .10 * np.abs(soft(4))[..., None] + .05 * soft(9)[..., None]); strand = hair * (1 + .11 * (nd.gaussian_filter1d(nd.gaussian_filter1d(rng.normal(size=(1600, 1600)), 3, axis=1), 40, axis=0) * 26)[..., None]); hide = belt * (1 + .08 * soft(14)[..., None])
B = A.copy(); edge = 6 * soft(12)
torso = (yy > 330) & (yy < 1060) & (np.abs(xx - 802) < np.interp(yy, [330, 420, 480, 640, 780, 1060], [215, 175, 158, 160, 190, 230])); paint(B, torso, cloth)
paint(B, (yy > 965 + edge) & (yy < 1070) & (np.abs(xx - 802) < 232), wool); paint(B, (yy > 652) & (yy < 730) & (np.abs(xx - 802) < 170), hide)
sx = 888 + (yy - 405) * (703 - 888) / 245; paint(B, (np.abs(xx - sx) < 27) & (yy > 350) & (yy < 655), hide)
paint(B, (yy > 235) & (yy < 358 + edge - .0012 * (xx - 802) ** 2) & (np.abs(xx - 802) < 178), wool); paint(B, (yy < 268 + edge * .8) & (np.abs(xx - 802) < 110), strand)
Image.fromarray(np.hstack([A, B]).clip(0, 255).astype('uint8')[80:1520]).save(D + '/back-picture.png')
def look(v, img, mask, w, warp=None, inner=9):
    q = v.px(p).copy()
    if warp: q[:, 1] = np.interp(q[:, 1], *warp)
    r = v.px(p); seen = w > v.depth[(r[:, 1] // 2).astype(int).clip(0, 799), (r[:, 0] // 2).astype(int).clip(0, 799)] - .018
    safe = nd.binary_erosion(mask, iterations=inner); _, idx = nd.distance_transform_edt(~safe, return_indices=True); i, j = q[:, 1].astype(int).clip(0, 1599), q[:, 0].astype(int).clip(0, 1599); far = np.hypot(idx[0][i, j] - i, idx[1][i, j] - j)
    qy, qx = np.where(far > 0, idx[0][i, j], q[:, 1]), np.where(far > 0, idx[1][i, j], q[:, 0]); return np.stack([nd.map_coordinates(img[..., c], [qy, qx], order=1) for c in range(3)], -1), seen, far
warp = ([0, 1080, 1200, 1310, 1380, 1495, 1600], [0, 1080, 1185, 1270, 1370, 1488, 1600]); sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
Cf, sf, ff = look(front, A, ma, p[:, 2], warp); Cb, sb, _ = look(back, B, ma, -p[:, 2], warp); py = front.px(p)[:, 1]
wf = sm(n[:, 2], -.12, .30) * sf; wb = sm(-n[:, 2], -.12, .30) * sb
# his sides: head, arms and legs from the side view, the coat from the cloth painted for the back (laid along z, so nothing stretches)
fx = np.abs(front.px(p)[:, 0] - 802); hold = p[:, 0].copy(); p[:, 0] = np.abs(hold); lq = left.px(p); p[:, 0] = hold; lx, ly = lq[:, 0].copy(), np.interp(lq[:, 1], *warp)
arm = (py > 365) & (py < 965) & (fx > np.interp(py, [365, 520, 650, 720, 780, 965], [150, 160, 165, 188, 203, 203])); ang = ((np.arctan2(p[:, 2], p[:, 0]) / (2 * np.pi) + .5) * 48).astype(int) % 48; rad = np.hypot(p[:, 0], p[:, 2]); band = (py > 975) & (py < 1062); top = np.zeros(48); np.maximum.at(top, ang[band], rad[band]); rim = rad > .9 * top[ang]; low_ = np.full(48, 1000.); np.maximum.at(low_, ang[band & rim], py[band & rim]); print('hem ends', low_.round()[::4]); leg = (py > 1066) | (py > 985) & (~rim | (py > low_[ang] + 1)) & (fx < 215);  hd = py < 340; body = ~(arm | leg | hd)
Ca, _, _ = look(back, A, ma, -p[:, 2], warp); legsy = py[leg]; Ca[leg] = np.where((legsy < 1075)[:, None], np.median(A[1100:1160, 850:890].reshape(-1, 3), 0), Ca[leg]); Cb[arm | leg] = Ca[arm | leg]; under = leg & (py < 1078); Cf[under] = Cb[under] = np.median(A[1100:1160, 850:890].reshape(-1, 3), 0)
def rows(sel, lo_, hi_):  # stretch each row of this part to the same row of the picture
    r = py[sel].astype(int); z = lq[sel, 0]; a0 = np.full(1700, 1e9); a1 = np.full(1700, -1e9); np.minimum.at(a0, r, z); np.maximum.at(a1, r, z); g = a1 > a0; k = np.arange(1700)
    a0 = nd.gaussian_filter1d(np.interp(k, k[g], a0[g]), 5); a1 = nd.gaussian_filter1d(np.interp(k, k[g], a1[g]), 5); t = ((z - a0[r]) / (a1[r] - a0[r])).clip(0, 1); y = ly[sel].clip(0, 1599); lx[sel] = lo_(y) + 10 + t * (hi_(y) - lo_(y) - 20)
Y = [365, 440, 530, 600, 680, 700, 750, 780, 820, 870, 910, 948]; rows(arm, lambda y: np.interp(y, Y, [800, 795, 805, 810, 805, 785, 785, 780, 780, 755, 760, 770]), lambda y: np.interp(y, Y, [940, 945, 942, 935, 922, 912, 910, 885, 868, 855, 850, 820]))
ex0 = np.array([np.where(r)[0].min() if r.any() else 800 for r in ml]); ex1 = np.array([np.where(r)[0].max() if r.any() else 801 for r in ml]); rows(leg, lambda y: ex0[y.astype(int)], lambda y: ex1[y.astype(int)])
grab = lambda img, y, x: np.stack([nd.map_coordinates(img[..., c], [y, x], order=1, mode='nearest') for c in range(3)], -1)
safe = nd.binary_erosion(ml, iterations=9); _, idx = nd.distance_transform_edt(~safe, return_indices=True); iy, ix = ly.astype(int).clip(0, 1599), lx.astype(int).clip(0, 1599); out_ = ~safe[iy, ix]
Cl = grab(L, np.where(out_, idx[0][iy, ix], ly), np.where(out_, idx[1][iy, ix], lx)); Cs = grab(B, py, 802 + (p[:, 2] * front.k * .8).clip(-140, 140)); Cl[body] = Cs[body]; Cl[under] = Cb[under]
b2 = (py > 850) & (py < 900) & body; coat = np.zeros(48); np.maximum.at(coat, ang[b2], rad[b2]); item = body & (py > 668) & (py < 850) & (rad > 1.05 * coat[ang]) & (fx > 95) & (p[:, 2] > 0); Cl[item] = np.where((p[:, 0] < 0)[:, None], np.median(A[760:800, 640:680].reshape(-1, 3), 0), np.median(A[800:850, 895:925].reshape(-1, 3), 0))[item]
side = np.where(hd, sm(np.abs(n[:, 0]), .45, .8), np.where(body, sm(np.abs(n[:, 0]), .72, .92), sm(np.abs(n[:, 0]), .55, .85))) * (n[:, 0] * p[:, 0] > 0) * (fx > np.where(body, 105, 0)); seen = np.abs(p[:, 0]) > left.depth[(lq[:, 1] // 2).astype(int).clip(0, 799), (lq[:, 0] // 2).astype(int).clip(0, 799)] - .03; side = side * (seen | body)
tot = np.stack([wf * (1 - side), wb * (1 - side), side], -1); s = tot.sum(-1); col = (Cf * tot[:, :1] + Cb * tot[:, 1:2] + Cl * tot[:, 2:3]) / np.maximum(s, 1e-6)[:, None]
ok = s > .15; print('painted directly %.2f' % ok.mean()); feat = np.c_[p, n * .06]; pick = rng.choice(np.where(ok)[0], 400000, replace=False); dd, ii = cKDTree(feat[pick]).query(feat[~ok], k=6); g = 1 / (dd + 1e-4); col[~ok] = (col[pick][ii] * g[..., None]).sum(1) / g.sum(1, keepdims=True)
ao = np.asarray(Image.open(D + '/ao.png').convert('L').resize((N, N))).astype(np.float32)[on] / 255; ao = np.where(py > 1330, np.maximum(ao, .75), ao); col = col * (.62 + .38 * ao[:, None] ** .8)
out = np.zeros((N, N, 3), np.float32); out[on] = col; _, idx = nd.distance_transform_edt(~on, return_indices=True); out = out[idx[0], idx[1]]; Image.fromarray(out.clip(0, 255).astype('uint8')).save(D + '/colour.png')
