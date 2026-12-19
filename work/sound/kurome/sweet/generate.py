"""Stable Audio 3 Medium. Supply the optimized/mlx directory as the only argument."""

from pathlib import Path
import subprocess, sys

runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parent
cues = {
    'pouch': (2, 'Quiet foley close microphone, reaching into a small worn canvas snack bag lined with crinkling wax paper. Short dry cloth rustle and a little flutter.'),
    'biscuit': (2, 'Very close dry foley of one bite of a crisp brittle butter biscuit, little crack followed by tiny crispy crumbs crunching. High definition isolated.'),
    'gulp': (2, 'One subtle human swallow, distinct throat gulp, very close clean isolated movie foley, silence around it.'),
    'pulse': (2, 'One real human heartbeat through a stethoscope, deep warm muffled double thud lub dub, dry clean medical recording, isolated.'),
    'grip': (2, 'Hand squeezing a leather wrapped sword handle tightly, leather strains and creaks with a small metal click. Dry detailed foley.'),
    'foot': (2, 'A hard leather boot stomps once on rough flagstone then scuffs a little gravel. Dry crisp isolated close foley.'),
    'scrape': (2, 'Boots skidding on gritty stone with a little debris scattering, dry short close foley, tense and tactile.'),
    'cut': (2, 'A single sharp samurai katana swing slashing air, clean slicing swish with a bright whistling edge, very fast, close dry cinematic fighting game effect.'),
    'whisk': (2, 'Tight backhand whip crack, bright blade slicing past microphone with a sudden doppler hiss. Single fast game sound, dry.'),
    'point': (2, 'An extremely fast sword thrust, short sharp dart whizzing past an ear with a bright metallic zing, studio isolated.'),
    'edge': (2, 'A sharp steel blade bites into a block of wood with a hard metallic tick over a satisfying deep dry thunk, one strong attack.'),
    'shear': (3, 'Extremely powerful samurai sword slash, heavy air ripping past with a supersonic snap, bass punch then a thin singing metal tail. Single dramatic execution strike.'),
    'strain': (3, 'Close foley, two short strained exhausted human breaths after a sprint, dry air gasps, isolated breathing, quiet room.'),
    'tsuba': (2, 'One delicate bright short high metallic shink, steel blade clicking against its sword guard and ringing briefly. Close crisp foley, silent background.'),
    'launch': (2, 'A sprinter pushes off stone with explosive force, one gritty hard crunching boot impact and a very fast rush of air. Punchy deep close-up dry cinematic game foley.'),
    'crack': (3, 'A single tremendous short dry bullwhip snap striking thick bamboo, a sharp splitting crack layered with deep bass impact. Close and clean cinematic fighting game sound effect.'),
    'stone': (2, 'Close-up steel sword tip dragging hard across rough slate, a single quick metallic scraping skid with granular gravel crackling, a high steel zing trailing off. Detailed dry foley, silence at the end.'),
    'drop': (2, 'A single crushing heavy impact, huge tight low end cinematic slam with the snap of splitting rock, deep brief bass decay into silence, dry punchy game sound effect.'),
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
            str(419760 + i),
            "--seconds",
            str(seconds),
            "--prompt",
            text,
            "--negative-prompt",
            "speech, lyrics, music, repeated rhythm, drums, EDM, long reverb, clipping, distorted recording, background noise",
            "--out",
            target,
        ],
        cwd=runner,
        check=True,
    )
