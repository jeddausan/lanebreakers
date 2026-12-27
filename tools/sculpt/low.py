# low.py -- <high.glb> <out folder> <triangles> <texture size>: smaller mesh, UVs, baked normal and shade maps
import bpy, sys, math, os, time
src, out, tris, size = sys.argv[sys.argv.index('--') + 1:][:4]; tris, size = int(tris), int(size); os.makedirs(out, exist_ok=True); t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); hi = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]; C = bpy.context
def only(*obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    C.view_layer.objects.active = obs[-1]
only(hi); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.shade_smooth(); bpy.ops.object.duplicate(); lo = C.view_layer.objects.active; lo.name = 'low'
# keep more triangles in the head and hands than in the coat and boots
n = len(lo.data.polygons); zs = [v.co.z for v in lo.data.vertices]; a, b = min(zs), max(zs); g = lo.vertex_groups.new(name='less')
for v in lo.data.vertices: h = (v.co.z - a) / (b - a); g.add([v.index], .25 if h > .83 and '--even' not in sys.argv else 1.0, 'REPLACE')
m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.vertex_group = 'less'; m.vertex_group_factor = 1.0; bpy.ops.object.modifier_apply(modifier='d')
for _ in range(3):
    k = len(lo.data.loop_triangles) if lo.data.loop_triangles else len(lo.data.polygons)
    if k > tris: m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = tris / k * .998; bpy.ops.object.modifier_apply(modifier='d'); lo.data.calc_loop_triangles()
lo.vertex_groups.clear(); lo.data.materials.clear(); print('triangles', len(lo.data.polygons), round(time.time() - t0))
def uvmode(*ops):
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    for f in ops: f()
    bpy.ops.object.mode_set(mode='OBJECT')
def overlaps():  # triangles from different places that share texels
    import numpy as np
    me = lo.data; uv = np.empty(len(me.loops) * 2); me.uv_layers.active.data.foreach_get('uv', uv); T = uv.reshape(-1, 3, 2) * 1024; own = -np.ones((1025, 1025), int); bad = set(); C = np.array([p.center for p in me.polygons])
    for i, (a, b, c) in enumerate(T):
        x0, y0 = np.floor(T[i].min(0)).astype(int); x1, y1 = np.ceil(T[i].max(0)).astype(int); X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-6: continue
        v = ((X + .5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y + .5 - a[1])) / d; w = ((b[0] - a[0]) * (Y + .5 - a[1]) - (X + .5 - a[0]) * (b[1] - a[1])) / d; k = (v > .02) & (w > .02) & (v + w < .98); y, x = Y[k].clip(0, 1024), X[k].clip(0, 1024); o = own[y, x]; o = o[o >= 0]
        if len(o) and (np.linalg.norm(C[o] - C[i], axis=1) > .03).any(): bad.add(i)
        else: own[y, x] = i
    return bad, (own >= 0).mean()
pack = lambda: bpy.ops.uv.pack_islands(margin=.003, rotate=True, scale=True, shape_method='CONCAVE')
lo.data.uv_layers.new(name='UVMap')
uvmode(lambda: bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.002, area_weight=.3), bpy.ops.uv.average_islands_scale, pack)
for turn in range(6):
    bad, used = overlaps(); print('overlapping', len(bad), 'texture used %.2f' % used)
    if not bad: break
    d = lo.data.uv_layers.active.data
    for i in bad:
        for l in lo.data.polygons[i].loop_indices: d[l].uv.x += 3 + turn
    uvmode(bpy.ops.uv.average_islands_scale, pack)
mat = bpy.data.materials.new('low'); mat.use_nodes = True; nt = mat.node_tree; lo.data.materials.append(mat); s = C.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24
b = s.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .012; b.max_ray_distance = .03; b.margin = 8
for kind, name in (('NORMAL', 'normal'), ('AO', 'ao')):
    im = bpy.data.images.new(name, size, size); im.colorspace_settings.name = 'Non-Color'; nd = nt.nodes.new('ShaderNodeTexImage'); nd.image = im; nt.nodes.active = nd; only(hi, lo); bpy.ops.object.bake(type=kind); im.filepath_raw = f'{out}/{name}.png'; im.file_format = 'PNG'; im.save(); print(kind, round(time.time() - t0))
for q in lo.data.polygons: q.use_smooth = True
nt.links.new(nd.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); only(lo); bpy.ops.export_scene.gltf(filepath=f'{out}/low.glb', use_selection=True, export_apply=True); bpy.ops.wm.save_as_mainfile(filepath=f'{out}/low.blend')
