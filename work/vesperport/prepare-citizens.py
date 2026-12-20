"""Prepare private game-runtime derivatives of the supplied VRoid exports.

Retains the authored skeleton, skin weights, surface triangles, base color,
alpha and facial target deltas. Atlas maps are resized for crowd rendering.
The source VRMs are never written. Requires numpy and Pillow (VRoid MCP venv).
"""
import hashlib
import io
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'public/assets'
GAME = SOURCE
TYPES = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4', 5120: 'i1', 5122: '<i2'}
DIMS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
FACE_NAMES = [
    'Fcl_BRW_Sorrow', 'Fcl_BRW_Surprised', 'Fcl_BRW_Angry',
    'Fcl_EYE_Sorrow', 'Fcl_EYE_Surprised', 'Fcl_EYE_Spread', 'Fcl_EYE_Close',
    'Fcl_MTH_Sorrow', 'Fcl_MTH_Surprised', 'Fcl_MTH_A', 'Fcl_MTH_I',
    'Fcl_MTH_U', 'Fcl_MTH_E', 'Fcl_MTH_O', 'Fcl_ALL_Joy', 'Fcl_ALL_Surprised',
]
PAD = 8
WIDTH = 2048


def load(file):
    data = file.read_bytes()
    size = struct.unpack_from('<I', data, 12)[0]
    return json.loads(data[20:20+size]), data[28+size:]


def save(file, document, binary):
    raw = json.dumps(document, ensure_ascii=False, separators=(',', ':')).encode()
    raw += b' ' * ((-len(raw)) % 4)
    binary += b'\0' * ((-len(binary)) % 4)
    file.write_bytes(struct.pack('<4sIIII', b'glTF', 2, 28+len(raw)+len(binary), len(raw), 0x4E4F534A) +
                     raw + struct.pack('<II', len(binary), 0x004E4942) + binary)


class Builder:
    def __init__(self, source, blob):
        self.source = source
        self.blob = blob
        self.binary = bytearray()
        self.views = []
        self.accessors = []
        self.cache = {}

    def data(self, i):
        view = self.source['bufferViews'][i]
        start = view.get('byteOffset', 0)
        return self.blob[start:start+view['byteLength']]

    def read(self, i):
        if i not in self.cache:
            a = self.source['accessors'][i]
            assert 'sparse' not in a, 'Unexpected sparse accessor'
            v = self.source['bufferViews'][a['bufferView']]
            dtype = np.dtype(TYPES[a['componentType']])
            n = DIMS[a['type']]
            stride = v.get('byteStride', n*dtype.itemsize)
            self.cache[i] = np.ndarray((a['count'], n), dtype=dtype, buffer=self.blob,
                                       offset=v.get('byteOffset', 0)+a.get('byteOffset', 0),
                                       strides=(stride, dtype.itemsize))
        return self.cache[i]

    def view(self, raw, target=None):
        self.binary.extend(b'\0' * ((-len(self.binary)) % 4))
        entry = {'buffer': 0, 'byteOffset': len(self.binary), 'byteLength': len(raw)}
        if target is not None:
            entry['target'] = target
        i = len(self.views)
        self.views.append(entry)
        self.binary.extend(raw)
        return i

    def add(self, values, kind, component=5126, *, bounds=False, target=None):
        values = np.ascontiguousarray(values, dtype=TYPES[component]).reshape(-1, DIMS[kind])
        entry = dict(bufferView=self.view(values.tobytes(), target), componentType=component,
                     count=len(values), type=kind)
        if bounds:
            entry.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
        i = len(self.accessors)
        self.accessors.append(entry)
        return i


