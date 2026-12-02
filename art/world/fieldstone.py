"""Prepare Rico Cilliers' CC0 Boulder 01 for the Highland verges.

Download the 1K glTF and its dependencies from https://polyhaven.com/a/boulder_01.
Run blender -b --factory-startup -P art/world/fieldstone.py -- /path/to/boulder_01_1k.gltf
The high and distant surfaces share one material. The distant surface doubles as the footing.
"""
from pathlib import Path
import sys
import bpy
import bmesh
from mathutils import Vector

source = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
dest = Path(__file__).resolve().parents[2] / 'public/models/world/fieldstone.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
stone = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = stone
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bounds = [Vector(c) for c in stone.bound_box]
base = Vector(((min(p.x for p in bounds)+max(p.x for p in bounds))*.5,
               (min(p.y for p in bounds)+max(p.y for p in bounds))*.5,
               min(p.z for p in bounds)))
for v in stone.data.vertices:
    v.co -= base
# The scan splits adjoining triangles at almost every UV seam. Weld positions while
# preserving loop UVs so simplification can follow the actual surface.
mesh = bmesh.new()
mesh.from_mesh(stone.data)
bmesh.ops.remove_doubles(mesh, verts=list(mesh.verts), dist=.0002)
mesh.to_mesh(stone.data)
mesh.free()
stone.name = 'Fieldstone'
foot = stone.copy()
foot.data = stone.data.copy()
bpy.context.collection.objects.link(foot)
foot.name = 'Footing'
for obj, faces in [(stone,1150), (foot,120)]:
    bpy.context.view_layer.objects.active = obj
    decimate = obj.modifiers.new('Preserve the fracture silhouette','DECIMATE')
    decimate.ratio = min(1,faces/len(obj.data.polygons))
    bpy.ops.object.modifier_apply(modifier=decimate.name)
for im in bpy.data.images:
    if im.size[0]>768:
        im.scale(768,768)
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_image_format='WEBP',
                          export_image_quality=80,export_draco_mesh_compression_enable=True,
                          export_draco_position_quantization=13,export_draco_texcoord_quantization=12)

# Place the full scan paint beside the GLB for the post-start detail pass.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from scan_paint import stage_maps
stage_maps(dest)
