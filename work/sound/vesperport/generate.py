"""Stable Audio 3 Medium. Pass the optimized/mlx directory as the first argument."""
from pathlib import Path
import subprocess as sp
import sys

root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
cues = {
    "masonry": (3, "Massive medieval stone arch crumbling. Abrupt sharp stone break, several deep staggered heavy boulders crashing on cobbles followed by smaller gravel. Realistic close detailed cinematic stereo foley."),
    "needle": (2, "A thin glass blade suddenly ripping through dense silk, quick snapping brittle glass attack followed by a very delicate high pitched shimmer. Fantasy magic sound effect."),
    "undertow": (3, "A reversed sucking gust of wind sweeping inward, tightening into a tense metallic cable creaking under extreme tension. Stereo dark fantasy magic sound design."),
    "ransom": (2, "A huge crossbow snapping with a powerful bass thump and immediate whistling rushing air, kinetic wide stereo game sound effect."),
    "memory": (4, "A porcelain vase unbreaking in reverse, skittering fragments rattling and assembling backwards in stereo, soft shimmering crystal resonance."),
    "roost": (3, "Flock of bats swarming past your head in a cave, frantic leathery wings flapping in waves and subtle animal squeaks, detailed wildlife stereo."),
    "vault": (5, "Enormous ancient clockwork cathedral opening overhead, huge bronze gears groaning in rising pitch, massive clunk, cavernous rumbling reverberation. Dark fantasy stereo sound design."),
    "moon": (5, "A colossal cinematic impact, deep resonant sub bass slam with an enormous sparkling explosion of shattered glass, tail of rolling thunder, immense scale."),
    "quay": (15, "Ambient field recording at a bustling waterfront street, gentle lapping water, distant indistinct crowd murmur, seagulls and distant carriage wheels on cobblestone, even seamless city ambience."),
    "axle": (4, "A vintage roadster engine idling then revving past on a cobbled city road, low and warm, stereo realistic location sound."),
}
for i, (name,(duration,prompt)) in enumerate(cues.items()):
    if len(sys.argv)>2 and name not in sys.argv[2:]: continue
    path=out/(name+'.wav')
    if not path.exists():
        print(name, flush=True)
        sp.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l',
                '--seconds',str(duration),'--steps','8','--seed',str(721103+i),'--prompt',prompt,
                '--negative-prompt','music, intelligible speech, clipping, distortion, glitch','--out',path],cwd=root,check=True)
    sp.run(['ffmpeg','-loglevel','error','-y','-i',path,'-af',
            f'silenceremove=start_periods=1:start_silence=0.015:start_threshold=-46dB,areverse,afade=t=in:d=0.15,areverse,afade=t=in:d=0.006,loudnorm=I=-19:TP=-2:LRA=9',
            '-ar','32000','-ac','2','-c:a','pcm_s16le',out.parents[2]/'public/sfx'/('vp_'+name+'.wav')],check=True)
