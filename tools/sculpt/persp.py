"""persp.py <id> <folder with low.glb, ao.png> <high.glb> <weapon.png> <fit.json>: paints a two-sided weapon drawn in perspective, from the viewpoint fit.py found.
weapons.json gives grip, in picture pixels. Writes colour.png and frame.json for place.py"""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pj import *; from scipy.spatial import cKDTree; from scipy.spatial.transform import Rotation as Ro
cid, D, hi, fp, ff = sys.argv[1:6]; w = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/weapons.json'))[cid]; f_ = json.load(open(ff))[w.get('fit', 0)]; N = 1024
lo = trimesh.load(D + '/low.glb', force='mesh', process=False); H = trimesh.load(hi, force='mesh'); V, F, UV = np.asarray(lo.vertices), np.asarray(lo.faces), np.asarray(lo.visual.uv); VN = np.asarray(lo.vertex_normals); A, m = pic(fp)
R = Ro.from_rotvec(f_['v'][:3]).as_matrix(); pers = f_['v'][3]; mid = np.array(f_['mid']); eye = R.T @ np.array([0, 0, 1 / pers]) + mid
def px(P): p = (P - mid) @ R.T; k = 1 / (1 - pers * p[:, 2]); return (np.c_[p[:, 0] * k, -p[:, 1] * k] * f_['s'] + f_['t']) * 1600, p[:, 2]
P = np.zeros((N, N, 3), np.float32); Nn = np.zeros_like(P); on = np.zeros((N, N), bool); T = np.stack([UV[:, 0] * N - .5, (1 - UV[:, 1]) * N - .5], -1)
for f in F:
    a, b, c = T[f]; x0, y0 = np.floor(T[f].min(0)).astype(int) - 1; x1, y1 = np.ceil(T[f].max(0)).astype(int) + 1; x0, y0 = max(x0, 0), max(y0, 0); X, Y = np.meshgrid(np.arange(x0, min(x1, N - 1) + 1), np.arange(y0, min(y1, N - 1) + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(d) < 1e-9: continue
    v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w_ = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w_; k = (u >= -.02) & (v >= -.02) & (w_ >= -.02); W = np.stack([u, v, w_], -1)[k]; yy, xx = Y[k], X[k]; P[yy, xx] = W @ V[f]; Nn[yy, xx] = W @ VN[f]; on[yy, xx] = True
p = P[on]; n = Nn[on]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
s = trimesh.sample.sample_surface(H, 3_000_000, seed=1)[0]; q, z = px(s); g = lambda q: (q[:, 1] // 4).astype(int).clip(0, 399) * 400 + (q[:, 0] // 4).astype(int).clip(0, 399); depth = np.full(160000, -9.); np.maximum.at(depth, g(q), z)
# ---- a gentle bend of the picture so its outline meets the model's
ys, xs = np.where(m[::6, ::6]); M = np.c_[xs, ys] * 6.; sil = q[np.random.default_rng(0).choice(len(q), 20000)]; warp = np.zeros((6, 2)); poly = lambda q: np.c_[np.ones(len(q)), q / 800 - 1, (q[:, 0] / 800 - 1) ** 2, (q[:, 1] / 800 - 1) ** 2, (q[:, 0] / 800 - 1) * (q[:, 1] / 800 - 1)]
tm = cKDTree(M)
for _ in range(25):
    c = sil + poly(sil) @ warp; d1, i1 = tm.query(c); ts = cKDTree(c); d2, i2 = ts.query(M[::3]); src = np.r_[sil, sil[i2]]; to = np.r_[M[i1], M[::3]]; k = np.r_[d1, d2] < 90; Q = poly(src[k]); warp = np.linalg.solve(Q.T @ Q + np.diag([1, 30, 30, 60, 60, 60.]), Q.T @ (to[k] - src[k]))
print('left over px', d1.mean().round(1), d2.mean().round(1))
r, z = px(p); seen = (z > depth[g(r)] - .03) & (((eye - p) / np.linalg.norm(eye - p, axis=1, keepdims=True) * n).sum(1) > .12); r = r + poly(r) @ warp
paper = nd.binary_opening((A.min(-1) > 232) & (A.max(-1) - A.min(-1) < 12), iterations=5); ink = m & ~paper; safe = nd.binary_erosion(ink, iterations=5); _, idx = nd.distance_transform_edt(~safe, return_indices=True); i, j = r[:, 1].astype(int).clip(0, 1599), r[:, 0].astype(int).clip(0, 1599); far = ~safe[i, j]; y, x = np.where(far, idx[0][i, j], r[:, 1]), np.where(far, idx[1][i, j], r[:, 0]); col = np.stack([nd.map_coordinates(A[..., c], [y, x], order=1) for c in range(3)], -1)
# ---- the weapon's own directions, from points marked on the picture
def at(t, rad=22): k = np.linalg.norm(q + poly(q) @ warp - np.array(t), axis=1) < rad; zz = px(s[k])[1]; near = zz > zz.max() - .12; return np.median(s[k][near], 0)
d, side, up = np.eye(3)[[2, 0, 1]]; vv = np.asarray(H.vertices); c = (vv.min(0) + vv.max(0)) / 2; k = np.abs(vv[:, 0] - c[0]) < .05; gr = at(w['grip'], 40); gr[0] = c[0]; L_ = np.ptp(vv[:, 2]); near_ = vv[k & (np.abs(vv[:, 2] - gr[2]) < .04)]; gr[1] = np.median(near_[:, 1]); print('grip', gr.round(2), 'length', L_.round(2))  # a sculpt comes out square to its own axes: barrel along z, up along y
off = np.linalg.norm((p - gr)[:, :2], axis=1); stray = ((col.min(1) > 128) & (off > .07) & (p[:, 2] < gr[2] + .62 * L_)) | (col.max(1) < 62); seen &= ~stray  # paper seen through the rings, and ink lines
fx = p - 2 * ((p - c) @ side)[:, None] * side; tree = cKDTree(p[seen]); C = col[seen]; out = col.copy(); hid = ~seen
def near(Q): dd, ii = tree.query(Q, k=6); g_ = 1 / (dd + 1e-4); return (C[ii] * g_[..., None]).sum(1) / g_.sum(1, keepdims=True), dd[:, 0]
ca, da = near(p[hid]); cb, db = near(fx[hid]); out[hid] = np.where((db < da)[:, None], cb, ca); print('seen %.2f' % seen.mean(), 'gap', np.minimum(da, db).mean().round(3))
ao = np.asarray(Image.open(D + '/ao.png').convert('L').resize((N, N))).astype(np.float32)[on] / 255; gl = np.clip((out.max(1) - 200) / 40, 0, 1) * (out.max(1) - out.min(1) > 90); ao = ao + (1 - ao) * gl; out = out * (.68 + .32 * ao[:, None])
im = np.zeros((N, N, 3), np.float32); im[on] = out; _, idx = nd.distance_transform_edt(~on, return_indices=True); Image.fromarray(im[idx[0], idx[1]].clip(0, 255).astype('uint8')).save(D + '/colour.png')
json.dump(dict(d=d.tolist(), up=up.tolist(), grip=(gr - side * ((gr - c) @ side)).tolist(), length=float(L_)), open(D + '/frame.json', 'w'))
