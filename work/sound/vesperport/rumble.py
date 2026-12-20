from pathlib import Path
import sys,subprocess as sp
root=Path(sys.argv[1]).resolve()
out=Path(__file__).resolve().parent
for i,(name,duration,prompt) in enumerate([
 ('powder',4,'Cinematic isolated sound effect of a single massive powder barrel explosion outdoors in a stone alley. Sharp crack, deep bass thump, scattered wooden splinters and gravel rattling off cobblestones. Short echo, rich stereo.'),
 ('groan',4,'Stone cathedral losing its foundations, a deep building groan travelling side to side, shearing steel, creaking timber and plaster splitting, then a single heavy snap. Heavy cinematic destruction Foley.'),
 ('tinkle',2,'Window pane bursting outwards into a thousand tinkling sharp glass fragments cascading on pavement. Crisp short stereo foley.'),
 ('avalanche',6,'Immense multi storey stone clocktower collapsing down into the street, massive sustained low rolling rumble with individual crisp rapid crunchy impacts, cloud of dust settles into gravel and silence. Cinematic stereo sound effect.'),
 ('tremor',3,'Reverse sub bass drop building into an abrupt vacuum of silence, followed by a short crisp crystalline crack. Clean cinematic dark fantasy time stop sound effect.'),
 ('group',5,'A handful of terrified adults in a distant town square gasp and break into brief frantic shouts of alarm, panicked footsteps running away on stone paving, fading into distance. Cinematic stereo crowd walla.'),
]):
    path=out/(name+'.wav')
    if not path.exists():
        sp.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(duration),'--steps','8','--seed',str(817401+i),'--prompt',prompt,'--negative-prompt','music, intelligible speech, clipping, distortion, glitch','--out',path],cwd=root,check=True)
    sp.run(['ffmpeg','-loglevel','error','-y','-i',path,'-af','silenceremove=start_periods=1:start_silence=0.012:start_threshold=-44dB,areverse,afade=t=in:d=0.24,areverse,afade=t=in:d=0.006,loudnorm=I=-19:TP=-2:LRA=9','-ar','32000','-ac','2',out.parents[2]/'public/sfx'/('vp_'+name+'.wav')],check=True)
