# П'ять музичних ескізів. Усе пишеться «по колу», тому петля без шва.
import numpy as np, scipy.io.wavfile as wf, sys
from scipy.signal import butter, sosfilt, sosfiltfilt
SR=44100; TAU=2*np.pi
hz=lambda n:440*2**((n-69)/12)
R=np.random.default_rng(7)
def filt(x,f,k,o=2):
    return sosfilt(butter(o,np.array(f)/(SR/2),k,output='sos'),x)
class T:
    def __init__(s,bpm,bars=16,swing=0):
        s.st=60/bpm/4; s.bars=bars; s.N=round(s.st*16*bars*SR); s.sw=swing; s.b={}
    def bus(s,n): return s.b.setdefault(n,np.zeros((2,s.N)))
    def at(s,bar,st): return (bar*16+st+(s.sw if int(st)%2 else 0))*s.st
    def put(s,bus,bar,st,x,v=1,pan=0,hum=.004):
        i=int((s.at(bar,st)+R.uniform(0,hum))*SR); o=s.bus(bus); a=(pan+1)*np.pi/4
        idx=(i+np.arange(len(x)))%s.N
        np.add.at(o[0],idx,x*v*np.cos(a)*1.2); np.add.at(o[1],idx,x*v*np.sin(a)*1.2)
    def duck(s,bus,depth,steps=(0,4,8,12),rel=.22):
        g=np.ones(s.N); t=np.arange(int(rel*SR))/SR/rel; c=1-depth*(1-t)**2
        for b in range(s.bars):
            for st in steps:
                i=int(s.at(b,st)*SR); idx=(i+np.arange(len(c)))%s.N; g[idx]=np.minimum(g[idx],c)
        s.b[bus]=s.bus(bus)*g
    def lp(s,bus,f,k='lowpass',o=2):  # по колу
        x=s.bus(bus); y=np.concatenate([x,x],1); s.b[bus]=filt(y,f,k,o)[:,s.N:]
    def rev(s,sends,dec=1.6,pre=.02,lo=250,hi=6000):
        n=int(dec*1.6*SR); t=np.arange(n)/SR; ir=R.standard_normal((2,n))*np.exp(-t*6.9/dec)*np.minimum(1,t/.012)
        ir=filt(filt(ir,hi,'lowpass'),lo,'highpass'); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
        src=sum(s.bus(k)*v for k,v in sends.items()); H=np.zeros((2,s.N)); p=int(pre*SR); m=min(n,s.N-p); H[:,p:p+m]=ir[:,:m]
        s.b['rev']=np.fft.irfft(np.fft.rfft(src)*np.fft.rfft(H),s.N)
    def echo(s,bus,steps,fb=.4,v=.3,hi=3500):
        x=s.bus(bus); w=x*0; d=int(steps*s.st*SR); y=x
        for k in range(1,6):
            y=filt(np.roll(y,d,1)[::-1],hi,'lowpass')*fb if k>1 else filt(np.roll(y,d,1),hi,'lowpass'); w+=y
        s.b[bus]=x+w*v
    def mix(s,name,lv,drive=1.0):
        m=sum(s.b[k]*v for k,v in lv.items()); m=np.concatenate([m,m],1); m=filt(m,38,'highpass'); m=m+.75*filt(m,1800,'highpass',1); mid,sd=m.mean(0),(m[0]-m[1])/2; sd=filt(sd,200,'highpass')*1.45; m=np.array([mid+sd,mid-sd])[:,s.N:]
        m/=np.percentile(abs(m),99.7); m=np.tanh(m*.8*drive); m*=.89/abs(m).max()
        wf.write(f'out/{name}.wav',SR,(m.T*32767).astype(np.int16)); print(name,round(s.N/SR,1),'s',{k:round(float(np.sqrt((s.b[k]**2).mean())*v),3) for k,v in lv.items()})
