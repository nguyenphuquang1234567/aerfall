"""Regenerate Ilyra's original recordings with Stable Audio 3 Medium MLX."""
import sys, subprocess
from pathlib import Path
run=Path(sys.argv[1]).resolve()
out=Path(__file__).resolve().parent
cues={
 'unfold':(2, 'One silk folding fan snaps open with a flutter of stiff paper, crisp tiny wooden sticks clattering in a short ripple. Isolated detailed dry stereo foley.'),
 'reprise':(2,'Fast whipping cloth swish left to right ending with a powerful deep ripping air impact, sharp bright silvery whistle across the stereo field. Short immediate fantasy game sound effect.'),
 'battuta':(2,'A single sharp wooden orchestral clapper snap hitting a deep taiko drum hard with a powerful punch and short tight skin rattle. Intense isolated crisp stereo sound.'),
 'string':(3,'A single taut metallic piano wire pulled tight and plucked hard with a dramatic rising zing and a bent shimmering high resonant tail. Isolated stereo sound.'),
 'shiver':(3,'Single violent sparkling shatter of an immense stained glass cathedral window hitting the stone floor, snap then rain of shards pattering. Dark booming reverberant stereo impact.'),
 'rushline':(2,'Powerful stereo Doppler pass, very fast roaring wind with bright chimes rushing past like a silk banner whipping at tremendous speed, immediate sharp crack with airy tail.'),
 'rainkey':(2,'One crystal chime with a bright tuned attack ringing down like a glass droplet, pristine close mic overtones, gentle magical flutter tail.'),
 'column':(3,'Huge sharp hollow resonant piano key struck hard layered with a low heavy stone column slamming onto marble, cracking and scattering gravel, impactful stereo sound effect.'),
 'undertone':(4,'Swirling reverse ocean tide sucked inward suddenly, bubbles and an intense hollow sucking transition, rising airy glitter and deep sub rumble, cinematic tension.'),
 'undertowBell':(4,'A giant crashing wave slapping a sea wall with an immense hollow boom followed by glassy ice chunks and fizzing ocean spray. Wide dynamic stereo effect.'),
 'cathedral':(6,'A single towering low bronze cathedral bell tolled loudly in the distance with a powerful strike and beautiful ethereal beating overtones ringing out through a flooded hall, cinematic spacious stereo recording.'),
 'organ':(5,'Giant ominous pipe organ deep minor chord rising with intense crescendo and snapping to silence, grand gothic cathedral air pumping, enormous dark resonant bass and ethereal shimmering upper brass overtones, cinematic isolated stinger.'),
 'fracture':(4,'A single colossal marble monument falls with an immediate violent crack and huge resonant ground slam, rumbling floor shaking sub-bass explosion, real stone chunks falling and scattering, detailed cinematic game sound effect.'),
 'sun':(5,'Massive ominous solar eclipse magic charging, dark reverse swell building from silence into rising thunderous tidal gravity with a high ethereal metallic singing bowl shimmer. Cinematic fantasy trailer transition.'),
 'drown':(6,'Single cataclysmic impact of a star crashing into a deep ocean, deafening sharp bass blast, roaring volcanic steam with high crystalline echoes scattering across the stereo field and a long low rumble tail, cinematic game sound.'),
 'curtain':(5,'A cinematic reveal stinger. Delicate harp and chimes glissando over a rich resonant rising bowed cello and shimmering gong, haunting and beautiful. Single atmospheric fantasy game event, no voices.'),
 'hall':(18,'Continuous dark atmospheric soundscape inside a cavernous abandoned cathedral slowly filling with water. Very soft waves and deep distant resonances of wind through organ pipes in a beautiful vast mysterious hall. Calm wide stereo ambience.'),
 'finale':(6,'Short triumphant orchestral victory flourish, resonant brass and bright sweeping strings with a high glittering glissando and resolved major cathedral bell chord, spacious cinematic fantasy stereo stinger.'),
}
for i,(name,(length,prompt)) in enumerate(cues.items()):
 path = out / (name+'.wav')
 if path.exists(): continue
 print(name, flush=True)
 subprocess.run([run/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(47290+i),'--prompt',prompt,'--negative-prompt','voice, speech, singing, distortion, clipping, noise floor, drums loop','--out',path],cwd=run,check=True)
