from pathlib import Path
import subprocess as sp
here=Path(__file__).resolve().parent
for actor,segments in {
 'nana0':[(0,1.71),(2.27,4.41),(4.97,6.76),(7.34,9.52)],
 'atsushi0':[(0,2.09),(3.25,4.83),(5.38,6.41),(7.36,9.28)],
 'fuuka0':[(0,2.09),(2.21,3.34),(3.87,5.41),(5.73,7.44)],
}.items():
 for i,(start,end) in enumerate(segments):
  sp.run(['ffmpeg','-y','-loglevel','error','-ss',str(start),'-to',str(end),'-i',here/(actor+'.mp3'),'-af',f'afade=t=in:d=0.004,afade=t=out:st={end-start-.046}:d=0.045,highpass=f=95,loudnorm=I=-16:TP=-2:LRA=8,aecho=0.87:0.84:56|125:0.15|0.065','-ac','1','-ar','32000',here.parents[2]/'public/sfx'/f'vp_{actor[:-1]}{i}.wav'],check=True)
