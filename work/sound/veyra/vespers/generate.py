"""Stable Audio 3 Medium, isolated layers for the palace of night."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
 'bronze': (5,'One enormous very low pitched bronze funeral bell toll. Sharp solid metallic clapper attack, haunting rich harmonics ringing out through a vast Gothic cathedral for four seconds. Isolated stereo recording.'),
 'organ': (6,'Gothic pipe organ, a single very ominous low minor chord ringing in a stone basilica with a spectral wordless choir. Dark horror ritual, gentle crescendo.'),
 'stone': (4,'Gigantic ancient stone gates grinding upwards with deep groaning friction and heavy mechanical stone clunks, dark cavernous rumble.'),
 'rose': (3,'Huge stained glass window explodes violently outward, sharp shattering followed by a thousand tiny crystalline glass shards falling on a stone floor in stereo.'),
 'choir': (5,'Ethereal haunting cathedral choir of many distant voices sustaining a single dark dissonant open vowel, swelling like a supernatural sigh and fading into reverb.'),
 'pillar': (2,'Thunderous dark magic energy smashes down into marble, sharp high voltage crack, punchy sub bass slam, short echo and debris, cinematic game impact.'),
 'sky': (2,'Piercing descending high whistling wind with an ominous ghostly shriek ending abruptly, fantasy cinematic falling whoosh.'),
 'roof': (5,'Catastrophic collapse of a massive medieval stone castle, sudden explosive heavy rock impact then many bouncing boulders, cracking and falling debris, deep long stereo rumble.'),
 'fracture': (2,'An ancient massive metal church bell cracking apart under pressure, a single resonant violent crack, warped metallic tail.'),
 'relic': (3,'A single pure high pitched crystal chime with haunting harmonics floating over a long quiet cavernous reverb, isolated magic audio cue.'),
 'belfry': (6,'One single mournful, enormous low medieval church bell tolling the hour, extremely deep distinct dong with a long resonant decay. Recording inside a cathedral bell tower.'),
 'deathknell': (5,'Single giant gothic funeral bell toll, huge bass metallic strike, strong low sustained vibrating bronze ringing, deep sub resonance. Natural field recording.'),
 'rush':(2,'Heavy rushing air whoosh with a deep sub bass build up, a giant object hurtling past, short powerful dark wind gust, one shot cinematic sound effect.'),
 'breath':(2,'A short eerie demonic reverse breath swelling into a sharp swirling air swoosh. Heavy dark magic game sound effect.'),
 'thunder':(4,'A single colossal booming thunderclap overhead, massive sub bass impact, crushing rubble, huge epic cinematic destruction, resonant impact and dark rolling low tail.')
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(991725+i),
        '--prompt',prompt,'--negative-prompt','rhythmic music, speech, words, clipping, distortion, noise floor','--out',path],cwd=root,check=True)
