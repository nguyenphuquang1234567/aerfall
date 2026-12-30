"""Run from the repo root. SA3_MLX points to Stable Audio 3 optimized/mlx."""
import os, subprocess, sys
from pathlib import Path

raw = Path("work/record/lunarch/weave/raw").resolve()
raw.mkdir(parents=True, exist_ok=True)
sources = {
    'pluck': 'Single very taut thick metal wire plucked forcefully, an immediate bright twang with a short resonating whistling metallic decay. Suspended cable ringing out.',
    'petal': 'One crystalline glass flower unfurls with a high cluster of tiny glistening ceramic chimes that scatter away into a long airy reverb.',
    'shears': 'Single huge set of razor sharp steel shears scissoring closed with a violent metallic shhhnk then a crisp mechanical clack, close.',
    'air': 'A spinning silk parasol fan snapping open, a crisp cloth whip crack with fluttering soft rustling after it, close foley.',
    'rise': 'Reverse suction whoosh rushing up to a sharp cut off, a supernatural dark spectral shriek of wind gathering inwards, short.',
    'seed': 'A single huge arrow shot through the air and impaling wet wood with a deep thock, followed by a short vibrating twang.',
    'split': 'One short bullwhip lash through air, single violent snap with a tight attack, dry foley.',
    'doom': 'Single cinematic thunder strike splitting a tree in two, massive low sub bass hit and powerful rumbling crackling thunder tail, huge spacious reverb.',
    'gong': 'A massive ancient bronze bell struck hard once with a deep shuddering resonance and long slowly fading shimmer of brass in a huge space.',
    'break': 'Tense metal cables suddenly snapping, metallic crack followed by high pitched whipping rattling decay.',
    'slice': 'A katana blade slicing through the air, high speed swooshing sword swing with a sharp whistling bite and very short shing at the end, aggressive close flyby.',
    'sweep': 'An enormous heavy battle axe cutting through the air at speed, deep fast air whoosh, powerful low doppler swish pass by, short dry.',
    'crack': 'Sharp thunder crack and massive rock splitting open in a single violent explosive impact, rocks crash and break, storm in the mountains, wide.',
}
if __name__ == '__main__':
    for i, (name, prompt) in enumerate(sources.items()):
        if sys.argv[1:] and name not in sys.argv: continue
        path = raw / (name+'.wav')
        if path.exists(): continue
        print(name, flush=True)
        subprocess.run(['.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l',
                        '--seconds', '5' if name in ('gong','doom','petal') else '3', '--steps','8',
                        '--seed',str(10458+i),'--prompt','Isolated stereo sound effect. '+prompt+' Clean professional sound design, silent background.',
                        '--negative-prompt','music, melody, speech, voices, singing, beats, electronic beeps, drums, clipping, distortion',
                        '--out',str(path)], cwd=os.environ['SA3_MLX'],check=True)
