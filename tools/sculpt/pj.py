import numpy as np, trimesh; from PIL import Image; from scipy import ndimage as nd
def pic(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); bg = np.pad(a.min(-1) > 238, 4, constant_values=True); bg = nd.binary_opening(bg, iterations=1); bg[0] = bg[-1] = bg[:, 0] = bg[:, -1] = True
    lab, _ = nd.label(bg); m = (lab != lab[0, 0])[4:-4, 4:-4]; lab, n = nd.label(m); return a, lab == 1 + int(np.argmax(nd.sum(m, lab, range(1, n + 1))))
def box(m): y, x = np.where(m); return x.min(), y.min(), x.max(), y.max()
class View:
    """One flat view of the model laid over a picture. axis: 'front' looks along -z, 'left' looks from the character's left (+x)."""
    def __init__(s, V, F, mask, axis):
        s.axis = axis; s.mask = mask; x0, y0, x1, y1 = box(mask); u = s.u(V); s.k = (y1 - y0) / np.ptp(V[:, 1]); s.oy = y1 + V[:, 1].min() * s.k; s.ox = (x0 + x1) / 2 - (u.min() + u.max()) / 2 * s.k
        p, fi = trimesh.sample.sample_surface(trimesh.Trimesh(V, F, process=False), 5_000_000, seed=1); H, W = mask.shape; q = s.px(p); i = (q[:, 1] // 2).astype(int).clip(0, H // 2 - 1) * (W // 2) + (q[:, 0] // 2).astype(int).clip(0, W // 2 - 1); d = np.full(H * W // 4, -9.); np.maximum.at(d, i, s.w(p)); s.depth = nd.grey_closing(d.reshape(H // 2, W // 2), 3); s.sil = s.depth > -5
    def u(s, P): return P[:, 0] if s.axis == 'front' else -P[:, 2]
    def w(s, P): return P[:, 2] if s.axis == 'front' else P[:, 0]
    def px(s, P): return np.stack([s.u(P) * s.k + s.ox, s.oy - P[:, 1] * s.k], -1)
def fire(A, m):  # the fireball without its loose bits, and which of its pixels are fire rather than paper
    l, k = nd.label(m); m = l == 1 + np.argmax(nd.sum(m, l, range(1, k + 1))); return m, m & (A.min(-1) < 175) & (A.max(-1) > 120)
