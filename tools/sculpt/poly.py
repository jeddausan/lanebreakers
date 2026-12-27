import numpy as np
class Path:
    def __init__(s, q): s.q = np.asarray(q, float)
    def contains_points(s, P):
        x, y = P[:, 0], P[:, 1]; r = np.zeros(len(P), bool); q = s.q
        for (ax, ay), (bx, by) in zip(q, np.roll(q, -1, 0)):
            if ay != by: r ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
        return r
