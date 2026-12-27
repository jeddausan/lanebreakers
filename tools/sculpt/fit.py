"""fit.py <high.glb> <picture.png> <out.json>: from which direction the picture shows the sculpt (for a weapon drawn in perspective). Matches outlines."""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pj import *; from scipy.optimize import minimize; from scipy.spatial.transform import Rotation as Ro; from scipy.stats import qmc
H = trimesh.load(sys.argv[1], force='mesh'); A, m = pic(sys.argv[2]); q = trimesh.sample.sample_surface(H, 60000, seed=1)[0]; mid = (q.min(0) + q.max(0)) / 2; q = q - mid; G = 100; M = np.asarray(Image.fromarray(m).resize((G, G))).astype(np.float32); ys, xs = np.where(M > .5); box_ = np.array([xs.min(), ys.min(), xs.max(), ys.max()]) / G
def proj(v, P):  # v: rotation vector, perspective
    p = P @ Ro.from_rotvec(v[:3]).as_matrix().T; k = 1 / (1 - v[3] * p[:, 2]); return np.c_[p[:, 0] * k, -p[:, 1] * k], p[:, 2]
def place(v):
    u, _ = proj(v, q); lo, hi = u.min(0), u.max(0); s = np.sqrt(((box_[2] - box_[0]) * (box_[3] - box_[1])) / np.prod(hi - lo)); return s, (box_[:2] + box_[2:]) / 2 - s * (lo + hi) / 2
def score(v, g=G):
    u, _ = proj(v, q); s, t = place(v); u = ((u * s + t) * g).astype(int).clip(0, g - 1); S = np.zeros((g, g), bool); S[u[:, 1], u[:, 0]] = 1; S = nd.binary_closing(S); return 1 - (S & (M > .5)).sum() / (S | (M > .5)).sum()
best = sorted(((score(np.r_[Ro.from_quat(k).as_rotvec(), .15]), *Ro.from_quat(k).as_rotvec(), .15) for k in Ro.random(6000, random_state=3).as_quat()))[:14]; res = []
for b in best:
    r = minimize(score, b[1:], method='Nelder-Mead', options=dict(maxiter=260, initial_simplex=np.array([b[1:]] + [np.array(b[1:]) + d for d in np.eye(4) * [.15, .15, .15, .12]]))); res.append((r.fun, r.x.tolist()))
res.sort(); print([(round(a, 3), np.round(b, 2).tolist()) for a, b in res[:6]]); json.dump([dict(v=b, mid=mid.tolist(), s=float(place(b)[0]), t=place(b)[1].tolist()) for a, b in res[:6]], open(sys.argv[3], 'w'))
o = Image.new('RGB', (1500, 1000)); B = np.asarray(Image.fromarray(A.astype('uint8')).resize((500, 500)))
for i, (a, b) in enumerate(res[:6]):
    u, z = proj(b, q); s, t = place(b); u = ((u * s + t) * 500).astype(int).clip(0, 499); im = B.copy(); k = np.argsort(z); im[u[k, 1], u[k, 0]] = im[u[k, 1], u[k, 0]] // 2 + np.stack([np.clip((z[k] + 1) * 60, 0, 125), np.full(len(k), 20), 125 - np.clip((z[k] + 1) * 60, 0, 125)], -1).astype('uint8'); o.paste(Image.fromarray(im), (i % 3 * 500, i // 3 * 500))
o.save(sys.argv[3].replace('.json', '.png'))
