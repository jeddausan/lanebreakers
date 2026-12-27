# place.py -- <id> <painted weapon.glb> <out.glb> <x0,y0,x1,y1 of the picture>: grip at 0, pointing the way sculpts.js expects, in the body's scale (1.9 tall)
import bpy, sys, os, json; from mathutils import Vector, Matrix; import numpy as np
cid, src, out, ext = sys.argv[sys.argv.index('--') + 1:][:4]; w = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/weapons.json'))[cid]; x0, y0, x1, y1 = map(float, ext.split(',')); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); P = np.array([v.co for v in o.data.vertices]); lo, hi = P.min(0), P.max(0); at = lambda q: Vector((lo[0] + (q[0] - x0) / (x1 - x0) * (hi[0] - lo[0]), 0, hi[2] - (q[1] - y0) / (y1 - y0) * (hi[2] - lo[2])))
side = Vector((0, 1, 0)); ff = os.path.dirname(src) + '/wlow/frame.json'
if w.get('persp'):  # directions found by persp.py, in the file's own axes
    f = json.load(open(ff)); B = lambda v: Vector((v[0], -v[2], v[1])); d, g, L, u = B(f['d']), B(f['grip']), f['length'], B(f['up'])
else:
    a, b, g = at(w['from']), at(w['to']), at(w['grip']); d = (b - a); L = d.length; d.normalize(); near = P[np.linalg.norm(P[:, [0, 2]] - np.array([g.x, g.z]), axis=1) < .12 * L]; g.y = np.median(near[:, 1]) if len(near) else 0
    u = side.cross(d) * w.get('flip', 1)  # in the picture's plane, square to d
# a gun goes on in the line of the forearm
# Blender: x right, y away, z up. In the game's file +z is forward (Blender -y) and +y is up (Blender z)
fwd, upw = (Vector((0, 0, 1)), Vector((0, -1, 0))) if w.get('upright') else (Vector((0, 0, -1)), Vector((0, -1, 0))) if w.get('gun') else (Vector((0, -1, 0)), Vector((0, 0, 1)))
R1 = Matrix((d, u, d.cross(u))).transposed(); R2 = Matrix((fwd, upw, fwd.cross(upw))).transposed(); s = w['length'] / L; o.data.transform(Matrix.Scale(s, 4) @ (R2 @ R1.inverted()).to_4x4() @ Matrix.Translation(-g)); o.data.update(); o.name = 'weapon'; print('size', np.ptp(np.array([v.co for v in o.data.vertices]), axis=0).round(2))
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_image_format='JPEG', export_jpeg_quality=88)
