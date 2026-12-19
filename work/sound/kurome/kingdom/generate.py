"""Stable Audio 3 Medium. Supply the optimized/mlx directory as the only argument."""

from pathlib import Path
import subprocess, sys

runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parent
cues = {
    'oath': (3,'Intimate metallic whisper of a Japanese katana lifted, delicate blade resonance, taut fine steel singing in a silent crypt. Close foley isolated.'),
    'breath': (5,'A crowd of the dead drawing a single long shuddering breath, layers of wordless whispering in a vast sepulchre, spatial dread, quiet dry rustling and cold wind.'),
    'ranks': (6,'A legion of medieval armoured men marching slowly in perfect time. Distant hundreds of boots stamping on stone, layered rattling plate armour. Cinematic foley.'),
    'arm': (2,'A battalion raising heavy steel weapons in unison, sharp decisive metallic clatter of swords drawn. One swift action.'),
    'edge': (2,'Very close sword hacking into a wooden shield, vicious metal slice, splintering hard impact, short rasp. Isolated sharp weapons foley.'),
    'bow': (2,'English warbow wood creak drawing tight then single loud string snap, arrow whistling rapidly past listener.'),
    'pins': (2,'Many heavy arrows sticking into dry wood in a short burst. Very sharp fast distinct stabbing noises, sudden end. Close dry isolated.'),
    'maul': (3,'Immense iron sledgehammer hitting rough flagstone, weighty blunt thumping crunch and granite chips rattling outwards. Massive isolated impact.'),
    'crypt': (5,'Ancient mountain splitting open, deep churning stone and immense low bass rumble, grinding jagged rock falling down into an abyss. Cinematic sound design.'),
    'chains': (3,'Huge rusty iron chains straining, shifting and snapping taut with a thunderous clank in a cavern. Metallic deep slow movement.'),
    'swing': (2,'Enormous heavy blade swinging overhead with a menacing low-pitched Doppler roar of displaced air. One monstrous rushing swish.'),
    'doom': (4,'A colossal iron guillotine blade crashing down cleaving an entire fortress. Extremely sharp steel crack and crushing boulder collapse with deep sub bass, powerful cinematic execution hit and long rumbling decay.'),
    'dust': (4,'Thousands of dry ashes drifting away across a deserted stone courtyard, gentle falling sand and a distant wind disappearing in the air.'),
    'mass': (13,'Dark gothic orchestral film score, ancient male choir singing wordless vowels in a minor key, ominous double bass and low brass building into a majestic tragic crescendo, spacious old cathedral, instrumental.'),
    'bowstring': (2,'Dry crisp snap of wooden longbow launching a single arrow, string twangs and wood bends. Very short dry attack. No whistle, no squeak.'),
    'chorale': (9,'A cappella slow solemn Gregorian chant. Large choir of bass and tenor monks humming a haunting dark harmony, sustained ahh vowel, reverberant cathedral acoustics, warm male voices only, no instruments.'),
    'step': (2,'Boots stamping down hard on marble floor, plate armor jingling, heavy soldier march, tight dry Foley recording, isolated.'),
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
            str(785621 + i),
            "--seconds",
            str(seconds),
            "--prompt",
            text,
            "--negative-prompt",
            "speech, lyrics, pop, repeated rhythm, drums, EDM, long reverb, clipping, distorted recording, background noise",
            "--out",
            target,
        ],
        cwd=runner,
        check=True,
    )
