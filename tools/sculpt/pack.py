# pack.py -- <folder> <out.glb> <texture size> <roughness>: puts the maps on the slim mesh and writes the GLB
import bpy, sys
D, out, size, rough = sys.argv[sys.argv.index('--') + 1:]; size = int(size); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=D + '/low.glb'); o = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]; o.data.materials.clear()
m = bpy.data.materials.new('body'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = float(rough); b.inputs['Metallic'].default_value = 0; o.data.materials.append(m)
def img(f, data):
    i = bpy.data.images.load(f'{D}/{f}.png'); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; i.scale(size // (2 if data else 1), size // (2 if data else 1)); i.pack(); n = t.nodes.new('ShaderNodeTexImage'); n.image = i; return n
t.links.new(img('colour', 0).outputs[0], b.inputs['Base Color']); nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(img('normal', 1).outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], b.inputs['Normal'])
for q in o.data.polygons: q.use_smooth = True
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; o.name = 'body'; bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_image_format='JPEG', export_jpeg_quality=88)
