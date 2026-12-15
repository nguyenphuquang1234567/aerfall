"""Original hard-mode duets. Run with the Stable Audio 3 MLX directory as argument."""
import subprocess, sys
from pathlib import Path
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
    'cadence': ('A silk fan unfurls, rippling into a quick ascending flamenco harp strum, delicate taut strings.', 'Immediate powerful double castanet clack with a sharp brass stab and rushing silk passing to the side.'),
    'requiem': ('Vast cathedral pipe organ rising in pitch, mysterious suspended minor chord with swirling underwater echoes, deep tremolo.', 'Sudden orchestral fortissimo attack from giant bronze organ pipes, immense sub impact, foaming ocean spray and bright ringing decay.'),
    'pendulum': ('An antique metal grandfather clock pendulum swinging down with a rhythmic ratchet and tightening spring.', 'Immediate swinging brass weight slams into marble with a hollow resonant clang and little chips skating away.'),
    'hourglass': ('Fine crystalline sand spirals through a singing glass vessel, delicate rising music box motif, sweeping crescendo.', 'A huge crystal vase shatters instantly with a low explosive pop, glass petals and granular sand cascading in stereo.'),
    'knot': ('Three stretched silk threads snapping taut, close creak followed by a tense breathy whistle.', 'Fast sharp simultaneous tearing of heavy canvas with a low dry thud followed by a short slippery rasp.'),
    'moonfall': ('Eerie rising metallic singing, cavernous distant thunder and a dark bowed gong accelerating to a tense stop.', 'Single immediate colossal ripping thunder crack with a cutting high metal screech and rolling huge low resonant tail.'),
    'starpost': ('Short rising playful whistle with scurrying flaps of origami paper flying past.', 'Quick bright popping cascade with a sparkling xylophone trill and a little bass kick, adorable cartoon stamp.'),
    'mosaic': ('A whimsical celesta scale plays upwards as hundreds of wooden puzzle tiles rattle, magical fairy tale crescendo.', 'Immediate massive hardback cover slam with a waterfall of wooden dominoes scattering and a resonant tuned bell.'),
}
for j, (move, pair) in enumerate(takes.items()):
    for k, text in enumerate(pair):
        path = out / (move + ('_hit' if k else '_rise') + '.wav')
        if path.exists() and path.stat().st_size > 1024: continue
        print(path.name, flush=True)
        seconds = (3 if k else 4) if j%2 else 2
        subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
            '--decoder','same-l','--seconds',str(seconds),'--steps','8','--seed',str(671204+j*2+k),
            '--prompt',text+' Cinematic fantasy game sound effect, isolated stereo recording.',
            '--negative-prompt','speech, voice, singing, digital clipping, background music loop',
            '--out',path],cwd=root,check=True)
