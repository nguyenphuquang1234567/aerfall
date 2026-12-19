"""Stable Audio 3 Medium. Supply the optimized/mlx directory as the only argument."""

from pathlib import Path
import subprocess, sys

runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parent
cues = {
    'guard': (2, 'Foley of quiet katana guard shifting under the thumb, tiny metal click, high tense steel harmonic rising, Japanese sword in a quiet room. Very close.'),
    'depart': (2, 'A sudden short vacuum snap, air sucked away at high speed, a whipping cloak disappears with a tiny crack, tight dry close isolated cinematic sound effect.'),
    'step': (2, 'One leather boot making a swift skidding step across old wood and dry silk cloth snapping, extremely abrupt attack, close isolated foley.'),
    'whip': (2, 'Single razor sharp horizontal katana slash across the air. Very fast whistling whoosh followed by a crisp cut. Close clean isolated action game foley.'),
    'back': (2, 'A backhand sword slice with a raspy metallic scrape and a snappy bright whip crack, very fast and dry. Single anime fighting game effect.'),
    'chop': (2, 'A heavy steel blade slams diagonally into hardwood, one short crunchy chop, satisfying low thock and metallic tick at the same instant, close dry foley.'),
    'lift': (2, 'A fast rising pitch sword swing followed by a piercing bright short singing steel zing, extremely fast and clean. Close sword sound effect.'),
    'silk': (2, 'Ghostly breath vanishing with a few very fine dry rustling flecks like ash fluttering. Very quiet close foley texture.'),
    'rush': (2, 'An assassin racing through air in a split second, tightly focused low fluttering wind with a snapping crack, rapid doppler pass. Isolated sound design.'),
    'judge': (3, 'A single extremely forceful samurai sword execution cut, razor sharp tearing transient and violent sub bass impact, narrow steel ringing tail. Cinematic isolated close dry foley.'),
    'hilt': (2, 'One katana slipping into a lacquered scabbard, smooth short scrape ends in a tight bright mechanical metal clack. Isolated weapon foley.'),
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
            str(918322 + i),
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
