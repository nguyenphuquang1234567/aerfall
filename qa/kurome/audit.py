"""Run in Blender from the project root to inspect the original Meshy topology."""
import bpy
import collections
import tempfile
import zipfile
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
with tempfile.TemporaryDirectory() as folder, zipfile.ZipFile('work/meshy/kurome/source.zip') as archive:
    path = Path(folder) / 'model.fbx'
    path.write_bytes(archive.read(next(name for name in archive.namelist() if name.lower().endswith('.fbx'))))
    bpy.ops.import_scene.fbx(filepath=str(path), use_image_search=False)
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            print('MESH', obj.name, collections.Counter(len(p.vertices) for p in obj.data.polygons))
