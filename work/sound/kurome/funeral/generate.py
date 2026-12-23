"""Run with the local Stable Audio 3 optimized/mlx checkout as argument."""
import subprocess
import sys
from pathlib import Path

runner = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
# name, seed, seconds, SFX direction. Optional arguments select individual sessions.
sources = [
    ("carapace", 731291, 4, "A hundred hard chitin legs scuttling rapidly across a wooden floor, close sharp clicking and rippling bone rattles that swell then stop, sinister creature movement foley"),
    ("snap", 731292, 3, "A powerful bullwhip cracks once in air with a savage sharp snap, fast silky swish, vicious recoil, crisp short action foley"),
    ("lash", 731293, 3, "A giant weight of metal chain slams onto a stone floor once with explosive bass, crushing and shattering ivory shards scattering into silence"),
    ("rasp", 731294, 4, "Monster centipede hunting call, rattlesnake hiss into a short shrill chittering shriek and a low breath, sinister and animal, isolated"),
    ("spool", 731295, 3, "Taut silk cord pulled tight over a creaky wooden pulley with a bright plucked metallic string, strained short tense ringing harmonic"),
    ("wood", 731296, 3, "A massive solid wooden coffin lid slammed shut once with a powerful resonant wooden thud, iron fittings chatter briefly in a vaulted hall"),
    ("choir", 731297, 5, "Ghostly wordless female choir, a single haunting breathy minor chord swelling like inhaling then dying away, very distant in a crypt, unaccompanied"),
    ("latch", 731298, 3, "Ornate antique iron door lock snapping open with two crisp metallic clicks and a clunk, elegant close isolated mechanical foley"),
    ("chime", 731299, 4, "Single small Japanese temple bell struck once, crystalline attack, rich eerie warm tone, long shimmering decay in a quiet shrine"),
    ("rush", 731300, 3, "A huge heavy blade slices the air, cinematic low doppler rushing wind, fast attack and short fading trailing silk flutter"),
    ("drop", 731301, 3, "Single short sharp pressurized liquid burst, thin spray breaks into many tiny splats on polished marble. Close clean wet foley, dry recording"),
]
for name, seed, secs, prompt in sources:
    path = out / (name + ".wav")
    if (len(sys.argv) > 2 and name not in sys.argv[2:]) or path.exists():
        continue
    print(name, seed, flush=True)
    subprocess.run([runner / ".venv/bin/python", "-u", "scripts/sa3_mlx.py", "--dit", "medium",
                    "--decoder", "same-l", "--steps", "8", "--seed", str(seed), "--seconds", str(secs),
                    "--prompt", prompt + ". Isolated stereo video game sound effect.",
                    "--negative-prompt", "speech, words, lyrics, drums, beat, music track, recording noise, clipping",
                    "--out", path], cwd=runner, check=True)
