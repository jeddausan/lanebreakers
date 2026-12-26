import bpy, sys, math; from mathutils import Vector
src, out = sys.argv[sys.argv.index('--') + 1:][:2]; turn = [float(a) for a in sys.argv[sys.argv.index('--') + 3:]] or [0, 90, 180, 40]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
P = [o.matrix_world @ Vector(b) for o in obs for b in o.bound_box]; lo = Vector(min(p[i] for p in P) for i in range(3)); hi = Vector(max(p[i] for p in P) for i in range(3)); mid = (lo + hi) / 2; s = bpy.context.scene
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(hi - lo) * 1.06; s.render.engine = 'CYCLES'; s.cycles.samples = 12; s.cycles.use_denoising = True; s.cycles.max_bounces = 2; s.view_settings.view_transform = 'Standard'; s.render.resolution_x, s.render.resolution_y = 520, 760
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(L); L.data.energy = 2.6; L.data.angle = .15
for o in obs:
    if not o.data.materials: g = bpy.data.materials.new('g'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.55, .55, .55, 1); g.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .7; o.data.materials.append(g)
for a in turn:
    r = math.radians(a); D = Vector((math.sin(r), -math.cos(r), 0)); cam.location = mid + D * 10; cam.rotation_euler = (-D).to_track_quat('-Z', 'Y').to_euler(); L.rotation_euler = (math.radians(50), 0, r + math.radians(-35)); s.render.filepath = f'{out}-{int(a)}.png'; bpy.ops.render.render(write_still=True)
