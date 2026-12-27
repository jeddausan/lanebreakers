import sys, trimesh, numpy as np
m = trimesh.load(sys.argv[1], force='mesh'); m.merge_vertices(); ps = sorted(m.split(only_watertight=False), key=lambda p: -len(p.faces)); print([(len(p.faces), p.bounds.round(2).tolist()) for p in ps[:12]])
k = trimesh.util.concatenate([p for p in ps if len(p.faces) > 1500]); print('kept', len(k.faces), 'watertight', k.is_watertight); k.export(sys.argv[2])
