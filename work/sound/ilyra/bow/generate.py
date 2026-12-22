"""One Last Bow. Supply the Stable Audio 3 optimized/mlx directory. Optional take names."""
import subprocess
import sys
from pathlib import Path

takes = {
    # Shot, isolated one-shots, no loops. A soloist, then the entire section.
    "rosin": (3, "Extremely close solo orchestral cello violently accented downbow on a low D. Immediate sharp scrape of bow hair, a single rich growling marcato note resonating then dying into silence. Beautiful real wood acoustic, stereo concert hall."),
    "baton": (2, "A conductor raps a hardwood baton sharply against a hollow wooden music stand twice, very crisp dry clacks with a short concert hall echo. Close up stereo foley."),
    "pin": (2, "Close isolated foley of a lacquered bamboo folding hand fan snapping shut. The quick flutter of silk followed by a crisp dry wooden snap. Short single event."),
    "dive": (4, "Plunging underwater, immense weight of the ocean closes over the listener with a deep descending pressure thump. Swirling air bubbles rush upwards past both ears and disappear into muffled deep sea silence. Stereo cinematic sound design."),
    "players": (6, "Symphonic strings only. Dark majestic haunting D minor chord rising slowly from a whisper, tremolo violas, massed cellos and soaring bowed high violins swelling in an immense reverberant opera house. Cinematic orchestral crescendo. Rich stereo concert recording."),
    "drag": (2, "Fast violent sweeping rapier slash through the air, a sharp whip-like hiss and metallic pitched ringing edge. Bright very short stereo pass by, isolated foley."),
    "page": (3, "A gust of wind through a large book, many crisp paper pages flipping rapidly past your face and fluttering away in stereo. Clean isolated sound effect."),
    "breath": (4, "One massive dramatic orchestral reversed cymbal and bowed double bass crescendo, huge stereo air suction building to an abrupt silent stop. Cinematic tension transition."),
    "tutti": (4, "Entire symphony orchestra playing a single fortissimo staccato D minor chord. Crushing instantaneous sharp tutti attack of massed strings, horns and timpani in unison ringing out into long cavernous reverb. Monumental tragic final orchestral hit, stereo."),
    "keel": (4, "A single colossal wooden ship keel snapping under pressure with a splintering crack, followed by a huge deep resonating bass boom and rumbling debris. Cinematic stereo impact sound effect."),
    "rain": (4, "A short huge splash of water falling on marble in an empty hall, cascading to individual droplets pattering and echoing in the silence, intimate stereo foley."),
    "alone": (4, "One single high fragile sustained solo violin harmonic note in an empty opera hall, gentle expressive vibrato, fading into a haunting soft echo and silence. Intimate classical recording."),
    "pressure": (4, "A gigantic fast ocean wave passing directly over a submerged hydrophone. A sweeping cinematic bass whoosh, rushing surf and soft bubbling fizz above, deep and rumbling, one uninterrupted swelling gust."),
    "farewell": (5, "Beautiful mournful solo cello, one very soft low note D with a gentle vibrato, bow releases, a long natural resonant decay inside an empty concert hall. Acoustic stereo close recording, tender and warm."),
}
root = Path(sys.argv[1]).resolve()
for i, (name, (seconds, prompt)) in enumerate(takes.items()):
    out = Path(__file__).resolve().with_name(name + ".wav")
    if out.exists() or (len(sys.argv) > 2 and name not in sys.argv[2:]):
        continue
    print(name, flush=True)
    subprocess.run([root/".venv/bin/python", "-u", "scripts/sa3_mlx.py", "--dit", "medium",
                    "--decoder", "same-l", "--seconds", str(seconds), "--steps", "8",
                    "--seed", str(938241 + i), "--prompt", prompt,
                    "--negative-prompt", "voice, singing, speech, distortion, clipping, noise floor, drum loop, electronic beats",
                    "--out", out], cwd=root, check=True)
