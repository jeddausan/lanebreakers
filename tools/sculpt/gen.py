"""gen.py <picture> <out.glb> [tokens] [steps] [guidance] [seed] [grid]"""
import sys, time, os; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from sg import *; from cond import cond; import trimesh
pic, out, tok, steps, cfg, seed, grid = (sys.argv[1:] + ['512', '20', '7', '0', '192'][len(sys.argv) - 3:])[:7]; tok, steps, seed, grid, cfg = int(tok), int(steps), int(seed), int(grid), float(cfg)
torch.set_num_threads(4); t0 = time.time(); half = out + '.part'; done = os.path.exists(out + '.pt')
if not done: c = cond(pic).to(torch.bfloat16); C = torch.cat([torch.zeros_like(c), c]); d = build(DiT, 'transformer', torch.bfloat16)
x = torch.randn(1, tok, 64, generator=torch.Generator().manual_seed(seed)); S = torch.linspace(1, 0, steps + 1); first = 0
if done: x = torch.load(out + '.pt')
elif os.path.exists(half): first, x = torch.load(half); print('carrying on from step', first, flush=True)  # an interrupted run
with torch.inference_mode():
    for i in range(steps, steps) if done else range(first, steps):
        u, v = d(x.repeat(2, 1, 1), S[i].repeat(2) * 1000, C).chunk(2); x = x + (S[i] - S[i + 1]) * (u + cfg * (v - u))
        if i % 4 == 3: torch.save((i + 1, x), half + '~'); os.replace(half + '~', half)
        if i % 5 == 0: print('step', i, 'std %.2f' % x.std(), 'sec', round(time.time() - t0), flush=True)
if not done: del d; torch.save(x, out + '.pt~'); os.replace(out + '.pt~', out + '.pt')
if os.path.exists(half): os.remove(half)
vae = build(VAE, 'vae'); v, f, V = mesh(vae, x, grid); m = trimesh.Trimesh(v, f)
parts = m.split(only_watertight=False); print('parts', len(parts), 'faces', len(m.faces), 'corner %.2f' % V[0, 0, 0], 'bounds', m.bounds.round(2).tolist(), 'sec', round(time.time() - t0)); m.export(out)

if out.endswith('front.glb'):  # closes small pits under the shoes without working the surface out twice
    from scipy import ndimage as nd; from skimage.measure import marching_cubes
    V = V.numpy(); r = grid; b = 1.005; top = int((-.78 + b) / (2 * b) * r); s = V[:, :top]; o = s > 0; c = nd.binary_closing(o, structure=nd.generate_binary_structure(3, 1), iterations=7); new = c & ~o
    t = s.copy(); t[new] = 4; g = nd.gaussian_filter(t.clip(-6, 6), 1.6); near = nd.binary_dilation(new, iterations=4); s[near] = g[near]; V[:, :top] = s; v, f, _, _ = marching_cubes(V, 0.0); m = trimesh.Trimesh(v / r * 2 * b - b, f[:, ::-1]); ps = m.split(only_watertight=False); m = max(ps, key=lambda p: len(p.faces)); m.export(out.replace('front.glb', 'high.glb')); print('closed', new.sum())
