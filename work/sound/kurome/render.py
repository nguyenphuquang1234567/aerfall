"""One take per sound. Keep source takes for re-mixing, never auto-retry a failed request."""
import subprocess as sp
from pathlib import Path
root=Path('work/record/kurome')
root.mkdir(parents=True, exist_ok=True)
sounds={
'bank':(9,'Quiet cold riverside at dusk, water lapping on wood, creaking ferry timbers, faint distant bamboo chimes, seamless peaceful atmospheric ambience'),
'draw':(1.2,'Close crisp katana unsheathing, single thumb click then a clean high singing blade scrape with short decay'),
'cut':(1,'Instant sharp single iaido sword cut through silk, air cracks with a short visceral low end, no vocals'),
'clasp':(1.5,'Heavy lacquered samurai shield struck point blank with hammer, resonant wood and metal rattle on attack, woody sub bass'),
'string':(1.3,'A huge bowstring pulling taut, twisting cord under strain with rising creak'),
'bolt':(1,'Quick snap of a Japanese longbow followed by a piercing whistling arrow thunk, immediate onset'),
'raise':(2.4,'Necromancer calling the dead, reversed sigh sucked into chattering wooden puppet joints, wet hollow courtyard reflections'),
'snap':(1.3,'Vicious whip of a tight steel cable breaking, twang bends down into granular debris'),
'drum':(2,'Single thunderous festival taiko accent, deep skin impact at onset, a few bone rattles bounce, long resonant tail'),
'march':(4.4,'An advancing legion of heavy armored boots marching over hollow planks in unison with metallic clanking, building in intensity'),
'ram':(2.4,'Giant wooden gates smashing together violently, splinter spray, immense deep cinematic slam up front with a receding rumble'),
'tide':(4.7,'Ancient wooden ship violently rising from deep underwater, massive displaced water, splintering and ropes straining'),
'jaw':(1.8,'Enormous skeletal monster bite, huge clacking jaws and snapping timber on attack, dark short bass growl'),
'howl':(3.5,'Distant eerie bend of a gigantic hunting horn mixed with a rising monstrous inhale across a canyon'),
'last':(3.8,'Cataclysmic giant blade descending onto a frozen river, instantaneous layered steel impact, thunderclap, glassy frozen shards cascading into deep silence'),
'leave':(3.5,'A tiny antique Japanese hand bell falls on wood and rolls away, delicate and sad long ringing decay')}
for name,(sec,prompt) in sounds.items():
    path=root/(name+'.mp3')
    if not path.exists():
        flag=path.with_suffix('.started')
        if flag.exists():raise RuntimeError('Check ElevenLabs history before continuing')
        flag.touch()
        sp.run(['elevenlabs','text-to-sound-effects','convert','--model-id','eleven_text_to_sound_v3','--text',prompt,'--duration-seconds',str(sec),'--prompt-influence','0.54','--output',str(path)]+(['--loop','true'] if name=='bank' else []),check=True)
    sp.run(['ffmpeg','-loglevel','error','-y','-i',str(path),'-ac','1','-ar','32000','-af','silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.008,alimiter=limit=0.88:level_in=1.3:level=0' if name!='bank' else 'anull','public/sfx/k_'+name+'.wav'],check=True)
    print(name, path.stat().st_size,flush=True)
