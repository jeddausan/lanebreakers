"""gen.py <picture> <out.glb> [tokens] [steps] [guidance] [seed] [grid]"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from sg import *; from cond import cond; import trimesh
pic, out, tok, steps, cfg, seed, grid = (sys.argv[1:] + ['512', '20', '7', '0', '192'][len(sys.argv) - 3:])[:7]; tok, steps, seed, grid, cfg = int(tok), int(steps), int(seed), int(grid), float(cfg)
torch.set_num_threads(4); t0 = time.time(); c = cond(pic).to(torch.bfloat16); C = torch.cat([torch.zeros_like(c), c]); d = build(DiT, 'transformer', torch.bfloat16)
x = torch.randn(1, tok, 64, generator=torch.Generator().manual_seed(seed)); S = torch.linspace(1, 0, steps + 1)
with torch.inference_mode():
    for i in range(steps):
        u, v = d(x.repeat(2, 1, 1), S[i].repeat(2) * 1000, C).chunk(2); x = x + (S[i] - S[i + 1]) * (u + cfg * (v - u))
        if i % 5 == 0: print('step', i, 'std %.2f' % x.std(), 'sec', round(time.time() - t0), flush=True)
del d; torch.save(x, out + '.pt'); vae = build(VAE, 'vae'); v, f, V = mesh(vae, x, grid); m = trimesh.Trimesh(v, f)
parts = m.split(only_watertight=False); print('parts', len(parts), 'faces', len(m.faces), 'corner %.2f' % V[0, 0, 0], 'bounds', m.bounds.round(2).tolist(), 'sec', round(time.time() - t0)); m.export(out)
