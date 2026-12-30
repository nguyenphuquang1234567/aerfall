"""Run with the local Stable Audio 3 optimized/mlx environment. No sound from the reference."""

import os, sys, subprocess
from pathlib import Path

mlx = Path(
    os.environ.get(
        "SA3_MLX", "~/Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx"
    )
).expanduser()
raw = Path("work/record/undertow/raw").resolve()
raw.mkdir(parents=True, exist_ok=True)
takes = {
    "cut": (
        3,
        80134,
        "Single fast sharp sword slash, powerful low air swoosh snapping into a bright singing metallic shing, fantasy action game sound effect, isolated dry studio recording",
    ),
    "rip": (
        3,
        72356,
        "One forceful ripping whip crack with a very fast whizzing pass by and a sharp cutting impact, close, high definition combat foley sound effect",
    ),
    "pistol": (
        3,
        87350,
        "One loud flintlock pistol gunshot with a sharp short crack and weighty thump, crisp close-up dry video game sound effect, silence after",
    ),
    "chain": (
        4,
        11437,
        "Heavy metal anchor chain quickly running through a pulley with rapid ringing clinks and a loud mechanical clunk at the end, isolated foley",
    ),
    "reel": (
        3,
        29309,
        "A grappling hook launched with a spring loaded snap then high pitched rapidly spinning fishing reel zing, mechanical zip and catch, game sound effect",
    ),
    "iron": (
        3,
        85176,
        "A very heavy metal hammer strikes a steel plate once, crunchy deep impact with a bright ringing metallic clang, short punchy game sound effect",
    ),
    "lock": (
        3,
        32087,
        "Close up foley of a heavy revolver cocking, sharp clicks of a metal ratchet and a spring snapping into place, tight and dry",
    ),
    "swell": (
        5,
        33683,
        "Underwater pressure surge swells into a huge menacing spectral whale call, haunting resonant pitched moan rising, deep ocean air rumble, isolated cinematic trailer sound effect",
    ),
    "air": (
        4,
        91605,
        "A huge heavy object whips past at very high speed, fast accelerating rush of air with a Doppler whistling whoosh, cinematic sound effect",
    ),
    "crash": (
        5,
        75403,
        "Massive thunderous explosive slam, huge punchy sub bass impact and a tail of rocks and debris crashing down, film sound effect, isolated",
    ),
    "surf": (
        5,
        15004,
        "Huge sea wave breaking against a cliff, explosive water splash followed by delicate fizzing retreating foam and droplets, high fidelity sound effect",
    ),
    "glass": (
        4,
        26740,
        "Single magical crystal shattering sound effect, ice cracks hard then cascading sparkling shards tinkle with a short echo, crisp and airy, silence",
    ),
    "broadside": (
        4,
        87509,
        "Single huge naval cannon fire, explosive deep punchy thump and sharp roaring blast, then a fading outdoor echo, clean video game sound effect",
    ),
    "hit": (
        3,
        45067,
        "One short powerful meaty heavy punch impact, deep low thud layered with a crunchy cracking snap, close mic, isolated fighting game hit sound, dry",
    ),
}
for take, (sec, seed, prompt) in takes.items():
    if len(sys.argv) > 1 and take not in sys.argv[1:]:
        continue
    out = raw / (take + ".wav")
    if out.exists():
        continue
    print(take, flush=True)
    subprocess.run(
        [
            mlx / ".venv/bin/python",
            "-u",
            "scripts/sa3_mlx.py",
            "--dit",
            "medium",
            "--decoder",
            "same-l",
            "--seconds",
            str(sec),
            "--steps",
            "8",
            "--seed",
            str(seed),
            "--prompt",
            prompt,
            "--negative-prompt",
            "music, melody, drums, voices, speech, crowd, wind noise, low quality, distortion, clipping",
            "--out",
            out,
        ],
        cwd=mlx,
        check=True,
    )