def env(n,a=.004,r=.02):
    t=np.arange(n); return np.minimum(1,t/(a*SR))*np.minimum(1,(n-t)/(r*SR))
def tt(d): return np.arange(int(d*SR))/SR
def saws(f,d,k=5,det=.006):
    t=tt(d); o=0
    for j in range(k):
        g=f*(1+det*(j-(k-1)/2)/max(1,(k-1)/2)); H=int(min(28,15000/g)); p=R.uniform(0,1)
        o=o+sum(np.sin(TAU*h*(g*t+p))/h for h in range(1,H+1))
    return o/k*.6
# --- ударні
def kick(p=48,top=130,d=.28,click=.12):
    t=tt(d*1.6); f=p+top*np.exp(-t/.018); x=np.sin(TAU*np.cumsum(f)/SR)*np.exp(-t/(d*.38)); c=filt(R.standard_normal(len(t)),3000,'lowpass')*np.exp(-t/.003)*click; return (x+c)*env(len(t),.0008,.03)
def snare(tone=190,d=.13,lo=1200,hi=8000):
    t=tt(.35); return filt(R.standard_normal(len(t)),[lo,hi],'bandpass')*np.exp(-t/(d*.45))*.9+np.sin(TAU*tone*t*(1+.3*np.exp(-t/.01)))*np.exp(-t/.045)*.55
def clap(d=.1):
    t=tt(.35); e=sum(np.where(t>=q,np.exp(-(t-q)/.006),0) for q in (0,.011,.021))*.6+np.where(t>=.03,np.exp(-(t-.03)/(d*.5)),0); return filt(R.standard_normal(len(t)),[900,5200],'bandpass')*e*.8
def snap():
    t=tt(.22); return (filt(R.standard_normal(len(t)),[1600,3600],'bandpass')*np.exp(-t/.018)*1.4+np.sin(TAU*2150*t)*np.exp(-t/.008)*.3)*env(len(t),.001)
def rim():
    t=tt(.08); return (np.sin(TAU*1720*t)*.5+np.sin(TAU*820*t)*.6)*np.exp(-t/.01)
def hat(d=.03,lo=7500):
    t=tt(d*6); return filt(R.standard_normal(len(t)),lo,'highpass')*np.exp(-t/d)
def shaker():
    t=tt(.12); return filt(R.standard_normal(len(t)),[4500,11000],'bandpass')*np.minimum(1,t/.025)*np.exp(-np.maximum(0,t-.025)/.022)
def conga(f):
    t=tt(.4); return (np.sin(TAU*f*t*(1+.08*np.exp(-t/.02)))*np.exp(-t/.075)+filt(R.standard_normal(len(t)),[800,3000],'bandpass')*np.exp(-t/.005)*.5)
# --- тональні
def rhodes(n,d,v=.7):
    f=hz(n); t=tt(d+.25); m=np.exp(-t/.5)*(.5+1.3*v)*min(1,300/f)**.4; x=np.sin(TAU*f*t+m*np.sin(TAU*f*t+.3))*.8+np.sin(TAU*f*14*t)*np.exp(-t/.035)*.05*v*(f*14<16000)
    return x*np.exp(-t/(1.6*(300/f)**.3))*env(len(t),.003,.22)*v
def mallet(n,d=.5,v=1):
    f=hz(n); t=tt(1.1); return (np.sin(TAU*f*t)*np.exp(-t/.23)+.28*np.sin(TAU*f*3.93*t)*np.exp(-t/.05)+.07*np.sin(TAU*f*9.2*t)*np.exp(-t/.018))*env(len(t),.0015,.1)*v
def pluck(n,d=.35,cut=2600,k=5):
    x=saws(hz(n),d+.35,k); t=tt(d+.35); t=t[:len(x)]; a=filt(x,cut,'lowpass'); b=filt(x,600,'lowpass'); w=np.exp(-t/.07); return (a*w+b*(1-w))*np.exp(-t/(d*.7))*env(len(x),.002,.1)
