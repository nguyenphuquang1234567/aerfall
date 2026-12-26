"""Original one-shots. Run from the repo root with SA3_MLX set to the optimized/mlx checkout."""

import os
import subprocess
from pathlib import Path

out = Path("work/record/skymeasure/raw").resolve()
out.mkdir(parents=True, exist_ok=True)
sounds = {
    "reed": "Fast bamboo staff whirling twice, close whip of wood carving through the air, buzzing doppler whoosh whoosh.",
    "pin": "Hard sharp metal spike punching into a stone slab, granular stone chips skitter and a short singing steel twang.",
    "spring": "Taut thick wooden bow flexes under great strain then snaps upwards like a sprung pole, a resonant boing whoomph.",
    "snap": "Single vicious short crack of a bullwhip, snaps through the air with a speedy whoosh then a hard pop.",
    "hand": "Wooden martial arts staff smacked into the palm of a gloved hand, close dry woody smack with a tiny jingle of brass.",
    "strike": "Punchy heavy cinematic kung fu fight impact, bone crunching thick smack with bassy thud, very short, close mic.",
    "clash": "A heavy steel spear clashes against a sword, hard metal clang then high resonating shimmering tail, sparks.",
    "fly": "A metal boomerang spinning rapidly through air, fluttering accelerating close flyby, cutting whistling swish.",
    "thunder": "Huge thunderous impact of a mountain shattering, deep sub bass boom with a powerful crack, rock debris and rolling rumble tail.",
    "palace": "A gigantic ancient bronze temple bell hit once hard with a wooden ram, metallic beating and warm dark cavernous decay.",
    "hoist": "Massive telescoping metal mechanism extending rapidly upwards, rolling ratcheting clack clack clack rising in pitch, heavy metallic lock at end.",
    "porcelain": "A huge pile of porcelain plates shattering to pieces in slow motion, tinkling bright falling shards, reverberant.",
    "dive": "A flaming meteor hurtling down, intense rising air pressure and shrill wind whistle building into a fast roaring pass by.",
    "wind": "Cold thin wind whistling on a high mountain peak, silk banner flapping in the breeze far above clouds.",
    "sting": "A single sharply struck tiny Chinese opera brass gong bends up in pitch, a short metallic theatrical accent.",
}
if __name__ == "__main__":
    for i, (name, prompt) in enumerate(sounds.items()):
        path = out / (name + ".wav")
        if path.exists():
            continue
        subprocess.run(
            [
                ".venv/bin/python",
                "-u",
                "scripts/sa3_mlx.py",
                "--dit",
                "medium",
                "--decoder",
                "same-l",
                "--seconds",
                str(5 if i >= 8 else 3),
                "--steps",
                "8",
                "--seed",
                str(7270 + i),
                "--prompt",
                "Isolated stereo sound effect. "
                + prompt
                + " Clean detailed professional foley, quiet background.",
                "--negative-prompt",
                "music, melody, speech, voices, song, rhythmic beat, noise floor, distortion, clipping",
                "--out",
                str(path),
            ],
            cwd=os.environ["SA3_MLX"],
            check=True,
        )
