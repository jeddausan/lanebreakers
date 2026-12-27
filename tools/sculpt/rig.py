# rig.py -- <id> <painted body.glb> <front.png> <out.glb>: joints from specs.json, weights from the parts of the body, feet at 0, 1.9 tall
import bpy, sys, os, json, math; here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); from mathutils import Vector, Matrix; import numpy as np; from parts import Parts, nearest
cid, src, out, ext = sys.argv[sys.argv.index('--') + 1:][:4]; S = json.load(open(here + '/specs.json'))[cid]; x0, y0, x1, y1 = map(float, ext.split(',')); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
def only(*a):
    bpy.ops.object.select_all(action='DESELECT')
    for x in a: x.select_set(True)
    bpy.context.view_layer.objects.active = a[-1]
only(o); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
C = np.array([v.co for v in o.data.vertices]); k = (y1 - y0) / np.ptp(C[:, 2]); mx = (C[:, 0].min() + C[:, 0].max()) / 2; zb = C[:, 2].min(); Q = np.stack([(C[:, 0] - mx) * k + (x0 + x1) / 2, y1 - (C[:, 2] - zb) * k, -C[:, 1] * k], -1); o.data.calc_loop_triangles(); tr = Q[np.array([t.vertices for t in o.data.loop_triangles])]; rg = np.random.default_rng(1); ab = rg.random((60, len(tr), 2)); ab = np.where(ab.sum(-1, keepdims=True) > 1, 1 - ab, ab); dense = (tr[None, :, 0] + ab[..., :1] * (tr[None, :, 1] - tr[None, :, 0]) + ab[..., 1:] * (tr[None, :, 2] - tr[None, :, 0])).reshape(-1, 3); pt = Parts(S, *dense.T); part = pt.of(Q); n = len(Q); names = ['pelvis', 'chest', 'head', 'thighL', 'shinL', 'thighR', 'shinR', 'upperL', 'foreL', 'upperR', 'foreR']; ix = names.index
f = 1.9 / np.ptp(C[:, 2]); W3 = lambda q: Vector((((q[0] - S['c']) / k) * f, (-q[2] / k) * f, (y1 - q[1]) / k * f)); bz = pt.bodyz; cz = pt.front(S['c'], S['chest']) - S.get('chestDeep', 110)
J = {'pelvis': W3((S['c'], S['pelvis'], bz)), 'chest': W3((S['c'], S['chest'], cz)), 'head': W3((S['c'], S['neck'], S.get('neckz', 0) + cz))}; up = {'pelvis': None, 'chest': 'pelvis', 'head': 'chest'}
for s in 'LR': a, l = pt.J['arm' + s], pt.J['leg' + s]; J['upper' + s], J['fore' + s], J['held' + s] = W3(a[0]), W3(a[1]), W3(a[2]); J['thigh' + s], J['shin' + s] = W3(l[0]), W3(l[1]); up.update({'upper' + s: 'chest', 'fore' + s: 'upper' + s, 'held' + s: 'fore' + s, 'thigh' + s: 'pelvis', 'shin' + s: 'thigh' + s})
# weights by hand, then smoothed over the surface
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)); W = np.zeros((n, len(names))); y = Q[:, 1]; b = part['body']; up_ = 1 - sm(y, S['chest'] - 30, S['pelvis'] + 10); W[:, ix('chest')] = up_; W[:, ix('pelvis')] = 1 - up_
hip = S['legR'][0][1]; hem = b & (y > S['pelvis']); give = np.interp(y, [S['pelvis'] + 20, hip, hip + 350], [0, .25, S.get('swing', .6)]) * hem; r = sm(Q[:, 0] - S['c'], -70, 70); W *= (1 - give)[:, None]; W[:, ix('thighL')] += give * r; W[:, ix('thighR')] += give * (1 - r)
if S.get('back0'): bk = hem & (Q[:, 2] < bz - S['back0']); W[bk] = 0; W[bk, ix('pelvis')] = 1  # a cape hangs from the body and does not follow the legs
for s in 'LR':
    m = part['arm' + s]; t = part['armat' + s][m]; e = sm(t, .82, 1.18); q = np.zeros((m.sum(), len(names))); q[:, ix('fore' + s)] = e; q[:, ix('upper' + s)] = 1 - e; root = 1 - sm(t, -.12, .12); q *= (1 - root)[:, None]; q[:, ix('chest')] += root; W[m] = q
    m = part['leg' + s]; t = part['legat' + s][m]; e = sm(t, .85, 1.15); q = np.zeros((m.sum(), len(names))); q[:, ix('shin' + s)] = e; q[:, ix('thigh' + s)] = 1 - e; root = 1 - sm(t, -.1, .3); q *= (1 - root)[:, None]; q[:, ix('pelvis')] += root; W[m] = q
h = part['head']; W[h] = 0; nk = sm(y[h], S['neck'] - 12, S['neck'] + 25); W[h, ix('head')] = 1 - nk; W[h, ix('chest')] += nk
E = np.array([e.vertices for e in o.data.edges]); deg = np.bincount(E.ravel(), minlength=n)[:, None]; locked = h & (y < S['neck'] - 45)
for i in range(S.get('soft', 7)): N = np.zeros_like(W); np.add.at(N, E[:, 0], W[E[:, 1]]); np.add.at(N, E[:, 1], W[E[:, 0]]); W = np.where(locked[:, None], W, .5 * W + .5 * N / np.maximum(deg, 1))
key = {}; [key.setdefault(tuple(np.round(p, 5)), []).append(j) for j, p in enumerate(C)]
for js in key.values():
    if len(js) > 1: W[js] = W[js].mean(0)
drop = np.argsort(W, 1)[:, :-4]; np.put_along_axis(W, drop, 0, 1); W /= W.sum(1, keepdims=True); o.vertex_groups.clear(); gs = [o.vertex_groups.new(name=m) for m in names]
for j, r in enumerate(W):
    for q in np.nonzero(r > .004)[0]: gs[q].add([j], float(r[q]), 'REPLACE')
o.data.transform(Matrix.Scale(f, 4) @ Matrix.Translation((-(mx + (S['c'] - (x0 + x1) / 2) / k), 0, -zb)))
A = bpy.data.objects.new('rig', bpy.data.armatures.new('rig')); bpy.context.scene.collection.objects.link(A); only(A); bpy.ops.object.mode_set(mode='EDIT'); eb = A.data.edit_bones
for m, h in J.items(): b = eb.new(m); b.head = h; b.tail = h + Vector((0, 0, .08)); b.roll = 0; b.use_deform = not m.startswith('held')
for m, p in up.items():
    if p: eb[m].parent = eb[p]
bpy.ops.object.mode_set(mode='OBJECT'); o.parent = A; md = o.modifiers.new('rig', 'ARMATURE'); md.object = A
a = J['upperR'] - J['foreR']; g = J['foreR'] - J['heldR']; sp = {s: round(math.atan2(abs(J['fore' + s].x - J['upper' + s].x), J['upper' + s].z - J['fore' + s].z), 2) for s in 'LR'}; print(cid, 'spread', sp, 'elbow', {s: round(math.atan2(abs(J['held' + s].x - J['fore' + s].x), J['fore' + s].z - J['held' + s].z), 2) for s in 'LR'}, {m: tuple(round(q, 2) for q in v) for m, v in J.items()})
if '--save' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=out.replace('.glb', '.blend'))
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); A.select_set(True); bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_animations=False, export_yup=True)
