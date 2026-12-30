"""Run with the local Stable Audio 3 optimized/mlx environment. No sound from the reference."""

import os, sys, subprocess
from pathlib import Path

mlx = Path(
    os.environ.get(
        "SA3_MLX", "~/Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx"
    )
).expanduser()
raw = Path("work/record/zephyr/raw").resolve()
raw.mkdir(parents=True, exist_ok=True)
takes = {
    "foil": (
        3,
        45173,
        "A fast precise fencing sword cuts through the air with a crystalline metallic singing shing and a whispering swish, single dry game sound effect, brilliant treble, silence after",
    ),
    "lace": (
        4,
        38923,
        "A shower of tiny delicate glass splinters tinkling like a crystal wind chime in a cave, a single soft magical flourish, detailed stereo high fidelity sound effect",
    ),
    "rush": (
        3,
        78129,
        "Very fast swoosh, a heavy weapon swinging past the ear with a sharp whump and an airy whistling streak, tight foley",
    ),
    "pour": (
        4,
        91112,
        "Underwater plunge, fast rushing water with trailing bright air bubbles floating to the surface, stereo close sound effect",
    ),
    "grip": (
        3,
        61345,
        "A steel blade is caught against another blade, single sharp metallic parry clang with a long clear resonant ring, close mic foley",
    ),
    "cleave": (
        3,
        34779,
        "Heavy silk cloth being ripped suddenly with a sharp whip crack and a fast air swoosh, violent tight close impact sound effect",
    ),
    "star": (
        5,
        43902,
        "Massive ethereal magic spell charges up with a rising sparkling glass harmonic shimmer, then blooms into a sustained bright airy resonance, wide stereo cinematic sound effect",
    ),
    "pressure": (
        5,
        27081,
        "A huge distant ship hull groans under enormous pressure very deep underwater, slow bass rumbling and haunting metallic wail, dark cinematic isolated sound effect",
    ),
    "fissure": (
        4,
        53822,
        "A glacier cracking apart, huge sudden brittle ice break, deep snapping crunch and shards scattering across ice, cinematic action impact sound effect",
    ),
    "storm": (
        5,
        42803,
        "A colossal lightning bolt strikes the ground nearby, one enormous bass heavy crack with a long rumbling thunder tail and deep boom, wide stereo cinema sound effect",
    ),
    "hit": (
        3,
        56391,
        "A single hard punch impact sound effect, thick meaty thud and crunchy snapping attack, dry close foley",
    ),
    "jet": (
        4,
        62397,
        "An extremely fast descending projectile screaming past at high speed, a rising whistling whoosh swooping down with doppler, powerful and airy cinematic sound effect",
    ),
    "dawn": (
        5,
        39377,
        "Enormous powerful ocean surf wave breaks over rocks with roaring water impact and a long fizzy sparkling spray tail, close wide stereo field recording",
    ),
    "chord": (
        4,
        17403,
        "One huge resonating ancient bronze bell struck hard with a mallet shimmering into the distance in an empty cathedral, deep clear solitary toll, isolated sound effect",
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
