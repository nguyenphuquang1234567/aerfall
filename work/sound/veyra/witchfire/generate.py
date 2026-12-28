"""Generate the original Witchfire Volley stems with Stable Audio 3 Medium on MLX."""
import os
import subprocess
from pathlib import Path

mlx = Path(os.environ.get('STABLE_AUDIO_MLX', Path.home() / 'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'))
out = Path(__file__).resolve().parent / 'source'
out.mkdir(exist_ok=True)
takes = {
    'silk': (2, 'Wide silk sleeves whipping up very close, followed by soft rustling cloth.'),
    'wisp': (3, 'Small magical ghost flames popping into existence with airy fwoomps and delicate bright glass sparkles, one after another.'),
    'seal': (3, 'A sorceress charging up a magic spell. Smooth rising shimmer with a glassy high ringing resonance, pulsing energy builds to a brief bright peak.'),
    'siphon': (2, 'Air rushing powerfully inwards, rapid rising reverse vacuum suction whoosh with sudden stop.'),
    'launch': (3, 'A powerful fantasy magic fireball launching, a piercing sharp whip crack into a textured, forceful rushing air blast with a sizzling tail.'),
    'shower': (3, 'A rapid swarm of fiery magic projectiles flying past the listener in quick succession. Sharp short swishes, whistling and sizzling, extreme stereo Doppler movement.'),
    'pass': (2, 'A single arrow whistles close overhead at great speed, cutting through air, a high descending whine and fast Doppler whoosh.'),
    'burst': (3, 'Abrupt close fireball explosion with deep low end punch, sharp crack, short burst of roaring fire with debris falling at the end.'),
    'brimstone': (4, 'A huge single concussive explosion on stone ground. Massive crunchy transient and strong bass thump, rolling low rumble and scattering rocks in a wide outdoor space.'),
    'clinker': (3, 'A stone slab splintering, hard sharp crunchy rock smash with small fragments and gravel tumbling across stone floor.'),
    'burn': (4, 'Close up flames roaring in a bonfire, crackling embers, intense short pops fading into a soft airy hiss.'),
}
for i,(name,(length,description)) in enumerate(takes.items()):
    path = out / (name+'.wav')
    if path.exists() and path.stat().st_size > 1024:
        continue
    print(name,flush=True)
    subprocess.run([mlx/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l',
                    '--seconds',str(length),'--steps','10','--seed',str(584730+i),
                    '--prompt','Isolated high definition stereo cinematic game sound effect. '+description,
                    '--negative-prompt','music, song, melody, voice, voices, speech, dialogue, crowd, wind noise, distortion, clipping',
                    '--out',path],cwd=mlx,check=True)