def pad(ns,d,cut=1400):
    x=sum(saws(hz(n),d,5,.009) for n in ns); return filt(x,cut,'lowpass')*env(len(x),.25,.35)/len(ns)**.5
def guitar(n,d,bright=.5,mute=1.0):
    f=hz(n); N=int((d+.15)*SR); P=SR/f-.5; L=int(P); fr=P-L
    ex=filt(R.uniform(-1,1,L+1),900+6500*bright,'lowpass'); ex-=ex.mean(); y=np.zeros(N+L+2); y[:L+1]=ex; g=.5**(1/(f*.33*mute)) if mute<1 else .997
    # поперіодно, векторно
    i=L+1
    while i<N:
        m=min(L-1,N-i); s=np.arange(i,i+m); a=y[s-L]; b=y[s-L-1]; y[s]=g*((1-fr)*(a*.5+b*.5)+fr*(b*.5+y[np.maximum(0,s-L-2)]*.5)); i+=m
    x=y[:N]; x=x+.35*filt(x,[350,900],'bandpass'); return x*env(N,.0008,.05)
def sub(n,d,grit=.25):
    f=hz(n); t=tt(d+.05); return np.tanh((np.sin(TAU*f*t)+grit*np.sin(TAU*2*f*t)*np.exp(-t/.15)+grit*.4*np.sin(TAU*3*f*t)*np.exp(-t/.08))*1.1)*env(len(t),.005,.04)*np.exp(-t/1.6)
def fbass(n,d):
    x=saws(hz(n),d+.06,1); t=np.arange(len(x))/SR; w=np.exp(-t/.05); return (filt(x,2200,'lowpass')*w+filt(x,380,'lowpass')*(1-w)+.6*np.sin(TAU*hz(n)*t))*env(len(x),.002,.03)*np.exp(-t/.5)
def organ(n,d):
    f=hz(n); t=tt(d+.05); return (np.sin(TAU*f*t)+.55*np.sin(TAU*2*f*t)+.35*np.sin(TAU*3*f*t)*np.exp(-t/.06)+.12*np.sin(TAU*5*f*t)*np.exp(-t/.03))*env(len(t),.002,.03)*np.exp(-t/.25)
def flute(n,d):
    f=hz(n); t=tt(d+.12); vib=1+.004*np.sin(TAU*5*t)*np.minimum(1,t/.25); p=TAU*np.cumsum(f*vib)/SR; return (np.sin(p)+.22*np.sin(2*p)+.07*np.sin(3*p)+.03*R.standard_normal(len(t)))*env(len(t),.03,.1)

def tropic():  # тропікал-хаус
    s=T(110); C=[[53,57,60,64],[55,59,62,64],[52,55,59,62],[57,60,64,67]]; B=[41,43,40,45]
    m=[[(0,76),(3,79),(6,84),(8,83),(11,79),(14,76)],[(0,74),(3,79),(6,83),(10,79),(12,81)],[(0,79),(3,76),(6,74),(8,76),(11,79),(14,83)],[(0,84),(3,81),(6,79),(10,76),(12,79),(14,81)]]
    for b in range(16):
        c=C[b%4]; hi=b>=4; full=b>=8
        s.put('pad',b,0,pad([x+12 for x in c],s.st*16+.3,1700),.5,hum=0)
        for st in (0,4,8,12): s.put('kick',b,st,kick(47,110,.26,.06),.9,hum=0)
        for st in (4,12): s.put('perc',b,st,snap(),.55,.1); s.put('perc',b,st,clap(.07),.18,-.1)
        if hi:
            for st in range(16): s.put('hat',b,st,shaker(),[.5,.22,.38,.22][st%4],.3)
        for st in (2,6,10,14): s.put('hat',b,st,hat(.028),.16,-.25)
        if full:
            for st,f in ((3,330),(6,250),(11,330),(13,390),(14,250)): s.put('perc',b,st,conga(f),.25,.35)
        for st,l in ((0,3),(3,3),(6,2),(10,2),(12,3)): s.put('bass',b,st,sub(B[b%4],l*s.st),.6,hum=0)
        for st in (0,3,6,10,12) if full else (2,6,10,14):
            for i,n in enumerate(c): s.put('chop',b,st,pluck(n+12,.22,2400,3),.2,(i-1.5)*.35)
        for st,n in m[b%4]:
            if b in(0,1): continue
            s.put('lead',b,st,mallet(n),.42,.15)
            if full: s.put('lead',b,st,mallet(n-12),.2,-.2)
    s.duck('pad',.7); s.duck('chop',.35); s.duck('bass',.5); s.echo('lead',3,.45,.28); s.rev({'lead':.5,'chop':.35,'perc':.35,'pad':.3},2.0)
    s.mix('m1',dict(kick=.5,bass=.24,pad=1.1,chop=2.6,lead=.5,perc=1.3,hat=.65,rev=.5))
