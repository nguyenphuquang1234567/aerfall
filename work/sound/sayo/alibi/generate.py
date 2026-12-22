"""Source takes for An Alibi in Ink. Run with the path to stable-audio-3/optimized/mlx."""
from pathlib import Path
import subprocess, sys

takes = {
    "crease": (2, "Extreme close foley, fingers folding a sheet of thick handmade paper sharply, two tiny dry crackling creases and a papery flick. Studio dry stereo recording."),
    "bird": (3, "Tiny antique metal Japanese wind chime, one crystalline high clear ping with a fragile ringing tail, very intimate. Isolated sound effect."),
    "open": (4, "A huge sequence of heavy sliding wooden panels slams open in a rapid accelerating cascade from left to right. Deep wooden rattling, strong bass rumble at the end. Cinematic stereo."),
    "brush": (3, "Close recording of a huge ink soaked calligraphy brush dragged fast across parchment, scratchy organic grit and liquid spatters then the bristles flick off rapidly. Detailed stereo foley."),
    "clap": (2, "Sudden loud single kabuki hyoshigi wooden clapper crack in a large wooden theatre, a very sharp dry hardwood knock with a short resonant tail. Isolated Japanese sound effect."),
    "fold": (3, "A giant sail of heavy canvas snapping taut violently in a storm, a sudden extremely punchy deep pop followed by a brief powerful turbulent windy rip and flutter, stereo cinematic effect."),
    "koto": (5, "Two low resonant dramatic shamisen notes plucked extremely hard, dry sharp attack, deep buzzing twang, spaced apart with lingering echoes. Suspenseful traditional Japanese theatre, solo instrument."),
    "lift": (5, "Haunting extremely low bowed double bass ensemble, sustained dissonant chord slowly swelling upwards in a cavern, immense dreadful rising tension, dark cinematic stereo transition."),
    "tear": (3, "A single close rip through dense layers of cardboard and paper, slowly at first then tearing very fast, crunchy tactile stereo detail, isolated studio foley."),
    "inhale": (3, "A reverse explosion sucking all the air out of an enormous hall, growing fast to an abrupt stop. Heavy rising low bass with a thin metallic overtone sweeping in from both sides, cinematic."),
    "catch": (2, "One small precise click of a steel blade settling back into its wooden scabbard, very close and dry, short delicate metallic ticking sound, quiet room."),
    "steel": (3, "Single razor sharp samurai steel sword unsheathing violently and passing inches past the ear in one lightning fast descending slicing hiss with a bright metallic transient. Cinematic stereo action effect."),
    "break": (4, "Massive sudden brutal sharp crack of a whole old wooden building splitting in half in one instant, immense close sub bass pressure hit, delayed thunderous cascading fractures and deep rumbling decay. High definition stereo sound effect."),
    "snow": (4, "A storm of hundreds of thin torn paper scraps rushing past both ears, crisp and light airy fluttering, rapidly settling to a few individual crinkles. Immersive wide stereo sound effect."),
    "drip": (2, "Isolated single large droplet of rain water striking a shallow pool with a clear delicate hollow plink. Very close natural recording, short reverb."),
}
root = Path(sys.argv[1]).resolve()
for i, (name, (seconds, prompt)) in enumerate(takes.items()):
    out = Path(__file__).resolve().with_name(name + ".wav")
    if out.exists() or (len(sys.argv) > 2 and name not in sys.argv[2:]):
        continue
    print(name, flush=True)
    subprocess.run([root/".venv/bin/python", "-u", "scripts/sa3_mlx.py", "--dit", "medium",
                    "--decoder", "same-l", "--seconds", str(seconds), "--steps", "8",
                    "--seed", str(742620+i), "--prompt", prompt,
                    "--negative-prompt", "voices, speech, singing, clipping, distortion, drum loops, beats",
                    "--out", out], cwd=root, check=True)
