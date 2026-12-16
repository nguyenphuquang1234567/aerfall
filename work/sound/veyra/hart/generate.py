"""Stable Audio 3 Medium, isolated layers for the palace of night."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
 'stag': (4,'A single huge red deer stag bellow. Deep throaty ghostly roar with a long distant echo through a dark forest, dramatic fantasy creature calling. Cinematic stereo sound effect.'),
 'branch': (3,'A big ice sheet cracking and splintering rapidly, brittle sharp crystalline crackles growing across a frozen lake, textured detailed stereo field recording.'),
 'inhale': (3,'Rising spectral reverse breath swelling into a rushing dark wind, hollow sucking sound with a ghostly airy tail, wide stereo fantasy magic.'),
 'bell': (2,'A single high clear struck crystal glass bell with a long ethereal ringing tail, sparkling and delicate, clean close stereo sound.'),
 'chain': (2,'A heavy iron chain pulled taut with a sharp metal snapping impact and short cascade of loose jingling links. Detailed cinematic close stereo sound effect.'),
 'unbound': (3,'Angelic magical success flourish, a single luminous ascending harp glissando resolving to a resonant heavenly choir chord in a great cathedral. Stereo game sound effect.'),
 'bite': (2,'Monster lunging forward with a guttural aggressive snarl and a sudden heavy deep thud. Very fast air rush with an abrupt bass impact, cinematic stereo.')
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(742191+i),
        '--prompt',prompt,'--negative-prompt','music, speech, singing, clipping, distortion, noise floor','--out',path],cwd=root,check=True)
