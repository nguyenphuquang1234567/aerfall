"""Stable Audio 3 Medium. Supply the optimized/mlx directory as the only argument."""

from pathlib import Path
import subprocess, sys

runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parent
cues = {
    "locket": (
        9,
        "Instrumental gothic fairytale music in E minor. A tiny windswept antique music box plays a tender lonely lullaby in three, answered by a very soft bowed viola in a huge stone church.",
    ),
    "double": (
        14,
        "Gothic anime battle chamber music in E minor, a passionate duet of violin and cello in quick triple meter, relentless spiccato over dark bass strings, luxurious spacious acoustic. Instrumental.",
    ),
    "vault": (
        13,
        "Tragic gothic fantasy boss finale, soaring wordless female choir and pipe organ with low string ostinato in E minor, orchestral crescendo building to an enormous dramatic final cadence with suspended choral harmony.",
    ),
    "ivory": (
        3,
        "Single fantasy katana iaido strike, cold metallic whisper, sharp fast swish, ceramic blade cuts a porcelain doll. Bright icy cracking tail in a stone hall.",
    ),
    "carmine": (
        3,
        "One fast heavy Japanese sword cut. Sudden cutting air, vicious steel rasp and deep clean thumping impact with a short metallic tail. Close and dry.",
    ),
    "harrow": (
        4,
        "Heavy tangled chains yanked taut with a sweeping descending harp glissando and immense plucked double bass strings. Cinematic supernatural weapon attack.",
    ),
    "coronet": (
        5,
        "Cathedral stained glass exploding into thousands of tiny tinkling crystal pieces with an enormous church bell toll over a massive low bass thud, long stone reverberation.",
    ),
    "spindle": (
        3,
        "Fine antique clockwork ratchet winding very quickly, a brief pause then two precise clicks and a sharp silk string pluck, detailed quiet foley.",
    ),
    "release": (
        5,
        "Fragile solo music box playing the last four notes of a lullaby in E minor slowing to a stop, very quiet mechanical winding sounds, silence.",
    ),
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
            str(781466 + i),
            "--seconds",
            str(seconds),
            "--prompt",
            text,
            "--negative-prompt",
            "speech, lyrics, pop drums, EDM, clipping, distorted recording, background noise",
            "--out",
            target,
        ],
        cwd=runner,
        check=True,
    )
