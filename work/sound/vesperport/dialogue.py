"""ElevenLabs eleven_v4, Akiko dbynA1xvi0T1zszJ7EfE.
cyLNvxORQovUaWO7xgtf (selected), K77IoXDQsKw5h37mSDNr (alternate)
[whispering] 鏡よ、この街を覚えていて。 [long pause] [coldly] 天と地を、裏返せ。 [long pause] [intense] 黒き月よ、すべてを見届けよ！
"""
import subprocess
from pathlib import Path
here = Path(__file__).resolve().parent
for key,start,end in [('remember',0,3),('invert',4.09,6.32),('witness',7.29,10.08)]:
    subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(start),'-to',str(end),
                    '-i',here/'akiko0.mp3','-af',f'loudnorm=I=-17:TP=-2:LRA=8,afade=t=in:d=0.01,afade=t=out:st={end-start-.04}:d=0.04',
                    '-ar','32000','-ac','1',here.parents[2]/'public/sfx'/f'vp_{key}.wav'],check=True)
