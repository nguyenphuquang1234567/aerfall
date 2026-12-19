"""Edit the 18 SA3 stems and Yuki's first directed take into gameplay cues."""
from pathlib import Path
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

folder = Path(__file__).resolve().parent
dest = folder.parents[3] / 'public/sfx'
rate = 32000


def wave(name, start, length, speed, high):
    data, r = sf.read(folder / (name + '.wav'), always_2d=True)
    data = data[round(start*r):round((start+length*speed)*r)]
    if name == 'yuki' and speed != 1:
        # Compress the last line into the recovery breath, keeping Yuki's pitch.
        out = subprocess.check_output(['ffmpeg','-loglevel','error','-f','f32le',
            '-ar',str(r),'-ac','1','-i','pipe:0','-af',f'atempo={speed}',
            '-f','f32le','pipe:1'],input=data.astype('float32').tobytes())
        data = np.frombuffer(out, 'float32')[:,None]
        speed = 1
    data = resample_poly(data, rate, round(r*speed), axis=0)
    data = sosfilt(butter(2, high, fs=rate, btype='highpass', output='sos'),data,axis=0)
    t = np.arange(len(data))/rate
    data *= np.minimum(1,np.minimum(t/.0018,(t[-1]-t)/min(.078,length*.25)))[:,None]
    return data/max(.0001,abs(data).max())


def mix(name, length, *layers):
    a = np.zeros((round(rate*length),2))
    for key, start, speed, volume, delay, high in layers:
        data = wave(key,start,length-delay,speed,high)
        target = a[round(rate*delay):][:len(data)]
        target += data[:len(target)]*volume
    a = np.tanh(a*1.25)
    a *= .88/max(.001,abs(a).max())
    a[-360:] *= np.linspace(1,0,360)[:,None]
    print(name,round(np.sqrt((a*a).mean()),3),round(1000*np.where(abs(a).max(axis=1)>.06)[0][0]/rate))
    sf.write(dest / f'kn_sm_{name}.wav',a,rate)


# JTlYtJrcTzPC71hMLOxo, Eleven v4, Japanese. No synthetic pitch processing.
mix('taste',1.05,('yuki',.185,1,.69,0,94))
mix('exhale',.32,('yuki',2.936,1,.72,0,103))
mix('gasp',.46,('yuki',4.112,1,.73,0,94))
mix('again',1.11,('yuki',6.16,1.39,.72,0,90))
mix('strain',.33,('strain',1.018,1.02,.75,0,163))
mix('paper',.404,('pouch',.286,1.14,.73,0,228))
mix('bite',.324,('biscuit',.609,.98,.88,0,120),('biscuit',.188,1.21,.29,.089,419))
mix('gulp',.215,('gulp',.043,.99,.7,0,100))
mix('heart',.314,('pulse',.003,1.14,.83,0,29),('pulse',.966,1.07,.36,.007,34))
mix('grip',.226,('grip',.438,1,.79,0,163),('grip',1.036,1.06,.49,.079,400))
mix('step',.203,('foot',.684,.95,.86,0,50),('scrape',.31,1.34,.21,.02,320))
mix('skid',.411,('scrape',.467,.96,.77,0,72),('foot',.69,.77,.41,.013,67))
mix('draw',.294,('cut',.118,1.02,.84,0,97),('whisk',.149,.95,.39,.055,374))
mix('back',.283,('whisk',.053,1.12,.78,0,145),('point',.038,1.2,.39,.058,377))
mix('down',.307,('cut',.155,.83,.88,0,58),('shear',1.104,1.32,.34,.047,150))
mix('thrust',.246,('point',.014,1.04,.8,0,181),('cut',.188,1.36,.38,.034,144))
mix('rise',.249,('whisk',.132,1.16,.88,0,176),('cut',.172,1.02,.52,.048,338))
mix('spin',.259,('cut',.149,1.15,.75,0,74),('whisk',.171,1.04,.67,.026,174))
mix('tear',.541,('shear',1.053,.93,.95,0,44),('whisk',.121,.87,.57,.036,257),('point',.011,1.1,.57,.019,481))
mix('hit',.178,('edge',.057,1.16,.81,0,98),('point',.074,1.18,.44,0,341))
mix('chop',.207,('edge',.059,.88,.83,0,62),('whisk',0,1.36,.45,0,324))
mix('point',.182,('point',.061,1.27,.77,0,167),('edge',.064,1.16,.55,0,120))
# The body of the strike is contact-only. The metal drag belongs to
# the actual landing and is audible on a clean dodge as well.
mix('break',.77,('crack',.362,.94,1.11,0,39),('edge',.059,.69,.76,0,37),
    ('drop',.077,1.075,.79,.014,31),('shear',1.097,.78,.69,.009,88),('point',.063,.91,.52,.028,462))
mix('drag',.49,('stone',.372,1.15,.87,0,144),('foot',.69,.81,.69,0,58),('scrape',.493,1.09,.51,.016,103))

mix('latch',.302,('tsuba',.268,1.04,.81,0,206),('grip',.45,1.19,.25,0,350))
mix('launch',.384,('launch',.007,.91,.91,0,35),('scrape',.427,1.19,.47,.016,158),('cut',.147,.81,.39,.049,127))
