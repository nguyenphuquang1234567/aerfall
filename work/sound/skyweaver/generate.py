"""Generate the raw stereo takes used in Thunderweave with Stable Audio 3 Medium."""
from pathlib import Path
import subprocess
import sys

# Duration, seed, guidance and prompt. Select by name after the optimized/mlx path.
takes = {
    'overhead': (5, 419781, 1,
        'Thunderclap, very close lightning strike directly overhead. Huge jagged ripping crack breaks the silence, multiple sharp branches tearing across the sky, followed by thunder rolling away over distant mountains. Dry weather. Authentic stereo field recording, powerful full frequency sound.'),
    'ridge': (5, 419783, 1,
        'A deafening crack of thunder right overhead. The sky rips open in a rapid succession of loud cracks. Natural rumbling thunder trails off into the distance. Professional outdoor stereo field recording.'),
    'prairie': (5, 419784, 1,
        'Thunder, single lightning bolt striking metres away, very close and immediate sound of crackling thunder followed by a broad roar rolling far away. Isolated thunderclap on a quiet prairie, studio quality location recording.'),
    'field': (5, 419787, 1,
        'One thunderclap, sharp and enormous, lightning hitting the ground nearby, with loud rolling thunder moving away across the sky. Clean field recording in open countryside.'),
    'stepped': (5, 419788, 1,
        'Very close lightning strike. Violent staccato crack of thunder splitting into multiple branching cracks, short explosive thunderclap, naturally decaying rumble. Outdoor field recording, foreground, great detail.'),
    'gust': (4, 419791, 1,
        'Sudden strong gust of wind rushing through dry mountain pines during a thunderstorm, a wide surge of air swells quickly and dies away. Natural stereo sound, isolated, clear, powerful.'),
    'leader': (4, 803632, 1.7,
        'Close lightning strike with an immediate searing electrical ripping sound followed by a huge thunderous cracking report and a fast receding rolling echo. Hard, dry. Authentic stereo field recording, clear, distinct.'),
    'mountain': (6, 803633, 1.7,
        'Massive thunder clap overhead. An extremely loud bright crack with several cracks inside the initial attack, distant roll of thunder naturally reverberating off the mountains. Natural open air stereo field recording, clear treble and great depth.'),
    'branch': (4, 803634, 1.7,
        'Thunder crack. Recorded directly under a lightning flash. Abrupt fiercely loud fracturing electrical snap and an immediate thunderclap. Outdoor nature sounds, dramatic, realistic, wide stereo.'),
    'front': (4, 803637, 1.7,
        'Very close thunderclap, lightning strike. The air is ripped violently apart by a thunder crack with a strong thunderous sound pressure wave underneath, followed by distant rolling thunder. Clear real stereo recording.'),
    'clap': (4, 137102, 1.4,
        'Extremely loud violent crack of thunder overhead, a lightning bolt hitting the ground right beside you. Huge explosive bang and powerful concussive pressure wave, crackling air, broad natural stereo tail. Dry thunderclap. High fidelity sound effect.'),
    'detonation': (4, 137103, 1.4,
        'One immense close range explosion outside. Instantaneous sharp crack and extremely loud heavy punch in the chest, a massive shockwave and a short natural open air decay. Clean stereo cinematic sound effect, huge impact.'),
    'barrage': (4, 137105, 1.4,
        'Huge lightning strike ripping apart the sky with a deafening crack, explosive boom with fast sharp onset powerful bass punch underneath. Thunderclap sound effect close up, very loud, high definition, natural rolling thunder.'),
    'blast': (4, 137106, 1.4,
        'A single thunderous artillery blast outdoors. Violent dramatic short explosion with a fierce ripping crack, powerful full bodied explosive sound and slapback echo. Clean field recording from nearby, stereo, high dynamic range.'),
    'crash': (4, 137107, 1.4,
        'Single lightning strike from directly beneath. Ear splitting crack and instantaneous massive boom of thunder with a crisp violent tearing sound followed by a powerful thunderclap reverberating through the canyon. Close dry storm stereo recording.'),
}
impact_negative = 'music, speech, percussion, rain, distortion, beeps, synth, cartoon'
negative = 'music, voices, rain, traffic, speech, electronic beeps, laser, cartoon, game, drums, gunfire, clipping, distortion'

if __name__ == '__main__':
    root = Path(sys.argv[1]).resolve()
    for name in sys.argv[2:] or takes:
        seconds, seed, cfg, prompt = takes[name]
        path = Path(__file__).resolve().with_name(name + '.wav')
        if path.exists():
            continue
        cmd = [root / '.venv/bin/python', '-u', 'scripts/sa3_mlx.py',
               '--dit', 'medium', '--decoder', 'same-l', '--steps', '8',
               '--seconds', str(seconds), '--seed', str(seed), '--prompt', prompt,
               '--cfg', str(cfg), '--out', path]
        if cfg != 1:
            cmd.extend(['--negative-prompt', impact_negative if cfg == 1.4 else negative])
        subprocess.run(cmd, cwd=root, check=True)
