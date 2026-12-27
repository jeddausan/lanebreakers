# rig.py -- <body.glb> <harpoon.glb> <out body.glb> <out harpoon.glb>
import bpy, sys, math; from mathutils import Vector, Matrix; import numpy as np
src, hs, out, hout = sys.argv[sys.argv.index('--') + 1:][:4]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
def only(*a):
    bpy.ops.object.select_all(action='DESELECT')
    for x in a: x.select_set(True)
    bpy.context.view_layer.objects.active = a[-1]
only(o); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT'); print('points', len(o.data.vertices)); lo = min(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Translation((0, 0, -lo))); C = np.array([v.co for v in o.data.vertices])
Y = lambda py: .95 - (py - 107) / 734 - lo; X = lambda d: d / 734
def J(px, py, r=.07):  # a joint seen in the front picture, set in the middle of the body there
    x, z = X(px), Y(py); n = C[(abs(C[:, 0] - x) < r) & (abs(C[:, 2] - z) < .05)]; return Vector((x, (n[:, 1].min() + n[:, 1].max()) / 2, z))
c = lambda py: Vector((0, J(0, py, .1).y, Y(py))); B = {'pelvis': (c(850), c(700), None), 'chest': (c(660), c(400), 'pelvis'), 'head': (c(345), c(130), 'chest')}
for s, k in (('L', 1), ('R', -1)):
    B['upper' + s] = (J(k * 152, 405), J(k * 232, 590), 'chest'); B['fore' + s] = (J(k * 232, 590), J(k * 262, 900), 'upper' + s); B['thigh' + s] = (J(k * 82, 930), J(k * 105, 1130), 'pelvis'); B['shin' + s] = (J(k * 105, 1130), J(k * 118, 1440), 'thigh' + s)
for k, v in B.items(): print(k, tuple(round(a, 2) for a in v[0]))
A = bpy.data.objects.new('rig', bpy.data.armatures.new('rig')); bpy.context.scene.collection.objects.link(A); only(A); bpy.ops.object.mode_set(mode='EDIT'); eb = A.data.edit_bones
for k, (h, t, p) in B.items(): b = eb.new(k); b.head, b.tail = h, t
for k, (h, t, p) in B.items():
    if p: eb[k].parent = eb[p]
bpy.ops.object.mode_set(mode='OBJECT'); only(o, A); bpy.ops.object.parent_set(type='ARMATURE_AUTO')
# weights: tidy up, let the coat hang from the hips
G = {g.name: g.index for g in o.vertex_groups}; names = list(B); W = np.zeros((len(C), len(names)))
for v in o.data.vertices:
    for g in v.groups:
        n = o.vertex_groups[g.group].name
        if n in names: W[v.index, names.index(n)] = g.weight
i = names.index; print('without weight', int((W.sum(1) < .01).sum()))
Z = C[:, 2]; ax = abs(C[:, 0]); arm = [i(n) for n in ('upperL', 'upperR', 'foreL', 'foreR')]; leg = [i(n) for n in ('thighL', 'thighR', 'shinL', 'shinR')]
fx = ax * 734; top = np.interp(-Z, [-Y(365), -Y(520), -Y(650), -Y(720), -Y(780), -Y(965)], [150, 160, 165, 188, 203, 203]); isarm = (Z < Y(440)) & (Z > Y(965)) & (fx > top); skirt = ~isarm & (Z < Y(700)) & (Z > Y(1064)); rad = np.hypot(C[:, 0], C[:, 1])
for a in arm: W[~isarm & (Z < Y(470)), a] = 0
for a in list(leg) + [i('pelvis')]: W[isarm, a] = 0
W[isarm & (Z < Y(520)), i('chest')] = 0; W[~isarm & (Z > Y(700)), leg[0]:leg[0] + 0] = 0
for a in leg: W[Z > Y(760), a] = 0
for a in (i('shinL'), i('shinR')): W[Z > Y(1000), a] = 0
hem = skirt & (rad > .13); share = np.interp(-Z, [-Y(720), -Y(1050)], [1., .45]); lw = W[:, leg].sum(1); W[hem] *= (1 - share[hem])[:, None] / np.maximum(W[hem].sum(1), 1e-6)[:, None]; W[hem, i('pelvis')] += share[hem]
W[Z > Y(300)] = 0; W[Z > Y(300), i('head')] = 1
empty = W.sum(1) < .01
if empty.any():
    from mathutils.kdtree import KDTree
    ok = np.where(~empty)[0]; kd = KDTree(len(ok)); [kd.insert(C[j], int(j)) for j in ok]; kd.balance()
    for j in np.where(empty)[0]: W[j] = W[kd.find(C[j])[1]]
