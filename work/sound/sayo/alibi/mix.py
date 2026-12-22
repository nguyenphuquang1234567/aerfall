"""Edit the fifteen SA3 takes into event stems. All entries are seconds, stereo."""
from pathlib import Path
from fractions import Fraction
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt

src = Path(__file__).resolve().parent
out = src.parents[3]/'public'/'sfx'
hz = 32000
n = lambda t: round(t*hz)
def stem(name, duration, clips, level=.18):
    tape = np.zeros((n(duration),2))
    for at, source, start, length, rate, weight, pan, low in clips:
        fs, a = wavfile.read(src/(source+'.wav'))
        ratio = Fraction(hz/float(fs*rate)).limit_denominator(1000)
        x = resample_poly(a[round(start*fs):round(fs*(start+length))].astype(float),
                          ratio.numerator,ratio.denominator,axis=0)[:len(tape)-n(at)]
        x = sosfilt(butter(2,low,fs=hz,btype="high",output="sos"),x,axis=0)
        x /= max(np.max(np.abs(x)),np.sqrt(np.mean(x*x))*4.3)
        x[:24] *= np.linspace(0,1,24)[:,None]
        fade=min(len(x)//3,n(.17))
        x[-fade:] *= np.linspace(1,0,fade)[:,None]**2
        tape[n(at):n(at)+len(x)] += x * weight * np.sqrt([1-pan,1+pan])
    # Keep the leading transient. Gentle saturation catches overlapping peaks.
    tape *= min(1.5/np.max(abs(tape)),level/np.sqrt(np.mean(tape*tape)))
    tape = np.tanh(tape)
    wavfile.write(out/('s_'+name+'.wav'),hz,np.round(32767*tape).astype('int16'))

stem('paper',12.93,[
  (.08,'crease',.28,.91,.92,.53,-.15,230),
  (.57,'bird',0,1.23,1.16,.56,.07,460),
  (1.48,'koto',.055,3.3,.86,.71,0,55),
  (1.66,'open',.33,2.6,1.43,.53,-.15,45),
  (2.61,'lift',.08,4.4,.87,.24,0,32),
  (4.88,'koto',.052,2.8,.73,.49,.18,55),
  (7.33,'lift',.05,3.76,1.18,.45,0,23),
  (8.1,'bird',0,1.55,.52,.43,-.29,160),
  (8.58,'koto',.05,2.12,1.18,.61,.38,60),
],.112)
stem('flight',1.16,[(0,'fold',1.14,.96,1.37,.63,0,110),(.03,'crease',.36,.6,1.52,.61,.28,360)])
stem('brush',.63,[(0,'brush',1.5,.7,1.17,.71,0,160),(.3,'fold',1.06,.5,1.52,.83,0,64)])
stem('panel',1.34,[(0,'clap',.064,1.12,.86,.92,0,170),(.002,'fold',1.45,1.14,.92,1,0,29),
                   (.054,'open',1.79,.98,.79,.61,0,44),(.16,'brush',1.77,.69,.88,.4,.17,190)])
stem('peel',1.59,[(0,'tear',.14,2.1,1.39,.72,0,116),(.49,'inhale',.53,1.16,1.32,.79,-.26,35)])
stem('draw',1.32,[(0,'inhale',.14,1.59,1.2,.87,0,33),(.41,'steel',.02,.72,.79,.29,.35,620)])
stem('lock',.26,[(0,'catch',.103,.26,1.17,.93,0,85)])
stem('rend',2.46,[(0,'steel',.247,1.13,1.25,.88,-.26,250),(0,'clap',.066,.85,.68,.8,.25,210),
                  (.018,'break',.046,2.65,.69,1.24,0,24),(.075,'tear',1.53,.97,.58,.68,.32,150),
                  (.165,'koto',.061,2.1,.68,.58,-.07,46),(.19,'snow',.56,2.9,1.16,.58,0,200)],.21)
stem('drop',.72,[(0,'drip',0,.68,.95,.66,0,240),(.03,'bird',0,.95,1.32,.28,-.12,610)])
stem('stamp',1.04,[(0,'clap',.064,.66,1.34,.92,-.15,220),
                      (.038,'open',1.84,1.2,.68,.77,0,42),
                      (.06,'tear',1.42,.86,.78,.77,.35,190),
                      (.15,'koto',.06,.87,1.22,.38,0,58)],.176)
