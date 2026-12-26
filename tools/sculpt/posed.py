import bpy, sys, json, math; from mathutils import Vector, Matrix
body, harp, poses, out = sys.argv[sys.argv.index('--') + 1:][:4]; SPREAD = .40; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=body); A = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]; me = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent == A or o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)][0]; be = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=harp); H = [o for o in set(bpy.data.objects) - be if o.type == 'MESH'][0]
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o not in (me, H): o.hide_render = True
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 14; s.cycles.use_denoising = True; s.cycles.max_bounces = 2; s.view_settings.view_transform = 'Standard'; s.render.resolution_x, s.render.resolution_y = 520, 600; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(L); L.data.energy = 2.6; L.data.angle = .15; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.9
three = lambda x, y, z: Matrix.Rotation(x, 3, 'X') @ Matrix.Rotation(y, 3, 'Y') @ Matrix.Rotation(z, 3, 'Z')
H.parent = None; H.rotation_mode = 'QUATERNION'
for name, P in json.load(open(poses)).items():
    for k, r in P.items():
        r = list(r)
        if k == 'upperL': r[2] -= SPREAD
        if k == 'upperR': r[2] += SPREAD
        b = A.pose.bones[k]; b.rotation_mode = 'QUATERNION'; b.rotation_quaternion = three(*r).to_quaternion()
    bpy.context.view_layer.update(); m = A.matrix_world @ A.pose.bones['held'].matrix; rest = A.data.bones['held'].matrix_local.to_3x3(); H.matrix_world = Matrix.Translation(m.translation) @ (m.to_3x3() @ rest.inverted()).to_4x4()
    for a in (25, 160):
        r = math.radians(a); D = Vector((math.sin(r), -math.cos(r), .25)).normalized(); cam.location = Vector((0, 0, 1.05)) + D * 10; cam.rotation_euler = (-D).to_track_quat('-Z', 'Y').to_euler(); L.rotation_euler = (math.radians(45), 0, r + math.radians(-35)); s.render.filepath = f'{out}-{name}-{a}.png'; bpy.ops.render.render(write_still=True)
