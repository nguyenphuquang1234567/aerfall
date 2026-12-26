import os, pathlib, json, zipfile, re, urllib.parse, collections
from PIL import Image
base=pathlib.Path(__file__).resolve().parents[1]
os.chdir(base)
P=pathlib.Path
def check():
    data=json.loads(P('qa/validation.json').read_text())
    reread=json.loads(P('qa/obj_import.json').read_text())
    assert data['pass'] and len(data['parts'])==3
    assert not any(reread['hair_intersections'].values())
    for p,x in data['parts'].items():
        assert x['quad_faces']==15000 and x['triangle_faces']==0 and x['image_textures']==0 and x['uv_maps']==0
        assert reread[p]['quad_faces']==15000 and reread[p]['has_custom_normals']
        lines=P(f'parts/{p}.obj').read_text().splitlines()
        faces=[tuple(int(a.split('//')[0]) for a in f.split()[1:]) for f in lines if f.startswith('f ')]
        assert len(set(tuple(sorted(f)) for f in faces))==len(faces)==15000
        assert all(len(f)==4 and len(set(f))==4 for f in faces)
    for p in [*P('references').glob('*.png'),*P('preview').glob('*.png')]:
        with Image.open(p) as i:i.verify()
    files=[P('Ice Queen.blend'),P('README.md')]
    for folder in ('references','parts','meshy','preview'):
        files+=sorted(p for p in P(folder).rglob('*') if p.is_file() and p.suffix in ('.obj','.json','.png','.mp4'))
    for file in ('validation.json','obj_import.json','reopen.log','angles.png','hair_angles.png','silhouette.log','review/wire.png'):
        files.append(P('qa')/file)
    assert all(P(urllib.parse.unquote(p)) in files for p in re.findall(r'\]\(([^)]+)\)',P('README.md').read_text()))
    assert len([p for p in files if p.suffix=='.mp4'])==2
    archive=P('Ice Queen - 45K.zip')
    with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as z:
        for p in files:z.write(p,'Ice Queen/'+str(p))
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        for p in files:
            assert z.read('Ice Queen/'+str(p))==p.read_bytes()
        print('Verified',archive,len(files),'files',round(archive.stat().st_size/1024**2,1),'MiB')
if __name__=='__main__':check()
