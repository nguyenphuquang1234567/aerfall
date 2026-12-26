import json,re,zipfile,sys,pathlib,os
from urllib.parse import unquote
from PIL import Image
from collections import Counter
P=pathlib.Path
base=P(__file__).resolve().parents[1]
os.chdir(base)
load=lambda p:json.loads(P(p).read_text())
qc=load('qa/validation.json')
assert qc['pass'] and not qc['warnings'] and not qc['errors']
assert qc['neck']['gap_max_mm']==0==load('qa/obj_seam.json')['gap_max_mm']
assert not any(v['non_shared_face_pairs'] for v in qc['intersections'].values())
for k in ('Head','Body','Hair'):
    assert qc['objects'][k]['quads']==15000==load('qa/obj_import.json')[k]['quad_faces']
    assert qc['objects'][k]['textures']==0
    t=(P('parts')/(k+'.obj')).read_text().splitlines()
    assert Counter(len(l.split())-1 for l in t if l.startswith('f '))=={4:15000}
    assert not any(l.startswith('vt ') for l in t)
files=[P('README.md'),P('Ice Queen v2.blend')]
files+=sorted(P('parts').glob('*.obj'))+sorted(P('preview').glob('*.png'))+sorted(P('preview').glob('*.mp4'))
files+=[P('qa')/p for p in ('validation.json','obj_import.json','obj_seam.json','review/wire.png','before/measure.json','after/measure.json')]
assert all(P(unquote(s)) in files for s in re.findall(r'\]\(([^)]+)\)',P('README.md').read_text()))
for p in files:
    assert p.stat().st_size
    if p.suffix=='.png':
        with Image.open(p) as im:im.verify()
    if p.suffix in ['.mp4','.png','.obj'] and p.parent.name in ['parts','preview']:
        assert p.stat().st_mtime >= P('Ice Queen v2.blend').stat().st_mtime,p
archive=P('Ice Queen v2.zip')
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as z:
    for p in files:z.write(p,'Ice Queen v2/'+p.as_posix())
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for p in files:assert z.read('Ice Queen v2/'+str(p))==p.read_bytes()
print(len(files),'files validated in',archive,round(archive.stat().st_size/2**20,2),'MiB')