def lofi():  # кавовий лоу-фай
    s=T(88,16,.32); C=[[53,57,60,64,67],[52,55,59,62,66],[50,57,60,64,65],[55,59,62,65,69]]; C[1]=[52,55,59,62,67]; B=[41,40,38,43]
    m={2:[(2,76),(4,79),(7,81),(10,79)],3:[(0,77),(3,76),(6,74),(10,72)],6:[(2,81),(4,84),(7,83),(10,79),(14,76)],7:[(0,77),(4,74),(8,76)],8:[(0,79),(3,81),(6,84),(12,83)],9:[(0,79),(6,76),(10,79)],10:[(0,81),(3,79),(6,77),(10,76),(14,77)],11:[(0,79),(6,74),(10,71)],12:[(0,79),(3,81),(6,84),(12,86)],13:[(0,83),(6,79),(10,76)],14:[(0,77),(3,76),(6,74),(10,72)],15:[(0,74),(8,71)]}
    for b in range(16):
        c=C[b%4]
        for i,n in enumerate(c):
            s.put('keys',b,0,rhodes(n,s.st*6,.62),.3,(i-2)*.2,.02); s.put('keys',b,6.6,rhodes(n,s.st*3,.45),.22,(i-2)*.2,.015); s.put('keys',b,10,rhodes(n,s.st*5,.55),.26,(i-2)*.2,.02)
        for st in ((0,7,10) if b%2==0 else (0,3,10)): s.put('kick',b,st,kick(50,80,.22,.08),.9)
        for st in (4,12): s.put('sn',b,st,snare(185,.13,900,5500),.5,.05,.008)
        if b%4==3: s.put('sn',b,15,snare(185,.08,900,5500),.16)
        for st in range(0,16,2): s.put('hat',b,st,hat(.022,6500),.26 if st%4 else .17,.25,.008)
        for st in (3,11): s.put('hat',b,st,hat(.018,6500),.09,.25)
        r=B[b%4]
        for st,n,l in ((0,r,5),(7,r,2),(10,r+7,3),(14,r+12,2)): s.put('bass',b,st,sub(n,l*s.st*.95,.35),.62)
        for st,n in m.get(b,[]): s.put('lead',b,st,mallet(n),.3,-.15,.012); 
        if b>=8 and b%2: 
            for st in (2,): s.put('sn',b,st,rim(),.12,-.4)
    s.lp('keys',3200); s.lp('hat',9500); s.echo('lead',3,.4,.3,2500); s.duck('keys',.25,(0,10),.2)
    s.bus('air')[:]=filt(R.standard_normal((2,s.N)),[600,5000],'bandpass')*.012
    s.rev({'keys':.3,'lead':.6,'sn':.25},1.5); s.mix('m2',dict(keys=1,kick=.5,sn=1.2,hat=1.6,bass=.27,lead=.75,rev=.45,air=1.0))
