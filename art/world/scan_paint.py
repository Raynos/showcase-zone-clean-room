"""Keep preview paint in a scan GLB and stream its original WebP maps during play.

Requires the WebP command-line tools. The Draco geometry, UVs and sampler
settings in the Blender export stay byte-for-byte intact.
"""
import json
import struct
import subprocess


def stage_maps(path, roughness=True):
    data = path.read_bytes()
    json_length = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + json_length])
    source = data[28 + json_length:]
    material = doc['materials'][0]
    paint = material.setdefault('extras', {}).setdefault('detailMaps', {})
    if paint:
        raise ValueError('Expected a fresh Blender export')
    pbr = material['pbrMetallicRoughness']
    replacements = {}
    for slot, ref in [('map', pbr['baseColorTexture']), ('normalMap', material['normalTexture']),
                      ('roughnessMap', pbr['metallicRoughnessTexture'])]:
        texture = doc['textures'][ref['index']]
        image = doc['images'][texture['extensions']['EXT_texture_webp']['source']]
        index = image['bufferView']
        view = doc['bufferViews'][index]
        start = view.get('byteOffset', 0)
        pixels = source[start:start + view['byteLength']]
        if slot != 'roughnessMap' or roughness:
            full = path.with_name(f'{path.stem}-{slot}.webp')
            full.write_bytes(pixels)
            paint[slot] = full.name
        replacements[index] = subprocess.check_output([
            'cwebp', '-quiet', '-resize', '192', '192', '-q', '78', '-o', '-', '--', '-'], input=pixels)
    packed = bytearray()
    for index, view in enumerate(doc['bufferViews']):
        start, length = view.get('byteOffset', 0), view['byteLength']
        block = replacements.get(index, source[start:start + length])
        view['byteOffset'], view['byteLength'] = len(packed), len(block)
        packed.extend(block)
        packed.extend(bytes(-len(packed) % 4))
    doc['buffers'][0]['byteLength'] = len(packed)
    meta = json.dumps(doc, separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    header = struct.pack('<4sIIII', b'glTF', 2, 28 + len(meta) + len(packed), len(meta), 0x4e4f534a)
    path.write_bytes(header + meta + struct.pack('<II', len(packed), 0x004e4942) + packed)
