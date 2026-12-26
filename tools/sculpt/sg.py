"""A small CPU runner for the TripoSG weights (VAST-AI/TripoSG, MIT). Written from the published settings and layer names."""
import math, os, torch, torch.nn as nn, torch.nn.functional as F, numpy as np
from safetensors.torch import load_file
W = os.environ['TRIPOSG']  # folder holding transformer/, vae/ and image_encoder_dinov2/ from huggingface.co/VAST-AI/TripoSG
class RMS(nn.Module):
    def __init__(s, d): super().__init__(); s.weight = nn.Parameter(torch.ones(d))
    def forward(s, x): return (x * torch.rsqrt(x.float().pow(2).mean(-1, keepdim=True) + 1e-6).to(x.dtype)) * s.weight
class Attn(nn.Module):
    def __init__(s, d, heads, kv=None, qk=False, cross_norm=False):
        super().__init__(); s.h = heads; s.cross = kv is not None; kv = kv or d
        s.to_q, s.to_k, s.to_v = nn.Linear(d, d, bias=False), nn.Linear(kv, d, bias=False), nn.Linear(kv, d, bias=False); s.to_out = nn.ModuleList([nn.Linear(d, d)])
        s.norm_q, s.norm_k = (RMS(d // heads), RMS(d // heads)) if qk else (None, None); s.norm_cross = nn.LayerNorm(kv) if cross_norm else None
    def forward(s, x, c=None):
        c = x if c is None else c
        if s.norm_cross is not None: c = s.norm_cross(c)
        # The stored weights are fused per head: self attention is q k v, q k v ... and cross attention is k v, k v ...
        q, k, v = s.to_q(x), s.to_k(c), s.to_v(c); h = lambda t, n: t.unflatten(-1, (s.h, n, -1))
        if s.cross: q = q.unflatten(-1, (s.h, -1)); k, v = h(torch.cat([k, v], -1), 2).unbind(-2)
        else: q, k, v = h(torch.cat([q, k, v], -1), 3).unbind(-2)
        q, k, v = (t.transpose(1, 2) for t in (q, k, v))
        if s.norm_q is not None: q, k = s.norm_q(q), s.norm_k(k)
        return s.to_out[0](F.scaled_dot_product_attention(q, k, v).transpose(1, 2).flatten(2))
class Proj(nn.Module):
    def __init__(s, a, b): super().__init__(); s.proj = nn.Linear(a, b)
    def forward(s, x): return F.gelu(s.proj(x))
class FF(nn.Module):
    def __init__(s, d): super().__init__(); s.net = nn.ModuleList([Proj(d, d * 4), nn.Identity(), nn.Linear(d * 4, d)])
    def forward(s, x): return s.net[2](s.net[0](x))
class Block(nn.Module):
    def __init__(s, d, heads, self_=True, cross=None, qk=False, cross_norm=False, skip=False):
        super().__init__()
        if self_: s.norm1, s.attn1 = nn.LayerNorm(d), Attn(d, heads, qk=qk)
        if cross: s.norm2, s.attn2 = nn.LayerNorm(d), Attn(d, heads, cross, qk, cross_norm)
        s.norm3, s.ff = nn.LayerNorm(d), FF(d); s.self_, s.cross = self_, cross
        if skip: s.skip_linear, s.skip_norm = nn.Linear(d * 2, d), nn.LayerNorm(d)
    def forward(s, x, c=None, skip=None):
        if skip is not None: x = s.skip_norm(s.skip_linear(torch.cat([skip, x] if SKIP_FIRST else [x, skip], -1)))
        if s.self_: x = x + s.attn1(s.norm1(x))
        if s.cross: x = x + s.attn2(s.norm2(x), c)
        return x + s.ff(s.norm3(x))
SKIP_FIRST = True
def embed(p): f = p[..., None] * (2.0 ** torch.arange(8)); f = f.flatten(-2); return torch.cat([p, f.sin(), f.cos()], -1)
class Enc(nn.Module):
    def __init__(s): super().__init__(); s.proj_in = nn.Linear(54, 512); s.blocks = nn.ModuleList([Block(512, 8, False, 512, cross_norm=True)] + [Block(512, 8) for _ in range(8)]); s.norm_out = nn.LayerNorm(512)
    def forward(s, q, x):
        q, x = s.proj_in(q), s.proj_in(x)
        for b in s.blocks: q = b(q, x)
        return s.norm_out(q)
class Dec(nn.Module):
    def __init__(s): super().__init__(); s.blocks = nn.ModuleList([Block(1024, 8) for _ in range(16)] + [Block(1024, 8, False, 1024, cross_norm=True)]); s.proj_query = nn.Linear(51, 1024); s.norm_out = nn.LayerNorm(1024); s.proj_out = nn.Linear(1024, 1)
    def prep(s, z):
        for b in s.blocks[:-1]: z = b(z)
        return z
    def query(s, p, kv): return s.proj_out(s.norm_out(s.blocks[-1](s.proj_query(embed(p)), kv)))[..., 0]
class VAE(nn.Module):
    def __init__(s): super().__init__(); s.encoder, s.decoder = Enc(), Dec(); s.quant = nn.Linear(512, 128); s.post_quant = nn.Linear(64, 1024)
class DiT(nn.Module):
    def __init__(s, d=2048, n=21):
        super().__init__(); s.n = n; s.proj_in = nn.Linear(64, d); s.time_proj = nn.ModuleDict({'linear_1': nn.Linear(d, d * 4), 'linear_2': nn.Linear(d * 4, d)})
        s.blocks = nn.ModuleList([Block(d, 16, True, 1024, qk=True, skip=i > n // 2) for i in range(n)]); s.norm_out = nn.LayerNorm(d); s.proj_out = nn.Linear(d, 64)
    def forward(s, x, t, c):
        dt = s.proj_in.weight.dtype; a = t[:, None].float() * torch.exp(-math.log(10000) * torch.arange(1024) / 1024)
        e = s.time_proj['linear_2'](F.gelu(s.time_proj['linear_1'](torch.cat([a.sin(), a.cos()], -1).to(dt))))[:, None]
        T = x.shape[1]; x = torch.cat([e, s.proj_in(x.to(dt))], 1); keep = []
        for i, b in enumerate(s.blocks):
            x = b(x, c, keep.pop() if i > s.n // 2 else None)
            if i < s.n // 2: keep.append(x)
        return s.proj_out(s.norm_out(x))[:, -T:].float()
def build(cls, f, dtype=torch.float32):
    with torch.device('meta'): m = cls()
    sd = {k: v.to(dtype) for k, v in load_file(f'{W}/{f}/diffusion_pytorch_model.safetensors').items()}
    m.load_state_dict(sd, strict=True, assign=True); return m.eval()
def fps(p, n):
    i = torch.zeros(n, dtype=torch.long); d = torch.full((len(p),), 1e9)
    for k in range(n): d = torch.minimum(d, ((p - p[i[k]]) ** 2).sum(-1)); i[min(k + 1, n - 1)] = d.argmax() if k + 1 < n else i[n - 1]
    return i
@torch.inference_mode()
def mesh(vae, z, res=256, b=1.005, coarse=64, log=print):
    """Marching cubes: every point on a coarse grid, then only near the surface on finer ones."""
    from skimage.measure import marching_cubes
    kv = vae.decoder.prep(vae.post_quant(z)); lin = lambda r: torch.linspace(-b, b, r + 1)
    kv = kv.to(torch.bfloat16); dec = vae.decoder; dec.blocks[-1].to(torch.bfloat16)
    def ask(P): return torch.cat([dec.proj_out(dec.norm_out(dec.blocks[-1](dec.proj_query(embed(p))[None].to(torch.bfloat16), kv).float()))[0, :, 0] for p in P.split(20000)])
    r = coarse; g = lin(r); V = ask(torch.stack(torch.meshgrid(g, g, g, indexing='ij'), -1).view(-1, 3)).view(r + 1, r + 1, r + 1)
    while r < res:
        r *= 2; U = F.interpolate(V[None, None], size=(r + 1,) * 3, mode='trilinear', align_corners=True)[0, 0]
        s = (U > 0).float()[None, None]; near = (F.max_pool3d(s, 5, 1, 2) != -F.max_pool3d(-s, 5, 1, 2))[0, 0]
        g = lin(r); idx = near.nonzero(); log('grid', r, 'points', len(idx)); U[near] = ask(g[idx]); V = U
    out = V[0, 0, 0] > 0; v, f, _, _ = marching_cubes(V.numpy(), 0.0); dec.blocks[-1].float()
    return v / r * 2 * b - b, (f if out else f[:, ::-1]).copy(), V
