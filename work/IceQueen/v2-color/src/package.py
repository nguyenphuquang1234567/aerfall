from pathlib import Path
import hashlib,zipfile,json
P=Path(__file__).resolve().parents[1]
name='Ice Queen v2 Color'
files=[P/'README.md',P/(name+'.blend'),P/'Ice Queen v2 - Nose Fix.blend',P/'IceQueen-v2-Color.glb',P/'IceQueen-v2-Color-NoHair.glb']
for sub in ['textures','preview']:
 files+=sorted(f for f in (P/sub).iterdir() if f.suffix in ('.png','.mp4'))
for n in ('validation','glb','uv','nose','import','movie'):files.append(P/'qa'/(n+'.json'))
qa=json.loads((P/'qa/validation.json').read_text())
assert qa['pass'] and qa['nose']['self_intersections']==0 and qa['neck']['max_gap_mm']==0
assert qa['source_sha256']==hashlib.sha256((P.parent/'v2/Ice Queen v2.blend').read_bytes()).hexdigest()
assert len(json.loads((P/'qa/import.json').read_text()))==2
for n in ['Head','Hair','Body']:
 assert qa['objects'][n]['packed_png_sha256']==hashlib.sha256((P/'textures'/('IceQueen_'+n+'.png')).read_bytes()).hexdigest()
reg={str(f.relative_to(P)):hashlib.sha256(f.read_bytes()).hexdigest() for f in files}
out=P/'qa'/'checksums.sha256'
out.write_text(''.join(v+'  '+k+'\n' for k,v in reg.items()))
files.append(out)
target=P/(name+'.zip')
with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=3) as z:
 for f in files:z.write(f,str(Path(name)/f.relative_to(P)))
with zipfile.ZipFile(target) as z:
 assert z.testzip()==None
 for f,d in reg.items():assert hashlib.sha256(z.read(name+'/'+f)).hexdigest()==d
 print(len(z.namelist()),'verified, bytes',target.stat().st_size)
