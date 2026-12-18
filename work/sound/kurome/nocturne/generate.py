"""Stable Audio 3 Medium. Supply the optimized/mlx directory as the only argument."""
from pathlib import Path
import subprocess, sys
runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parent
cues = {
 'hush':(4,'Creepy close up antique porcelain marionette coming alive, delicate rattling of ceramic ball joints then two eerie wooden clicks in silence.'),
 'silver':(2,'Single delicate bright metallic click as a katana guard loosens from its wooden sheath, short isolated clear ringing decay, close foley.'),
 'iaido':(2,'A violent razor sharp fast Japanese katana slash, very crisp high whip through air, steel blade strike with bright metallic singing tail, isolated game audio.'),
 'velvet':(3,'Beautiful reverse whoosh swelling out of silence, layered fluttering silk and eerie windy whispers, stops abruptly.'),
 'scissor':(3,'An enormous rusty pair of iron shears slowly opening, blades scraping against each other with growing tension, stereo metallic rasp.'),
 'snip':(2,'Sharp brutal double metallic snip of giant steel scissors slamming shut, cinematic low impact with a very short metallic decay.'),
 'key':(3,'An antique music box wound up with a brass key, crisp mechanical clockwork ratchet clicks and a squeaky spring tensing up, dry foley.'),
 'tick':(2,'One single loud tick and tock of a creepy grandfather clock, isolated woody knock with subtle ghostly echo.'),
 'glass':(3,'Porcelain doll shattering violently in a stone cathedral, sharp ceramic impact followed by tiny glassy pieces tinkling down onto marble.'),
 'breath':(3,'A single soft female gasp followed by a long eerie ghostly sigh in a silent stone hall, haunting intimate breath foley no words.'),
 'needle':(2,'Fast flurry of metal knives whistling by in the air and sticking in wood, sharp zipper flutter and distinct thunks, game sound effect.'),
 'silk':(3,'Massive flock of crows violently flapping wings, dark turbulent feather flutter in the foreground rushing past, isolated foley.'),
 'dancers':(6,'Lonely very delicate creepy mechanical music box lullaby in D minor, antique detuned metallic tines in a dark room, slow triple meter, haunted fairy tale instrumental.'),
 'waltz':(13,'Gothic virtuosic chamber orchestra dark sinister Viennese waltz in D minor, quivering solo violin melody over aggressive staccato cellos in three four time, building to a dramatic orchestral sting, instrumental.'),
 'shoe':(2,'A dancer high heel firmly stamps onto a wooden stage floor once with a loud distinct echo into a great hall.'),
 'chime':(3,'High crystal chime struck gently with a silver hammer, magical clear delicate resonant glass harmonics, long stereo decay.'),
 'fall':(4,'A heavy crystal chandelier tears loose and crashes onto stone floor with a devastating impact, glass shards and metal chains scattering across the room, huge sub bass cinematic sound design.'),
 'pull':(4,'Heavy metal chains pulling a huge wooden marionette up from the ground, winch groans and ominous creaks, slow metallic clanking.'),
 'choir':(10,'Huge dark haunting wordless female choir in an empty gothic cathedral, breathy soft sustained minor chord rises into an astonishing dissonant crescendo, distant long echo.'),
 'loom':(5,'An enormous ancient wooden structure groans and bends under stress, long low resonant monster creak over a thunderous bass rumble, wide stereo.'),
 'palm':(3,'Immense fist hitting a lacquered wood stage, immediate thick violent impact, cracking wood and deep cinematic rumble.'),
 'pluck':(3,'A taut steel cable under massive tension is violently plucked and snaps, deep twang with descending pitch and sharp whipping attack, huge reverb.'),
 'cutoff':(3,'A piercing sword penetrating plate armor and breaking, sharp shattering transient with a ringing metallic cutoff.'),
 'grave':(5,'Apocalyptic orchestral horror sting with very deep bass trombones and shrieking strings, immediate huge layered thunder impact with debris and cavernous decay.'),
 'bye':(5,'Two fragile high music box notes, final descending minor phrase of a tragic lullaby, lingering delicate resonance fades into total silence.'),
}
for i,(name,(seconds,text)) in enumerate(cues.items()):
    target=dest/(name+'.wav')
    if target.is_file() and target.stat().st_size>4096: continue
    print(name,flush=True)
    subprocess.run([runner/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--steps','8','--seed',str(928510+i),'--seconds',str(seconds),'--prompt',text,'--negative-prompt','speech, lyrics, pop drums, EDM, clipping, distorted recording, background noise','--out',target],cwd=runner,check=True)