def disco():  # ню-диско
    s=T(116); C=[[57,60,64,67],[62,65,69,72],[55,59,62,65],[60,64,67,71]]; B=[33,38,31,36]
    str_=[[(0,76,8),(8,79,8)],[(0,77,12),(12,76,4)],[(0,74,8),(8,77,8)],[(0,76,16)]]
    for b in range(16):
        c=C[b%4]; r=B[b%4]; full=b>=8
        for st in (0,4,8,12): s.put('kick',b,st,kick(50,120,.24,.12),.9,hum=0)
        for st in (4,12): s.put('sn',b,st,clap(.09),.4); s.put('sn',b,st,snare(200,.1),.28)
        for st in (2,6,10,14): s.put('hat',b,st,hat(.06),.26,.2)
        for st in range(16): s.put('hat',b,st,hat(.016),.1 if st%2 else .16,-.2)
        for st,n,l in ((0,r,2),(2,r+12,1),(4,r,1),(6,r+12,1),(7,r+10,1),(8,r,2),(10,r+12,1),(11,r+7,1),(12,r+10,1),(14,r+12,1),(15,r+7 if b%2 else r+12,1)): s.put('bass',b,st,fbass(n,l*s.st*.8),.5,hum=.002)
        for st,v in ((0,.5),(2,.22),(3,.6),(5,.25),(6,.6),(8,.2),(9,.5),(11,.6),(12,.22),(14,.55),(15,.3)):
            for i,n in enumerate(c[1:]): s.put('gtr',b,st+i*.05,guitar(n+12,.09 if v<.4 else .15,.75,.35),v*.9,.35,.002)
        if b>=4:
            for i,n in enumerate(c): s.put('keys',b,0,rhodes(n,s.st*5,.6),.16,(i-1.5)*.3); s.put('keys',b,6,rhodes(n,s.st*3,.5),.14,(i-1.5)*.3)
        if full:
            for st,n,l in str_[b%4]:
                for q in (n,n+12): s.put('str',b,st,filt(saws(hz(q),l*s.st+.12,6,.008),[300,5000],'bandpass')*env(int((l*s.st+.12)*SR),.07,.14),.22 if q==n else .13,.0,0)
    s.duck('str',.45); s.duck('keys',.3); s.duck('bass',.25,rel=.12); s.lp('gtr',300,'highpass'); s.rev({'gtr':.25,'str':.5,'sn':.3,'keys':.3},1.4)
    s.mix('m3',dict(kick=.5,bass=.33,sn=1.1,hat=.55,gtr=1.25,keys=1.2,str=1.5,rev=.6))
def garage():  # легкий юкей-гараж
    s=T(128,16,.3); C=[[60,63,67,70],[58,62,65,69],[56,60,63,67],[55,58,62,65]]; B=[36,34,32,31]
    v=[[(0,79,2),(3,75,1),(6,79,2),(10,82,3)],[(0,81,2),(3,77,2),(8,74,3)],[(0,75,2),(3,79,1),(6,75,2),(10,72,3)],[(0,74,2),(4,77,2),(8,70,2),(12,74,3)]]
    for b in range(16):
        c=C[b%4]; r=B[b%4]; full=b>=8
        for st in ((0,10) if b%2==0 else (0,7,10)): s.put('kick',b,st,kick(52,130,.2,.12),.9,hum=0)
        for st in (4,12): s.put('sn',b,st,snare(210,.09,1500,9000),.4); s.put('sn',b,st,clap(.06),.25)
        for st in (7,15): s.put('sn',b,st,rim(),.15,-.3)
        for st in range(16): s.put('hat',b,st,hat(.014),[.12,.09,.24,.1][st%4],.2)
        s.put('hat',b,14,hat(.05),.16,-.2)
        for st in ((0,3,6,11) if b%2==0 else (0,3,8,11,14)):
            for i,n in enumerate(c): s.put('org',b,st,organ(n,s.st*1.1),.17,(i-1.5)*.35)
        for st,n,l in ((0,r,3),(6,r,1),(8,r+12,1.5),(11,r+7,2),(14,r+10 if b%4!=1 else r+7,1.5)): s.put('bass',b,st,sub(n,l*s.st,.5),.62,hum=0)
        if b>=4: s.put('pad',b,0,pad([n+12 for n in c],s.st*16+.3,1500),.35)
        if full or b in(2,3,6,7):
            for st,n,l in v[b%4]: s.put('lead',b,st,pluck(n,l*s.st,3200,3),.36,.1)
    s.duck('pad',.6,(0,10)); s.lp('org',4500); s.echo('lead',3,.5,.35); s.rev({'org':.35,'lead':.55,'sn':.25,'pad':.3},1.8)
    s.mix('m4',dict(kick=.55,sn=1.2,hat=.9,org=.75,bass=.27,pad=1.3,lead=1.9,rev=.6))
