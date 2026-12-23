"""Source takes for Athanasia Hard. Pass the Stable Audio 3 optimized/mlx directory."""
from pathlib import Path
import subprocess
import sys

takes = {
    "wind": (3, "Delicate brass wind-up key on an antique jewelled music box, tense clock spring ratchets in crisp individual metallic clicks then locks. Isolated close-up mechanical foley, very clean."),
    "comb": (2, "A sharp bright vibrating metallic twang, a giant metal tine plucked and snapping back with a sharp spring attack and a gorgeous shimmering bell resonance. One single isolated magic game sound."),
    "ratchet": (3, "An immense mechanical clock escapement turning, single brutally heavy brass gear click clunk with a bright clattering metallic rattle and deep percussive punch. Cinematic close up."),
    "lullaby": (13, "Tragic fantasy ballet film score. A delicate antique music box plays a haunting minor key lullaby, joined by a sweeping emotional orchestra of intense rising high violins, dark low string ostinato and French horns with a dramatic crescendo. Instrumental concert hall stereo."),
    "unfurl": (4, "A massive bird opening its gigantic feathered wings with a tremendously powerful deep rushing whoosh, many layers of soft feathers swishing over a thunderous gust of air, full stereo cinematic sound effect."),
    "wake": (4, "A gigantic object surges up out of a still lake, a huge splash erupts in stereo with a rush of falling water, a rich bass rumble with a light glittering spray tail. Isolated cinematic effect."),
    "plume": (2, "Very fast projectile whistling through air and plunging into ice. Single hard resonant piercing impact, crystalline spray scattering across frozen water, intimate detailed game sound effect."),
    "reverse": (3, "Surreal time reverses, a reversed swelling cascading bell arpeggio and backwards wind suction accelerate rapidly into an abrupt dead stop. Dreamlike magical rewind sound effect."),
    "chime": (3, "One very clear high sweet celesta note played on an antique glass music box, distinct sharp bell attack then a long shimmering gentle decay in a silent ballroom."),
    "breakwater": (5, "Single immediate cataclysmic crack and massive low thud. An entire frozen lake explodes upwards into a roar of rushing water, ice pieces scatter and tinkle in a huge reverberating space, stereo cinematic game finisher."),
    "remember": (5, "A beautiful poignant resolving orchestral major chord made of high violins and delicate music box chimes, short attack fading slowly into a quiet sparkling reverb tail. Emotional film ending, clean instrumental stereo."),
}
out = Path("work/record/athy/keepsake").resolve()
if __name__ == "__main__":
    root = Path(sys.argv[1]).expanduser().resolve()
    out.mkdir(exist_ok=True, parents=True)
    for i, (name, (length, prompt)) in enumerate(takes.items()):
        dest = out / (name + ".wav")
        if (dest.exists() and dest.stat().st_size > 1024) or (sys.argv[2:] and name not in sys.argv[2:]):
            continue
        seed = 94210 + i
        print(name, seed, flush=True)
        subprocess.run([root / ".venv/bin/python", "-u", "scripts/sa3_mlx.py", "--dit", "medium",
                        "--decoder", "same-l", "--seconds", str(length), "--steps", "8",
                        "--seed", str(seed), "--prompt", prompt, "--negative-prompt",
                        "speech, voices, lyrics, singing, clipping, distorted, beat loop", "--out", dest],
                        cwd=root, check=True)
