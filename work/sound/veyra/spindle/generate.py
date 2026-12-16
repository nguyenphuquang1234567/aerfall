"""Stable Audio 3 Medium, isolated layers for the palace of night."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
 'spool':(3,'A fast wooden spinning wheel gathering speed, soft silky ratchet clicks and a low humming drone growing in pitch. Close detailed mechanical foley.'),
 'twang':(2,'Single tense pluck of a thick taut metallic string. Short sharp attack followed by a low resonant buzzing twang echoing in a hall.'),
 'chord':(2,'A shimmering magical harp arpeggio rising extremely quickly with a bright bell chime at the end. A crystal clear short success sound.'),
 'tear':(2,'Very sudden fabric ripping in half with a thick forceful snapping impact and deep resonant bass hit, stereo fantasy game spell.'),
 'rewind':(2,'Fast whip of silken ribbons rushing past the ears followed by a crackle of silver sparks, stereo magic reversal sound.')
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(419602+i),
        '--prompt',prompt,'--negative-prompt','music, speech, singing, clipping, distortion, noise floor','--out',path],cwd=root,check=True)
