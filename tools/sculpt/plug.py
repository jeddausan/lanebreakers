"""plug.py <code.pt> <out.glb>: builds the surface again, closing small pits below the ankles"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); import sg; from sg import *; from scipy import ndimage as nd; import trimesh; from skimage.measure import marching_cubes
torch.set_num_threads(4); x = torch.load(sys.argv[1]); _, _, V = mesh(build(VAE, 'vae'), x, 512); V = V.numpy(); r = 512; b = 1.005; top = int((-.78 + b) / (2 * b) * r); s = V[:, :top]; o = s > 0; c = nd.binary_closing(o, structure=nd.generate_binary_structure(3, 1), iterations=7); new = c & ~o; print('filled', new.sum())
t = s.copy(); t[new] = 4; g = nd.gaussian_filter(t.clip(-6, 6), 1.6); near = nd.binary_dilation(new, iterations=4); s[near] = g[near]; V[:, :top] = s
v, f, _, _ = marching_cubes(V, 0.0); m = trimesh.Trimesh(v / r * 2 * b - b, f[:, ::-1]); ps = m.split(only_watertight=False); m = max(ps, key=lambda p: len(p.faces)); print(len(m.faces), m.is_watertight, m.volume > 0); m.export(sys.argv[2])
