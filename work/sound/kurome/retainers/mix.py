"""Cut the local Stable Audio 3 retainer sessions into short articulated attacks."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

source = Path(__file__).resolve().parent.parent
rate = 32000

def sample(name, start, length, speed=1, high=48):
    folder = "bloodline" if name in ("spindle", "harrow", "ivory") else "nocturne"
    if (source / "retainers" / f"{name}.wav").is_file():
        folder = "retainers"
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

cue("plant",.79,[(0,"plant",.057,.70,1,.94,0,55),(.011,"axe",0,.76,.83,.45,-.1,68),(.03,"ivory",.34,.63,1.42,.28,.31,640)],59)
cue("tomb",2.78,[(0,"tomb",.58,2.73,1,.79,0,43),(.24,"reel",1.2,1.8,.81,.23,-.34,330)])
cue("unfold",.76,[(0,"unfold",.028,.52,1,.78,.06,64),(.046,"dust",.27,.68,1.36,.33,-.27,246),(.07,"tomb",1.24,.57,-1.21,.32,0,80)])
# Put the first hard transient within the first 10 ms, leaving the
# pre-contact acceleration to rush/heave/vaultaxe. No stretched limiter tail.
cue("pike",.55,[
    (0,"plant",.060,.38,1.29,.68,0,690),
    (0,"pike",.102,.48,.84,.94,.11,88),
    (.003,"axe",.001,.38,1.27,.52,-.1,66),
    (.044,"ivory",.353,.48,1.45,.26,.14,500),
    (.101,"dust",.42,.36,1.55,.17,-.25,356),
],72)
cue("scythe",.69,[
    (0,"scythe",.917,.62,.685,.95,.18,47),
    (0,"verdict",.034,.38,1.16,.55,-.15,189),
    (.009,"scythe",.154,.51,.46,.72,-.32,102),
    (.062,"pike",.094,.44,-.81,.26,.26,657),
    (.085,"reel",1.21,.58,1.43,.21,.38,250),
],58)
cue("axe",.91,[
    (0,"axe",.001,.89,.68,1,0,36),
    (.001,"plant",.06,.44,.77,.73,-.09,164),
    (.015,"unfold",.039,.54,.63,.51,.19,160),
    (.073,"axe",.03,.72,1.23,.42,-.09,110),
    (.115,"dust",.409,.73,1.67,.29,.28,253),
    (.198,"unfold",.77,.53,1.54,.17,-.34,330),
],47)
cue("reel",.58,[(0,"reel",.85,.56,1.37,.58,.23,78),(.016,"tomb",1.23,.53,-1.53,.53,-.3,62)])
cue("verdict",1.09,[(0,"verdict",.032,.91,1,.96,0,50),(.008,"pike",.102,.89,.69,.52,.29,130),(.016,"scythe",.91,.85,.63,.5,-.28,83),(.074,"ivory",.351,.97,.88,.42,0,474)],42)
cue("dust",.49,[(0,"dust",.32,.48,1.42,.81,-.28,210),(.049,"dust",1.02,.4,1.8,.53,.41,476)])
cue("draw",.29,[(0,"reel",1.17,.28,1.49,.57,.15,570),(.05,"plant",.057,.22,1.47,.46,0,970)])
cue("rush",.25,[(0,"pike",.065,.242,-.9,.67,-.24,210),(.045,"dust",.38,.2,-2.21,.54,.34,185)])
cue("heave",.29,[
    (0,"scythe",.159,.268,-.66,.86,-.38,125),
    (.05,"dust",.38,.216,-1.52,.42,.21,210),
    (.13,"pike",.1,.14,-.68,.42,0,444),
])
cue("vaultaxe",.48,[
    (0,"unfold",.879,.38,1.2,.47,.14,330),
    (.09,"axe",.01,.36,-.78,.78,0,53),
    (.235,"scythe",.17,.21,-.95,.52,-.12,166),
])
