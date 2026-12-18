"""Cut the local Stable Audio 3 joint, steel and cable sessions into short articulated attacks."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

source = Path(__file__).resolve().parent.parent
rate = 32000

def sample(name, start, length, speed=1, high=48):
    folder = "bloodline" if name in ("spindle", "harrow", "ivory") else "nocturne"
    data, r = sf.read(source / folder / f"{name}.wav", always_2d=True)
    data = data[round(start*r):round((start+length*abs(speed))*r)]
    if speed < 0:
        data = data[::-1]
    data = resample_poly(data, rate, round(r*abs(speed)), axis=0)
    data = sosfilt(butter(2, high, fs=rate, btype="highpass", output="sos"), data, axis=0)
    x = np.arange(len(data))/rate
    data *= np.minimum(1,np.minimum(x/.0016,(x[-1]-x)/min(.18,length*.32)))[:,None]
    return data/max(.0001,abs(data).max())

def cue(name, length, layers, bass=0):
    a = np.zeros((round(rate*length),2))
    for delay, key, start, duration, speed, volume, pan, high in layers:
        s = sample(key,start,duration,speed,high)
        sub = a[round(rate*delay):][:len(s)]
        sub += s[:len(sub)]*volume*np.sqrt([1-pan,1+pan])
    if bass:
        t = np.arange(len(a))[:,None]/rate
        a += .56*np.exp(-t*8.8)*np.sin(2*np.pi*(bass*t+2.57*(1-np.exp(-42*t))))
    a = np.tanh(a*1.47)
    a *= .86/abs(a).max()
    a[-600:] *= np.linspace(1,0,600)[:,None]
    print(name,round(np.sqrt((a*a).mean()),3),round(1000*np.where(abs(a).max(axis=1)>.06)[0][0]/rate))
    sf.write(source.parents[2]/"public"/"sfx"/f"kn_{name}.wav",a,rate)

cue("scuttle",.94,[
   (t,"hush",.12+i*.036,.114,speed,.43+.1*(i%2),(-1)**i*.52,650)
   for i,(t,speed) in enumerate(zip([0,.125,.202,.258,.39,.437,.489,.522],[.76,1.14,1.3,.93,.88,1.35,1.61,1.1]))
]+[(.13,"spindle",0,.75,.71,.5,.18,270),(.02,"loom",.37,.8,.98,.4,0,62)])
cue("silkcast",.42,[(0,"velvet",.65,.36,-1.63,.52,0,210),(.17,"needle",.34,.22,.84,.52,.16,380)])
cue("fang",.83,[(0,"snip",.09,.58,1.31,.76,0,82),(.012,"shoe",.02,.7,.61,.71,.1,45),(.067,"pluck",.04,.68,1.57,.32,-.27,380)],71)
cue("bite",.91,[(0,"palm",.11,.84,1.34,.79,0,45),(.014,"ivory",.35,.71,.85,.58,-.24,540),(.073,"snip",.09,.55,.78,.46,.31,170)],57)
cue("windweb",1.27,[(0,"harrow",.13,1.26,-.81,.59,0,91),(.19,"spindle",.09,.62,1.47,.42,.34,287),(.48,"pluck",.05,.75,-1.1,.62,-.25,310)])
cue("drawtight",1.42,[(0,"pluck",.041,1.38,.71,.77,.11,56),(.008,"iaido",.342,.82,.8,.71,-.13,250),(.02,"palm",.104,1.3,.75,.73,.02,42),(.126,"glass",.03,.94,1.32,.44,.27,610)],43)
