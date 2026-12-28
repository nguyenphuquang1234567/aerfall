"""Stable Audio 3 Medium. Run without arguments for all isolated SFX."""
import os
import sys
import subprocess
from pathlib import Path

mlx = Path(os.environ.get('STABLE_AUDIO_MLX', Path.home() / 'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'))
out = Path(__file__).resolve().parent / 'source'
out.mkdir(exist_ok=True)
takes = {
    'thunder': (4, 'One enormous close lightning strike, instantaneous crack, ripping thunder rolls out across the mountains with a low rumbling tail.'),
    'cinders': (2, 'A rapid flurry of three small fiery impacts, burning embers sizzling and fading into the air.'),
    'sleeve': (2, 'A long heavy silk sleeve being swung up, clean close-up whipping fabric swish.'),
    'spark': (3, 'Electric arc jumping across a high voltage transformer, bright spitting sparks, a powerful continuous sizzling crackle tearing the air.'),
    'chime': (3, 'A magic crystal resonating, delicate sparkling glass wind chimes, a bright shimmery decaying tail, very pure.'),
    'hail': (2, 'A rapid volley of whistling spears raining from above, fast descending pitch, sharp air tearing swishes.'),
    'freeze': (3, 'An entire frozen lake cracking open, a hard bright initial impact, ice crystals shatter and scatter, shards tinkle and settle.'),
    'gale': (4, 'A violent tornado rushing past, hollow roaring wind and whistling vortex building up, gravel rattling in a powerful gust.'),
    'splinter': (3, 'A massive ice block exploding apart with a heavy hard crunch, sharp shards tumbling on stone.'),
    'wish': (2, 'A single luminous crystal bell ping with a sharp sparkling attack and long ethereal glass resonance.'),
    'fall': (3, 'An immense burning meteor roaring down from the sky, deep descending pitch flyby, powerful fiery whoosh growing in intensity.'),
    'quake': (4, 'A single massive asteroid explosion, sharp instantaneous concussive blast, deep cinematic bass boom, long debris rumble.'),
    'stones': (3, 'Huge boulders smash and splinter apart into gravel, rocks hitting the ground and scattering, crunchy foley.'),
    'breath': (2, 'A sudden powerful swirl of air sucked inward, rising in pitch, reversed swoosh with a quick end.'),
    'burst': (3, 'A single resonant magical force field exploding outwards, hard initial punch with a bright crystalline shimmer and resonant bass tail.'),
}
for i,(name,(length,description)) in enumerate(takes.items()):
    if len(sys.argv)>1 and name not in sys.argv[1:]:
        continue
    path=out/(name+'.wav')
    if path.exists() and path.stat().st_size>1024:
        continue
    print(name,flush=True)
    subprocess.run([mlx/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l',
                    '--seconds',str(length),'--steps','10','--seed',str(831903+i),
                    '--prompt','Isolated high definition stereo cinematic game sound effect. '+description,
                    '--negative-prompt','music, song, melody, voice, voices, speech, dialogue, crowd, distortion, clipping',
                    '--out',path],cwd=mlx,check=True)