def latin():  # легкий латино-поп
    s=T(96); C=[[57,60,64,69],[53,57,60,65],[60,64,67,72],[55,59,62,67]]; B=[33,29,36,31]
    g=[0,2,3,1,2,3,1,2]; m=[[(0,76,2),(3,76,1),(4,74,2),(6,72,2),(10,69,2),(12,72,3)],[(0,72,2),(3,74,1),(4,76,2),(6,77,4),(12,76,3)],[(0,79,2),(3,76,1),(4,79,2),(6,76,2),(10,74,2),(12,72,3)],[(0,74,3),(4,71,2),(6,74,4),(12,79,3)]]
    for b in range(16):
        c=C[b%4]; r=B[b%4]; full=b>=8
        for st in (0,4,8,12): s.put('kick',b,st,kick(50,100,.22,.08),.85 if st in(0,8) else .6,hum=0)
        for st in (3,6,11,14): s.put('sn',b,st,snare(230,.07,1500,7500),.32 if st in(3,11) else .4,.05); s.put('sn',b,st,rim(),.12)
        for st in range(0,16,1): s.put('hat',b,st,shaker(),[.42,.16,.3,.16][st%4],.3)
        for k,st in enumerate(range(0,16,2)): s.put('gtr',b,st,guitar(c[g[k]]+ (0 if k else -0),.55,.45),.62 if k%4==0 else .45,-.25 if k%2 else -.05)
        for st in (6,14):
            for i,n in enumerate(c[1:]): s.put('gtr',b,st+i*.08,guitar(n+12,.2,.5,.5),.28,.35)
        for st,l in ((0,3),(3,3),(6,2),(8,3),(11,3),(14,2)): s.put('bass',b,st,sub(r+(12 if r<31 else 0) if st not in(6,14) else r+12,l*s.st*.9,.3),.5,hum=0)
        if b>=4:
            for st,f in ((2,360),(5,280),(7,360),(10,280),(13,360),(15,420)): s.put('perc',b,st,conga(f),.2,.45)
        if full or b in(2,3,6,7):
            for st,n,l in m[b%4]:
                if full: s.put('lead',b,st,flute(n,l*s.st*.95),.3,.1,.008); s.put('lead',b,st,mallet(n+12),.08,.1)
                else: s.put('lead',b,st,mallet(n),.32,.1,.008)
        if full: s.put('pad',b,0,pad([n+12 for n in c],s.st*16+.3,1500),.4)
    s.duck('pad',.5); s.echo('lead',3,.4,.25); s.rev({'gtr':.35,'lead':.5,'sn':.25,'perc':.4,'pad':.3},1.7)
    s.mix('m5',dict(kick=.5,sn=1.2,hat=.6,gtr=1.25,bass=.24,perc=1.2,lead=.45,pad=1.1,rev=.55))
for f in (tropic,lofi,disco,garage,latin): f()
