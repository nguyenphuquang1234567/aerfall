"""SFX source takes for Stay With Me. Pass Stable Audio 3 optimized/mlx as argv[1]."""
from pathlib import Path
import subprocess, sys

runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parent
cues = {
    'bell': (2,'A single tiny antique brass bell on a cat collar gives a delicate high pitched jingle with a little soft metal tick. Close detailed dry isolated foley.'),
    'bone': (2,'A cascade of hollow dry rattling animal bones tumbling together, hard clacking wood dominoes quickly rolling to a stop, isolated cinematic foley.'),
    'bay': (3,'One expressive fantasy creature vocalisation, enormous wounded whale singing a descending mournful call, airy intimate breath with deep resonant underwater growl, clean isolated game sound.'),
    'snarl': (2,'Large wild beast snarls suddenly with a short fierce guttural roar, tight sharp rasping air and deep animal chest rumble. Dry close isolated creature sound.'),
    'rush': (2,'A very fast huge bird of prey swoops past microphone, accelerating hiss, fluttering feathers and dramatic punch of deep rushing wind, close short isolated game sound.'),
    'bite': (2,'One single loud bite of giant snapping jaws, very sharp wooden crack and crunchy bone snap, massive low end slam, dry isolated combat game sound.'),
    'rift': (2,'Deep heavy shattering of a thick sheet of ice underfoot, low rumbling thump and crisp crystalline debris scattering, short video game impact, close dry.'),
    'shut': (2,'An enormous steel animal trap snaps shut suddenly, razor sharp scissor bladed crash with a short metallic shivering tail. Very punchy clean fighting game effect.'),
    'sigh': (2,'A small tame dragon makes a quiet plaintive dog whimper on an exhaled breath, trailing away to silence, tender close animal sound effect.'),
    'silk': (2,'A long silk sash whipped through the air, individual flapping cloth flutters, short clean satisfying swish, dry studio foley.'),
}
for i, (name, (seconds, text)) in enumerate(cues.items()):
    target = dest / (name + ".wav")
    if target.is_file() and target.stat().st_size > 4096:
        continue
    print(name, flush=True)
    subprocess.run(
        [
            runner / ".venv/bin/python",
            "-u",
            "scripts/sa3_mlx.py",
            "--dit",
            "medium",
            "--decoder",
            "same-l",
            "--steps",
            "8",
            "--seed",
            str(624819 + i),
            "--seconds",
            str(seconds),
            "--prompt",
            text,
            "--negative-prompt",
            "speech, lyrics, music, repeated rhythm, drums, EDM, long reverb, clipping, distorted recording, background noise",
            "--out",
            target,
        ],
        cwd=runner,
        check=True,
    )
