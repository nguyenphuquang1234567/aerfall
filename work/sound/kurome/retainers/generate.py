"""Stable Audio 3 Medium. Supply the optimized/mlx directory as the only argument."""

from pathlib import Path
import subprocess, sys

runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parent
cues = {
    'plant': (3, 'One katana stabbed point down into stone with force, a hard metal puncture, a gritty stone crunch and a resonant tense steel ring. Close weapon foley.'),
    'tomb': (5, 'Dark necromancy sound design. Ghostly breath inhales with a rising subterranean moan, tiny dry ashes scattering around a low ominous rumble in a crypt.'),
    'unfold': (3, 'A single dead knight rising, rocks shift underfoot, heavy armor plates rattling briskly with a dry joint crack and a hollow rasp. Close isolated foley.'),
    'pike': (3, 'Single very fast spear thrust, sharp whipping air and a high metallic point piercing armor like a needle, short dry and precise, isolated game sound effect.'),
    'scythe': (3, 'Huge heavy scythe swings once through air with a broad stereo doppler whoosh, a coarse ripping cut, deep flutter and steel tail.'),
    'axe': (3, 'Massive executioner axe slamming down into a stone floor, explosive bass punch with hard metal contact then chunks of rubble skittering. Single hit.'),
    'reel': (3, 'Uncanny sudden reverse suction of three ghostly whispers converging into a tiny metallic sword click. Sinister airy and very close.'),
    'verdict': (3, 'A single violent lightning fast katana unsheathing cut. Sharp shearing steel transient over a powerful chest thump, brief ringing harmonic and falling metal debris. Cinematic close dry impact.'),
    'dust': (3, 'A shower of dry black ash crumbling into brittle tiny fragments, short airy sweeping rustle fading to silence.'),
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
            str(491723 + i),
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
