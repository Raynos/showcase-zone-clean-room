"""Prepare Rob Tuytel's CC0 Coastal Cliff 02 for the Pallet Docks and the highland rim.
Download its 1K glTF and dependencies from https://polyhaven.com/a/coastal_cliff_02.
blender -b --factory-startup -P art/world/escarpment.py -- /path/to/coastal_cliff_02_1k.gltf
The open scan faces local +Z in glTF. Keep its metric scale and its original UV map.
"""
import sys
import heapq
import math
from pathlib import Path
import bpy
import bmesh

source = Path(sys.argv[sys.argv.index('--') + 1])
target = Path(__file__).resolve().parents[2] / 'public/models/world/coastal-cliff.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
cliff = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = cliff
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
mesh = bmesh.new()
mesh.from_mesh(cliff.data)
bmesh.ops.remove_doubles(mesh, verts=list(mesh.verts), dist=.001)
mesh.to_mesh(cliff.data)
mesh.free()
cliff.name = 'Cliff'
distant = cliff.copy()
distant.data = cliff.data.copy()
bpy.context.collection.objects.link(distant)
distant.name = 'Scarp'
for obj, faces in [(cliff, 1630), (distant, 245)]:
    bpy.context.view_layer.objects.active = obj
    decimate = obj.modifiers.new('Retain bedding and silhouette', 'DECIMATE')
    decimate.ratio = min(1, faces / len(obj.data.polygons))
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    # Distance from the actual cut edges survives UV splits during glTF export.
    # The game uses it to key the entire perimeter into the receiving hillside.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    distances = [math.inf] * len(bm.verts)
    queue = []
    for v in bm.verts:
        if v.is_boundary:
            distances[v.index] = 0.
            heapq.heappush(queue, (0., v.index))
    while queue:
        distance, index = heapq.heappop(queue)
        if distance != distances[index]:
            continue
        v = bm.verts[index]
        for edge in v.link_edges:
            other = edge.other_vert(v)
            candidate = distance + edge.calc_length()
            if candidate < distances[other.index]:
                distances[other.index] = candidate
                heapq.heappush(queue, (candidate, other.index))
    bm.free()
    edge_weight = obj.data.attributes.new('_edge', 'FLOAT', 'POINT')
    for i, weight in enumerate(distances):
        edge_weight.data[i].value = min(1., weight / 2.2)
for image in bpy.data.images:
    if image.size[0] > 768:
        image.scale(768,768)
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_image_format='WEBP',
                          export_image_quality=80, export_attributes=True, export_draco_mesh_compression_enable=True,
                          export_draco_position_quantization=13, export_draco_texcoord_quantization=12)

# Place the full scan paint beside the GLB for the post-start detail pass.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from scan_paint import stage_maps
stage_maps(target, roughness=False)
