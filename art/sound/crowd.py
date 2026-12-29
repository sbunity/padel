# Живі оплески (CC0) → чисті стерео-звуки
import numpy as np, scipy.io.wavfile as wf
from scipy.signal import butter,sosfilt
SR=44100
def ld(n):
    _,x=wf.read(f'/tmp/smp/clap/{n}.wav'); return x/32768.
def f(x,c,k): return sosfilt(butter(2,np.array(c)/(SR/2),k,output='sos'),x)
def lim(x):  # поодинокі гучні ляскання біля мікрофона
    e=np.convolve(abs(x),np.ones(300)/300,'same'); g=np.minimum(1,(np.percentile(e,80)/(e+1e-6)))**.6; g=np.convolve(g,np.hanning(500)/np.hanning(500).sum(),'same'); return x*g
def room(x,d=.9,w=.25):
    r=np.random.default_rng(3); n=int(d*SR); t=np.arange(n)/SR; o=[]
    for c in x:
        ir=f(r.standard_normal(n)*np.exp(-t*6.9/d),5500,'lowpass'); ir/=np.sqrt((ir**2).sum()); L=len(c)+n; o.append(np.pad(c,(0,n))+w*np.fft.irfft(np.fft.rfft(c,L)*np.fft.rfft(ir,L),L))
    return np.array(o)
def wide(*xs):  # кілька записів ліворуч, посередині й праворуч
    n=min(map(len,xs)); p=np.linspace(.2,.8,len(xs)) if len(xs)>1 else [.5]; a=np.zeros((2,n))
    for x,q in zip(xs,p): x=x[:n]/np.sqrt((x[:n]**2).mean()); a+=np.array([x*np.sqrt(1-q),x*np.sqrt(q)])
    return a
def save(name,x,dur,fade,w=.25,a=.03):
    x=x[:,:int(dur*SR)]; t=np.arange(x.shape[1])/SR; x=x*np.minimum(1,t/a)*np.clip((dur-t)/fade,0,1)**1.5; x=room(f(x,120,'highpass'),w=w); x=np.tanh(x/np.percentile(abs(x),99.8)*.85); x*=.85/abs(x).max(); wf.write(f'out/{name}.wav',SR,(x.T*32767).astype(np.int16)); print(name,x.shape[1]/SR)
A,B=ld('5-221568-A'),ld('5-221567-A'); S,H,G,F=map(ld,('3-138114-A','3-149465-A','2-25292-A','1-115921-A'))
def sh(x,s): return np.roll(x,int(s*SR))
save('p1',wide(A),4.2,2.2)
save('p2',wide(B),4.2,2.2)
save('p3',wide(lim(A),lim(B),lim(S)),4.4,2.6,.35)
save('p4',wide(lim(S),lim(sh(S,2.1))),3.6,2.2,.3,.12)
save('p5',wide(lim(H),lim(F),lim(sh(H,1.7))),3.4,2.2,.3,.12)
save('p6',wide(G,sh(G,2.3)),3.6,2.2,.3,.15)
