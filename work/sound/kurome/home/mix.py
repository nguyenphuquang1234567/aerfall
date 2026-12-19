"""Edit Stable Audio 3 source takes to the telegraph, command and contact clocks."""
from pathlib import Path


import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

folder = Path(__file__).resolve().parent
dest = folder.parents[3] / 'public/sfx'
rate = 32000


def wave(name, start, length, speed, high):
    data, r = sf.read(folder / (name + '.wav'), always_2d=True)
    data = data[round(start*r):round((start+length*speed)*r)]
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
    sf.write(dest / f'kn_sw_{name}.wav',a,rate)


# start in the take, playback ratio, amplitude, offset in cue, high pass
mix('bell',.51,('bell',0,1.04,.75,0,188),('bell',.033,1.53,.23,.098,200))
mix('bones',.59,('bone',.392,1.02,.76,0,134),('bone',.542,.76,.56,.133,60),('silk',.338,1.1,.22,0,108))
mix('call',1.074,('bay',.41,1.39,.83,0,95),('sigh',.08,.74,.26,.02,88))
mix('snarl',.53,('snarl',.14,1.17,.73,0,54),('bone',.54,.95,.41,.02,140))
mix('dive',.529,('rush',.145,1.16,.77,0,45),('silk',.748,1.02,.41,.04,163))
mix('bite',.51,('bite',.15,.91,.86,0,63),('rift',.113,1.17,.57,0,46),('shut',.053,1.34,.32,0,244))
mix('under',.62,('rift',.145,.68,.58,0,55),('bay',1.3,.76,.25,0,89))
mix('silk',.41,('silk',.322,.96,.65,0,168),('bone',.636,.78,.32,.054,86))
mix('shut',.68,('shut',.054,.91,.83,0,54),('bite',.157,.73,.76,0,42),('bone',.42,1.31,.38,.1,201))
mix('sigh',.81,('sigh',.068,.99,.75,0,90),('bay',1.524,.88,.18,.089,130))
mix('split',.68,('rift',.128,1.34,.79,0,50),('bell',.024,.78,.71,0,234),('shut',.078,1.81,.39,.018,377))
mix('hit',.34,('bite',.157,.68,.73,0,36),('snarl',.292,1.3,.29,.01,64))

# Eleven v4, Yuki JTlYtJrcTzPC71hMLOxo. Both lines from take 1, original pitch.
mix('welcome',.919,('yuki1',.181,1,.86,0,102))
mix('stay',1.202,('yuki1',2.038,1,.82,0,94))
