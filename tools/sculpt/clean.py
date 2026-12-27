import sys, trimesh, numpy as np
m = trimesh.load(sys.argv[1], force='mesh'); m.merge_vertices(); ps = sorted(m.split(only_watertight=False), key=lambda p: -len(p.faces)); print([(len(p.faces), p.bounds.round(2).tolist()) for p in ps[:12]])
if 'solid' in sys.argv:  # only the biggest piece, filled and smoothed: for fire
    from scipy import ndimage as nd; from skimage.measure import marching_cubes
    q = max(ps, key=lambda p: len(p.faces)); g = q.extents.max() / 120; v = q.voxelized(g).fill(); a = np.pad(v.matrix, 5); a = nd.binary_fill_holes(nd.binary_closing(a, iterations=3)); f = nd.gaussian_filter(a.astype(np.float32), 1.6); vs, fs, _, _ = marching_cubes(f, .42); w = trimesh.transform_points(vs - 5, v.transform); o = trimesh.Trimesh(w, fs[:, ::-1]); o = max(o.split(only_watertight=False), key=lambda p: len(p.faces)); o.fix_normals(); print('solid', len(o.faces), o.volume > 0); o.export(sys.argv[2]); sys.exit()
k = trimesh.util.concatenate([p for p in ps if len(p.faces) > 1500]); print('kept', len(k.faces), 'watertight', k.is_watertight); k.export(sys.argv[2])
