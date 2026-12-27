"""Which part of the body each point belongs to, from the measurements in specs.json (front-view pixels). Used for painting and for the joints."""
import numpy as np; from poly import Path
def nearest(P, line, r):  # distance from a chain of points in units of its radius there, which piece, how far along
    best = np.full(len(P), 1e9); seg = np.zeros(len(P), int); at = np.zeros(len(P))
    for i in range(len(line) - 1):
        a, b = line[i], line[i + 1]; d = b - a; t = ((P - a) @ d / (d @ d)); tc = t.clip(0, 1); dist = np.linalg.norm(P - a - tc[:, None] * d, axis=1) / (r[i] + tc * (r[i + 1] - r[i])); k = dist < best; best[k] = dist[k]; seg[k] = i; at[k] = t[k]
    return best, seg, at
class Parts:
    """q(P) gives (x, y) in the picture; z is depth in the same pixels, bigger towards the viewer"""
    def __init__(s, S, x, y, z):
        s.S = S; s.V = np.stack([x, y, z], -1); s.J = {}; r = S.get('armr', [80, 72, 72]); s.armr = r
        for k in 'RL':
            s.J['arm' + k] = np.array([[*p, s.front(*p) - w * .55] for p, w in zip(S['arm' + k], r)])
            leg = S['leg' + k]; foot = s.V[(abs(s.V[:, 1] - leg[2][1] + 15) < 12) & (abs(s.V[:, 0] - leg[2][0]) < 45)][:, 2]; fz = (np.percentile(foot, 5) + np.percentile(foot, 95)) / 2; hz = s.front(S['c'], S['pelvis']) - S.get('deep', 95); s.J['leg' + k] = np.array([[*p, hz + (fz - hz) * t] for p, t in zip(leg, (0, .5, 1))])
        s.bodyz = hz
    def front(s, x, y, r=14): k = (abs(s.V[:, 0] - x) < r) & (abs(s.V[:, 1] - y) < r); return np.percentile(s.V[k][:, 2], 97) if k.any() else s.front(x, y, r + 8)
    def of(s, P):
        S = s.S; o = {}; xy = P[:, :2]
        for k in 'RL':
            d, seg, at = nearest(P, s.J['arm' + k], s.armr); L = s.J['arm' + k]; e = L[2] - L[1]; hand = ((P - L[2]) @ e / np.linalg.norm(e)); o['arm' + k] = Path(S['poly' + k]).contains_points(xy) & ((d < 1.25) | (hand > -20) & (d < 2.2)); o['armat' + k] = seg + at
            d, seg, at = nearest(P, s.J['leg' + k], [S.get('legr', 78)] * 3); o['leg' + k] = (P[:, 1] > S['legR'][0][1]) & ((d < 1) | (P[:, 1] > S.get('hem', S['legR'][2][1] - 60))) & ((P[:, 0] < S['c']) == (k == 'R')); o['legat' + k] = seg + at
        for q, z in S.get('cape', [[], []])[1]:  # a cape hangs from the back, never from an arm or a leg
            k = Path(q).contains_points(xy) & (-P[:, 2] > z); [o.__setitem__(n, o[n] & ~k) for n in ('armR', 'armL', 'legR', 'legL')]
        o['head'] = Path(S['head']).contains_points(xy) & ~o['armR'] & ~o['armL']; o['body'] = ~(o['armR'] | o['armL'] | o['legR'] | o['legL'] | o['head']); return o