def texture_atlas(b):
    tiles = {}
    material_keys = []
    limits = {}
    for mesh in b.source['meshes']:
        for prim in mesh['primitives']:
            mid = prim['material']
            uv = b.read(prim['attributes']['TEXCOORD_0'])[np.unique(b.read(prim['indices']))]
            lo, hi = uv.min(axis=0), uv.max(axis=0)
            if mid in limits:
                lo, hi = np.minimum(lo, limits[mid][0]), np.maximum(hi, limits[mid][1])
            limits[mid] = lo, hi
    material_ranges = []
    for mid, mat in enumerate(b.source['materials']):
        pbr = mat['pbrMetallicRoughness']
        info = pbr.get('baseColorTexture')
        factor = tuple(pbr.get('baseColorFactor', [1, 1, 1, 1]))
        idx = b.source['textures'][info['index']]['source'] if info else -1
        tr = info.get('extensions', {}).get('KHR_texture_transform', {}) if info else {}
        lo, hi = limits[mid]
        lo = lo*np.array(tr.get('scale', [1, 1]))+tr.get('offset', [0, 0])
        hi = hi*np.array(tr.get('scale', [1, 1]))+tr.get('offset', [0, 0])
        low = np.minimum(np.floor(lo+0.001), 0).astype(int)
        high = np.maximum(np.ceil(hi-0.001), 1).astype(int)
        repeat = high-low
        material_ranges.append((low, repeat))
        key = (idx, factor, tuple(repeat))
        material_keys.append(key)
        if key in tiles:
            continue
        if idx < 0:
            im = Image.new('RGBA', (4, 4), (255, 255, 255, 255))
        else:
            im = Image.open(io.BytesIO(b.data(b.source['images'][idx]['bufferView']))).convert('RGBA')
        # The face, main clothes and hair need the most detail.
        maximum = 768 if ('Face_00_SKIN' in mat['name'] or 'CLOTH' in mat['name'] or 'HAIR' in mat['name']) else 512
        im.thumbnail((maximum//repeat[0], maximum//repeat[1]), Image.Resampling.LANCZOS)
        if np.any(repeat>1):
            im = Image.fromarray(np.tile(np.asarray(im), (repeat[1], repeat[0], 1)))
        if factor != (1, 1, 1, 1):
            im = Image.fromarray(np.clip(np.asarray(im)*np.array(factor), 0, 255).astype('uint8'))
        tiles[key] = im
    placements = {}
    x, y, row = 0, 0, 0
    for key, im in sorted(tiles.items(), key=lambda item: -item[1].height):
        w, h = im.width+2*PAD, im.height+2*PAD
        if x+w > WIDTH:
            x, y, row = 0, y+row, 0
        placements[key] = (x+PAD, y+PAD, im.width, im.height)
        x += w
        row = max(row, h)
    height = y+row
    atlas = Image.new('RGBA', (WIDTH, height))
    for key, im in tiles.items():
        x, y, w, h = placements[key]
        padded = Image.fromarray(np.pad(np.asarray(im), ((PAD, PAD), (PAD, PAD), (0, 0)), mode='edge'))
        atlas.paste(padded, (x-PAD, y-PAD))
    stream = io.BytesIO()
    atlas.save(stream, format='PNG', compress_level=6)
    return b.view(stream.getvalue()), [(placements[key], *uv_range) for key, uv_range in zip(material_keys, material_ranges)], (WIDTH, height)


def merge_primitives(b, primitives, atlas, dimensions, target_indices, material):
    attributes = {k: [] for k in ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0']}
    targets = [{k: [] for k in ['POSITION', 'NORMAL']} for _ in target_indices]
    indices = []
    count = 0
    for prim in primitives:
        src = prim['attributes']
        used, local = np.unique(b.read(prim['indices']).reshape(-1), return_inverse=True)
        uv = b.read(src['TEXCOORD_0'])[used].copy()
        tex = b.source['materials'][prim['material']]['pbrMetallicRoughness'].get('baseColorTexture', {})
        tr = tex.get('extensions', {}).get('KHR_texture_transform', {})
        assert abs(tr.get('rotation', 0)) < 1e-6
        uv = uv*np.array(tr.get('scale', [1, 1])) + np.array(tr.get('offset', [0, 0]))
        (x, y, w, h), low, repeat = atlas[prim['material']]
        uv = (uv-low)/repeat
        assert uv.min() > -0.006 and uv.max() < 1.006
        uv = (np.clip(uv, 0, 1)*[w-1, h-1] + [x+0.5, y+0.5])/dimensions
        for k in attributes:
            attributes[k].append(uv if k == 'TEXCOORD_0' else b.read(src[k])[used])
        for output, original in zip(targets, target_indices):
            t = prim.get('targets', [])[original]
            for k in output:
                output[k].append(b.read(t[k])[used] if k in t else np.zeros((len(used), 3), np.float32))
        indices.append(local+count)
        count += len(used)
    out = {}
    for k, values in attributes.items():
        values = np.concatenate(values)
        out[k] = b.add(values, 'VEC'+str(values.shape[1]), 5123 if k == 'JOINTS_0' else 5126,
                       bounds=k=='POSITION', target=34962)
    result = {'attributes': out, 'indices': b.add(np.concatenate(indices), 'SCALAR',
                5123 if count < 65536 else 5125, target=34963), 'material': material}
    if targets:
        result['targets'] = [{k: b.add(np.concatenate(data), 'VEC3', bounds=k=='POSITION', target=34962)
                              for k, data in t.items()} for t in targets]
    return result


def prepare(file):
    document, binary = load(file)
    b = Builder(document, binary)
    atlas, rects, dimensions = texture_atlas(b)
    vrm = document['extensions']['VRMC_vrm']
    bones = {key: document['nodes'][binding['node']]['name']
             for key, binding in vrm['humanoid']['humanBones'].items()}
    # All supplied files share one inverse-bind table across face, body and hair.
    s0 = document['skins'][0]
    ibm = b.read(s0['inverseBindMatrices'])
    assert all(s['joints']==s0['joints'] and np.allclose(ibm, b.read(s['inverseBindMatrices']), atol=1e-5)
               for s in document['skins'])
    skin = dict(s0, inverseBindMatrices=b.add(ibm, 'MAT4'))
    meshes = []
    nodes = document['nodes']
    # Keep every authored joint and its parent hierarchy. Only the render meshes change.
    mesh_nodes = [n for n in nodes if 'mesh' in n]
    face = document['meshes'][mesh_nodes[0]['mesh']]
    names = face['extras']['targetNames']
    selected = [names.index(name) for name in FACE_NAMES]
    all_other = [p for n in mesh_nodes[1:] for p in document['meshes'][n['mesh']]['primitives']]
    face_groups = [[], []]
    body_groups = [[], []]
    for source, groups in [(face['primitives'],face_groups),(all_other,body_groups)]:
        for p in source:
            groups[document['materials'][p['material']].get('alphaMode')=='BLEND'].append(p)
        groups[1].sort(key=lambda p: document['materials'][p['material']]['extensions']['VRMC_materials_mtoon']['renderQueueOffsetNumber'])
    face_prims = [merge_primitives(b, group, rects, dimensions, selected, mode) for mode, group in enumerate(face_groups) if group]
    body_prims = [merge_primitives(b, group, rects, dimensions, [], mode) for mode, group in enumerate(body_groups) if group]
    meshes.append({'name':'Citizen face', 'primitives':face_prims,'extras':{'targetNames': FACE_NAMES}})
    meshes.append({'name':'Citizen costume and hair', 'primitives':body_prims})
    for n in mesh_nodes:
        n.pop('mesh')
        n.pop('skin')
        n.pop('weights', None)
    mesh_nodes[0].update(mesh=0,skin=0)
    mesh_nodes[1].update(mesh=1,skin=0)
    mats = []
    for mode in ['MASK','BLEND']:
        mats.append(dict(name=mode, pbrMetallicRoughness={'baseColorTexture':{'index':0},
                        'metallicFactor':0,'roughnessFactor':0.85}, alphaMode=mode,
                        doubleSided=True))
    mats[0]['alphaCutoff'] = .49
    # Preserve metadata and source digest for traceability, without claiming this GLB is a VRM.
    spring_names = []
    for spring in document['extensions'].get('VRMC_springBone', {}).get('springs', []):
        joint = spring.get('joints', [{}])[0].get('node')
        if joint is not None:
            spring_names.append(nodes[joint]['name'])
    # All VRoid assets are normalized to their actual authored head and foot positions.
    result = dict(asset={'version':'2.0','generator':'Vesperport VRoid crowd optimizer',
                         'extras':{'source':file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}},
                  scene=0, scenes=document['scenes'], nodes=nodes, meshes=meshes, skins=[skin],
                  materials=mats, textures=[{'source':0,'sampler':0}], images=[{'bufferView':atlas,'mimeType':'image/png'}],
                  samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],
                  accessors=b.accessors, bufferViews=b.views, buffers=[{'byteLength':len(b.binary)}],
                  extras={'humanoid':bones,'springs':spring_names,'sourceMeta':vrm['meta']})
    dest = GAME / ('vp-' + file.stem.lower() + '.glb')
    save(dest,result,b.binary)
    triangles = sum(b.accessors[p['indices']]['count']//3 for m in meshes for p in m['primitives'])
    source_triangles = sum(document['accessors'][p['indices']]['count']//3 for m in document['meshes'] for p in m['primitives'])
    assert source_triangles==triangles
    print(f'{file.name} -> {dest.name}: {triangles:,} triangles, {sum(len(m["primitives"]) for m in meshes)} draws, {dimensions}, {dest.stat().st_size/1e6:.2f} MB', flush=True)


if __name__ == '__main__':
    for file in sorted(SOURCE.glob('NPC*.vrm')):
        prepare(file)
    subprocess.run(["node", str(Path(__file__).with_name("distant-citizens.mjs"))], check=True)