# smooth over the surface so joints bend softly
E = np.array([e.vertices for e in o.data.edges]); deg = np.bincount(E.ravel(), minlength=len(C))[:, None]
for _ in range(5): N = np.zeros_like(W); np.add.at(N, E[:, 0], W[E[:, 1]]); np.add.at(N, E[:, 1], W[E[:, 0]]); W = .5 * W + .5 * N / np.maximum(deg, 1)
# the unwrap's seams split vertices: give copies at one place the same weights
key = {}; [key.setdefault(tuple(np.round(p, 5)), []).append(j) for j, p in enumerate(C)]
for js in key.values():
    if len(js) > 1: W[js] = W[js].mean(0)
drop = np.argsort(W, 1)[:, :-4]; np.put_along_axis(W, drop, 0, 1); W /= W.sum(1, keepdims=True); o.vertex_groups.clear(); gs = [o.vertex_groups.new(name=n) for n in names]
for j, r in enumerate(W):
    for q in np.nonzero(r > .004)[0]: gs[q].add([j], float(r[q]), 'REPLACE')
# same joints, but every bone upright: at rest each joint then has no rotation of its own, as in the game's rigs
hand = J(-268, 850); only(A); bpy.ops.object.mode_set(mode='EDIT'); eb = A.data.edit_bones
for k in B: h = eb[k].head.copy(); eb[k].use_connect = False; eb[k].tail = h + Vector((0, 0, .08)); eb[k].roll = 0
b = eb.new('held'); b.head = hand; b.tail = hand + Vector((0, 0, .08)); b.parent = eb['foreR']; b.use_deform = False; bpy.ops.object.mode_set(mode='OBJECT'); print('held', tuple(round(a, 2) for a in hand))
bpy.ops.wm.save_as_mainfile(filepath=out.replace('.glb', '.blend')); only(o, A); bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_animations=False, export_yup=True)
# harpoon: upright, point up, gripped at the origin, a little longer than he is tall (as on the sheet)
before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=hs); h = [q for q in set(bpy.data.objects) - before if q.type == 'MESH'][0]; only(h); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); P = np.array([v.co for v in h.data.vertices])
tip = P[P[:, 0].argmin()]; end = P[P[:, 0].argmax()]; d = Vector(tip - end); L = d.length; R = Matrix.Rotation(math.atan2(d.x, d.z), 4, Vector((0, -1, 0))); h.data.transform(R.inverted() if (R @ d).normalized().z < .99 else R); P = np.array([v.co for v in h.data.vertices]); print('points up', P[:, 2].max() - P[:, 2].min(), 'of', L)
k = 2.0 / L; t = P[:, 2].min() + .62 * (P[:, 2].max() - P[:, 2].min()); shaft = P[abs(P[:, 2] - t - .1 / k) < .06 / k]; mx = np.median(shaft[:, 0][shaft[:, 0] > -9]); near = P[(P[:, 2] > P[:, 2].min() + .35 * L) & (P[:, 2] < P[:, 2].min() + .45 * L)]
h.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-mx, -np.median(P[:, 1]), -(P[:, 2].min() + .45 * L)))); h.name = 'harpoon'; only(h); bpy.ops.export_scene.gltf(filepath=hout, use_selection=True, export_image_format='JPEG', export_jpeg_quality=88)
