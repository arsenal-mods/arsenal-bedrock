"""Mixage des sons : enregistrements CC0 -> variations courtes, normalisées, prêtes pour le jeu."""
import numpy as np, subprocess, os, sys, wave, json, shutil
from scipy.signal import butter, sosfiltfilt, resample
RAW='/opt/arsenal/fabrication/raw/'; SR=44100; rng=np.random.default_rng(11); _c={}
def load(n):
    if n not in _c:
        f=RAW+(n if '.' in n else n+'.wav')
        _c[n]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return _c[n]
def flt(x,lo=None,hi=None,o=2):
    if lo: x=sosfiltfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfiltfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    return x
nz=lambda x,p=1.: x/max(1e-9,np.abs(x).max())*p
def onset(x,t,w=.12):
    a=max(0,int((t-w)*SR)); s=np.abs(x[a:int((t+.06)*SR)]); return a+int(np.argmax(s>s.max()*.3))
def cut(n,t,dur,pre=.004):
    x=load(n); i=onset(x,t)-int(pre*SR); y=x[max(0,i):i+int(dur*SR)].copy(); y=np.pad(y,(0,int(dur*SR)-len(y)))
    k=int(.002*SR); y[:k]*=np.linspace(0,1,k); return y
def seg(n,a,b):
    y=load(n)[int(a*SR):int(b*SR)].copy(); k=int(.008*SR); y[:k]*=np.linspace(0,1,k); y[-k*3:]*=np.linspace(1,0,k*3); return y
def pitch(x,r): return resample(x,int(len(x)/r))
def fade(x,hold,tau):
    t=np.arange(len(x))/SR; return x*np.where(t<hold,1,np.exp(-(t-hold)/tau))*np.minimum(1,(t[-1]-t)/.04+1e-9)
def mix(*l):
    n=max(len(x) for x,_ in l); y=np.zeros(n)
    for x,g in l: y[:len(x)]+=x*g
    return y
def comp(x,amt=.6,rel=.045,floor=.02,att=.0008):
    """compression : ramène le corps du son vers le niveau de l'attaque"""
    x=nz(x); from scipy.ndimage import maximum_filter1d
    e=maximum_filter1d(np.abs(x),int(att*2*SR)|1); k=np.exp(-1/(rel*SR)); 
    from scipy.signal import lfilter
    # enveloppe à relâchement exponentiel (par blocs de 16 échantillons)
    n=16; m=len(e)//n+1; eb=np.pad(e,(0,m*n-len(e))).reshape(m,n).max(1); kb=k**n; o=np.empty(m); c=0.
    for i,v in enumerate(eb): c=max(v,c*kb); o[i]=c
    env=np.interp(np.arange(len(x)),np.arange(m)*n,o)
    return nz(x*np.maximum(env,floor)**(-amt))
def tone(x,low=.9,lowf=220,top=9000):
    return nz(mix((flt(x,None,top,1),1),(nz(flt(x,None,lowf)),low*.5)))
def master(x,drive=1.6,rms=.36,amt=.62):
    y=comp(flt(x,34),amt); lo,hi=.3,14.
    w=int(.12*SR)
    for _ in range(14):
        g=(lo+hi)/2; r=np.sqrt(np.mean(np.tanh(y[:w]*g)**2))
        lo,hi=(g,hi) if r<rms else (lo,g)
    return nz(np.tanh(y*g),.94)
OUT={}; SIL42=(.93,4.95,9.52); SIL44=(.93,3.84)
def body(y,tau,g,hi=4200):
    """corps diffus tiré de l'attaque réelle : comble le vide avant l'écho du mur du stand"""
    from scipy.signal import fftconvolve
    t=np.arange(int(tau*6*SR))/SR; ir=flt(rng.normal(0,1,len(t)),70,hi)*np.exp(-t/tau)
    b=fftconvolve(y[:int(.045*SR)],ir)[:len(y)]; b=np.pad(b,(0,len(y)-len(b))); return nz(y)+nz(b)*g
def shots(name,takes,dur,hold,tau,p=1.,sub=0.,drive=1.7,rms=.34,extra=None):
    """takes : [(micro proche, t), (micro tireur, t)] alignés sur l'attaque."""
    res=[]
    for near,behind in takes:
        a=nz(cut(near[0],near[1],dur*1.4)); b=nz(cut(behind[0],behind[1],dur*1.4))
        y=tone(mix((flt(a,120),.7),(b,1.)),sub)
        if extra is not None: y=mix((y,1),(extra,1))
        if p!=1: y=pitch(y,p)
        y=master(body(y[:int(dur*SR)],tau*.5,.6,6500),drive,rms); res.append(nz(fade(y,hold,tau),.94))
    OUT[name]=res
def tail(name,src,t,p=1.,dur=1.9,hi=5000):
    y=pitch(cut(src,t,dur*1.3),p); k=int(.12*SR); y=flt(y,60,hi)[int(.06*SR):int(dur*SR)]; y[:k]*=np.linspace(0,1,k)**1.5
    OUT[name]=[nz(fade(comp(y,.45,.1),.3,.5),.5)]
def far(name,src,ts,p=1.,hi=2600):
    OUT[name]=[nz(fade(comp(flt(pitch(cut(src,t,2.6),p),45,hi),.5,.12),.5,.6),.8) for t in ts]

shots('pistolet',[(('X_39',a),('X_38',b)) for a,b in ((1.4,.91),(6.44,6.29),(10.66,10.5))]+[(('X_41',4.9),('X_40',5.65))],.5,.07,.10,sub=.5)
shots('smg',[(('G_25',a),('G_26',b)) for a,b in ((.19,.28),(2.97,3.06),(6.83,6.92))]+[(('G_31',3.5),('G_32',3.49))],.36,.05,.07,p=1.06,sub=.35,rms=.3)
shots('assaut',[(('C_25',a),('C_39',b)) for a,b in ((.79,.53),(4.02,3.76),(7.52,7.26))]+[(('C_28',a),('C_42',b)) for a,b in ((4.26,3.89),(9.91,9.55))],.6,.08,.12,sub=.6)
shots('lourd',[(('D_31',a),('C_39',b)) for a,b in ((.5,10.97),(7.17,14.61))]+[(('D_32',a),('C_42',b)) for a,b in ((.7,6.78),(5.64,12.68))],.62,.09,.13,p=.84,sub=1.3,drive=2.2,rms=.38)
shots('pompe',[(('O_19',1.2),('O_18',1.48)),(('O_19',21.32),('O_18',21.6)),(('O_21',1.69),('O_20',1.14))],1.1,.16,.24,sub=.9,drive=2.,rms=.38)
shots('sniper',[(('W_27',.74),('W_26',.85)),(('W_27',8.83),('W_26',8.94)),(('W_29',.57),('W_28',.72))],2.3,.28,.5,p=.95,sub=.9,drive=2.1,rms=.4)
# minigun : boucle d'une demi-seconde (20 coups) + moteur, raccord invisible
def loop():
    L=int(.5*SR); y=np.zeros(L); src=[fade(master(body(nz(cut('D_31',t,.12)),.02,1.),rms=.45),.02,.03) for t in (.5,7.17,12.54)]+[fade(master(body(nz(cut('D_32',t,.12)),.02,1.),rms=.45),.02,.03) for t in (.7,5.64)]
    for k in range(20):
        s=src[rng.integers(len(src))]*rng.uniform(.85,1); s=pitch(s,rng.uniform(.93,1.02)); i=int((k*.025+rng.uniform(-.0008,.0008))*SR)
        np.add.at(y,(np.arange(len(s))+i)%L,s)
    t=np.arange(L)/SR; y=comp(y,.45,.02)+.07*np.sin(2*np.pi*340*t)+.04*np.sin(2*np.pi*680*t)
    y=np.tanh(nz(y)*1.9); k=int(.03*SR); y=np.concatenate([y,y[:k]]); y[:k]*=np.sqrt(np.linspace(0,1,k)); y[-k:]*=np.sqrt(np.linspace(1,0,k)); return nz(y,.9)
OUT['minigun']=[loop(),loop()]
def motor(up):
    d=.95 if up else 1.5; t=np.arange(int(d*SR))/SR; u=t/d; f=(60+280*np.minimum(1,u*1.15)**1.4) if up else 340*np.exp(-u*2.2)+20
    ph=2*np.pi*np.cumsum(f)/SR; n=flt(rng.normal(0,1,len(t)),900,5000)
    y=sum(np.sin(ph*k)/k**1.3 for k in (1,2,3,6))+.5*n*(f/340)*(1+.6*np.sin(ph*.5)); return nz(y*np.minimum(1,t*14)*np.minimum(1,(d-t)/(.08 if up else .5)),.5)
OUT['rotation']=[motor(True)]; OUT['rotation_fin']=[motor(False)]
tail('assaut_queue','C_39',.53); tail('smg_queue','G_26',3.06); tail('pistolet_queue','X_38',6.29); tail('lourd_queue','C_42',3.89,.85); tail('minigun_queue','D_27',4.78)
far('assaut_loin','C_17',(.34,4.4)); far('smg_loin','G_13',(3.,5.81)); far('pistolet_loin','X_31',(1.08,5.24)); far('lourd_loin','C_17',(.34,4.4),.82)
far('minigun_loin','D_25',(.74,4.21)); far('pompe_loin','O_15',(1.09,7.41)); far('sniper_loin','W_23',(.92,9.79),.95)

# manipulation : vrais bruits mécaniques
def h(name,*parts,p=1.,g=.8):
    OUT[name]=[nz(comp(tone(pitch(flt(seg(n,a,b),90),p),.7,400,7500),.42,.03,.03),g) for n,a,b in parts]
h('assaut_sorti',('C_11',.18,.75)); h('assaut_mis',('C_10',.15,.75)); h('assaut_culasse',('C_14',.25,1.0))
h('pistolet_sorti',('X_5',1.15,1.75)); h('pistolet_mis',('X_4',.75,1.35)); h('pistolet_culasse',('X_17',1.02,1.5))
h('smg_sorti',('G_9',.3,.95)); h('smg_mis',('G_8',.35,.95)); h('smg_culasse',('G_10',.15,.85))
h('lourd_sorti',('P_7',.02,.85),p=.82); h('lourd_mis',('P_6',.35,1.05),p=.8); h('lourd_culasse',('C_14',1.18,1.85),p=.84)
h('pompe_sorti',('P_7',.02,.85)); h('pompe_mis',('P_6',.35,1.05)); h('pompe_culasse',('O_6',.98,1.65))
h('sniper_sorti',('W_5',.9,1.5)); h('sniper_mis',('W_4',.85,1.55)); h('sniper_culasse',('W_16',.3,1.45))
h('tube_mis',('N_12',.5,1.15),p=.72); h('tube_verrou',('N_10',2.6,3.4),p=.8)
h('obus',('O_3',1.25,1.95),('O_3',6.85,7.5),('O_3',11.65,12.35),p=.85); h('clic',('C_7',.25,.6),('D_16',.3,.6)); h('remplir',('C_15',.42,.9),('C_15',1.06,1.5),('C_15',1.8,2.25))
# lanceurs
r=load('ctf_ranged_rocket_fire.ogg'); boom=cut('O_18',1.48,.7)
OUT['roquette']=[master(mix((nz(r),1.),(fade(pitch(nz(boom),.7),.1,.15),.9)),1.6)]
OUT['roquette_loin']=[nz(flt(OUT['roquette'][0],50,1800),.7)]
OUT['lance_grenades']=[master(mix((nz(pitch(load('launcher_1.ogg'),.85)),1.),(fade(flt(pitch(nz(boom),.62),None,700),.05,.09),.8)),1.5)]
OUT['lance_grenades_loin']=[nz(flt(OUT['lance_grenades'][0],50,1500),.6)]
OUT['vol_roquette']=[nz(fade(flt(r[int(.35*SR):],80,4000),.8,.4),.6)]
# explosions
def sub(d,f0,f1,tau):
    t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*9))/SR)*np.exp(-t/tau)
def debris(d,n,lo,hi):
    y=np.zeros(int(d*SR))
    for _ in range(n):
        t0=.12+rng.exponential(.45); k=int(rng.uniform(.006,.03)*SR); i=int(t0*SR)
        if i+k*4<len(y): y[i:i+k*4]+=rng.normal(0,1,k*4)*np.exp(-np.arange(k*4)/k)*rng.uniform(.2,1)*np.exp(-t0)
    return nz(flt(y,lo,hi))
e1=load('explosion_huge_1.ogg')[int(.12*SR):int(2.75*SR)]; e2=load('explosion_huge_2.ogg')[:int(2.8*SR)]
crack=fade(nz(cut('W_28',.72,.5)),.03,.06)
def boomf(e,p,s,dr): 
    e=pitch(nz(e),p); return master(fade(mix((e,1.),(sub(1.6,95*p,32*p,.45),s),(crack,.55),(debris(2.6,90,700,7000),.16)),.35,.6),dr,.42,.12)
OUT['explosion']=[boomf(e1,.95,.8,2.2),boomf(e2,.95,.8,2.2)]
OUT['explosion_grenade']=[boomf(e1,1.25,.5,2.0)[:int(1.9*SR)],boomf(e2,1.2,.5,2.0)[:int(1.9*SR)]]
for v in OUT['explosion_grenade']: v[-4000:]*=np.linspace(1,0,4000)
OUT['explosion_loin']=[nz(flt(x,28,520),.85) for x in OUT['explosion']]
OUT['gravats']=[nz(debris(2.2,140,500,6000)*np.linspace(1,.2,int(2.2*SR)),.5)]
# impacts, douilles, divers
def ping(fs,d,tau):
    t=np.arange(int(d*SR))/SR; return sum(np.sin(2*np.pi*f*t+rng.uniform(0,6))*np.exp(-t/(tau/(1+i*.5)))/(1+i) for i,f in enumerate(fs))
def grit(d,lo,hi,tau):
    t=np.arange(int(d*SR))/SR; return nz(flt(rng.normal(0,1,len(t)),lo,hi)*np.exp(-t/tau))
OUT['impact_pierre']=[nz(mix((grit(.35,900,9000,.012),1),(debris(.35,0,900,8000) if 0 else grit(.35,2500,8000,.05),.25),(ping([rng.uniform(1700,2600),4100],.2,.02),.25)),.8) for _ in range(4)]
OUT['impact_terre']=[nz(mix((grit(.3,90,900,.03),1),(grit(.3,1500,5000,.05),.2)),.8) for _ in range(3)]
OUT['impact_bois']=[nz(mix((grit(.25,300,3500,.015),1),(ping([f,f*2.3,f*3.9],.2,.03),.8)),.8) for f in (210,260,330)]
OUT['impact_metal']=[nz(mix((grit(.3,1500,9000,.008),.8),(ping([f,f*1.52,f*2.71,f*4.1],.5,.09),1)),.75) for f in (900,1240,1600)]
OUT['impact_chair']=[nz(flt(load(f'small_bash_flesh_{i}.ogg'),60),.85) for i in (1,2,3)]
def rico(f0,d=.55):
    t=np.arange(int(d*SR))/SR; f=f0*(1-.55*(t/d)**.7)*(1+.012*np.sin(2*np.pi*38*t)); ph=2*np.pi*np.cumsum(f)/SR
    y=(np.sin(ph)+.35*np.sin(2.01*ph))*np.exp(-t/.16)*np.minimum(1,t*300); return nz(mix((y,.7),(grit(.1,2000,9000,.006),1)),.7)
OUT['ricochet']=[rico(f) for f in (4200,3400,2700)]
def whiz():
    t=np.arange(int(.22*SR))/SR; return nz(flt(rng.normal(0,1,len(t)),1800,9000)*np.exp(-((t-.07)/.03)**2)+.8*np.pad(grit(.05,2500,14000,.002),(int(.06*SR),0))[:len(t)] if 0 else flt(rng.normal(0,1,len(t)),1800,9000)*np.exp(-((t-.07)/.03)**2),.7)
OUT['sifflement']=[whiz() for _ in range(3)]
def brass():
    y=np.zeros(int(.7*SR)); t0=.0; g=1.
    for _ in range(4):
        x=ping([rng.uniform(4300,5200),rng.uniform(7000,8200),rng.uniform(10500,12000)],.12,.028)*g; i=int(t0*SR); y[i:i+len(x)]+=x[:len(y)-i]; t0+=rng.uniform(.07,.15)*(.5+g/2); g*=.55
    return nz(y,.4)
OUT['douille']=[brass() for _ in range(4)]
OUT['rebond']=[nz(mix((ping([620,1510,2900],.2,.03),1),(grit(.1,300,3000,.01),.8)),.7) for _ in range(2)]
OUT['goupille']=[nz(mix((np.pad(seg('X_18',.5,.8),(0,9000)),1),(np.pad(ping([3900,5600,8100],.3,.07),(int(.12*SR),0)),.35)),.8)]
OUT['lancer']=[nz(flt(rng.normal(0,1,int(.28*SR)),300,2200)*np.sin(np.pi*np.linspace(0,1,int(.28*SR)))**3,.4)]
def beep(f,d,v): 
    t=np.arange(int(d*SR))/SR; return nz((np.sin(2*np.pi*f*t)+.25*np.sin(2*np.pi*2*f*t))*np.minimum(1,t*300)*np.minimum(1,(d-t)*150),v)
OUT['bip']=[beep(2350,.07,.4)]; OUT['armer']=[np.concatenate([beep(1800,.07,.5),np.zeros(2500),beep(2500,.12,.5)])]
OUT['detonateur']=[nz(mix((np.pad(seg('C_7',.25,.5),(0,6000)),1),(np.pad(beep(2700,.09,.5),(3500,0)),.6)),.8)]
OUT['verrou']=[np.concatenate([beep(2100,.05,.45),np.zeros(1200),beep(2100,.05,.45),np.zeros(1200),beep(2900,.13,.45)])]
OUT['touche']=[nz(mix((grit(.06,2500,9000,.004),.6),(ping([2900],.06,.012),1)),.45)]
OUT['touche_tete']=[nz(mix((grit(.08,3000,9000,.004),.5),(ping([3700,5550],.16,.035),1)),.5)]
OUT['elimine']=[nz(np.concatenate([ping([1900,2850],.07,.03),ping([2550,3825],.22,.07)]),.5)]


# =============== V4 : violence ===============
from scipy.signal import fftconvolve
def clip2(x,g): # écrêtage dur asymétrique : grain cru
    y=nz(x)*g; return np.clip(np.where(y>0,np.tanh(y*1.1),np.tanh(y*.85)*1.08),-1,.96)
def ir(src,t,d,tau,lo=50,hi=6000):
    x=cut(src,t+.13,d); k=np.arange(len(x))/SR; return nz(flt(comp(x,.6,.08),lo,hi)*np.exp(-k/tau))
STAND=ir('C_39',.53,1.4,.38); PLAINE=ir('W_28',.72,2.6,.8)
def brutal(takes,dur,p,sub_f,sub_g,crack,mid,hold,tau,g=3.2):
    out=[]; t=np.arange(int(dur*SR))/SR
    for near,beh in takes:
        a=pitch(nz(cut(near[0],near[1],dur*1.3)),p); b=pitch(nz(cut(beh[0],beh[1],dur*1.3)),p); n=len(t)
        a=np.pad(a,(0,max(0,n-len(a))))[:n]; b=np.pad(b,(0,max(0,n-len(b))))[:n]
        raw=body(comp(mix((flt(a,150),.6),(b,1.)),.72,.03),tau*.5,.75,9000)
        cr=nz(flt(a,2200))*np.exp(-t/.012); md=nz(flt(raw,350,2600))*np.exp(-t/(tau*.9))
        th=np.sin(2*np.pi*np.cumsum(sub_f*(1+2.6*np.exp(-t*55)))/SR)*np.exp(-t/(tau*.62))
        y=clip2(mix((nz(raw),1.),(cr,crack),(md,mid*1.5),(nz(flt(rng.normal(0,1,n),90,5200))*np.exp(-t/(tau*.55)),.55),(th,sub_g*.55)),g)
        y=clip2(mix((y,1.),(nz(fftconvolve(y[:int(.05*SR)],STAND)[:n]),.5)),1.7)
        out.append(nz(fade(flt(y,28),hold,tau),.97))
    return out
T=lambda n,ns,b,bs:[((n,x),(b,y)) for x,y in zip(ns,bs)]
OUT['pistolet']=brutal(T('X_39',(1.4,6.44,10.66),'X_38',(.91,6.29,10.5)),.42,.95,88,.75,.9,.6,.08,.085)
OUT['smg']=brutal(T('G_25',(.19,2.97,6.83),'G_26',(.28,3.06,6.92))+T('G_31',(3.5,),'G_32',(3.49,)),.3,1.02,96,.6,.95,.7,.05,.06)
OUT['assaut']=brutal(T('C_25',(.79,4.02,7.52),'C_39',(.53,3.76,7.26))+T('C_28',(4.26,9.91),'C_42',(3.89,9.55)),.55,.95,68,.95,1.1,.75,.09,.115,3.8)
OUT['lourd']=brutal(T('W_27',(.74,8.83),'C_39',(10.97,14.61))+T('W_29',(.57,11.53),'C_42',(6.78,12.68)),.6,.84,50,1.35,1.1,.85,.1,.13,4.6)
OUT['pompe']=brutal([(('O_19',1.2),('O_18',1.48)),(('O_19',21.32),('O_18',21.6)),(('O_21',1.69),('O_20',1.14))],1.1,.88,42,1.5,1.,.8,.2,.24,4.4)
OUT['sniper']=brutal([(('W_27',.74),('W_26',.85)),(('W_27',8.83),('W_26',8.94)),(('W_29',.57),('W_28',.72))],2.2,.84,38,1.5,1.4,.7,.3,.46,4.4)
for n,d in (('sniper',2.2),('pompe',1.1)):   # écho qui roule derrière le coup
    OUT[n]=[nz(np.tanh(mix((y,1.),(np.pad(nz(fftconvolve(y[:int(.12*SR)],PLAINE)),(int(.05*SR),0))[:int((d+.9)*SR)],.42))*1.3),.97) for y in OUT[n]]
    OUT[n]=[y*np.minimum(1,np.arange(len(y))[::-1]/(.5*SR)) for y in OUT[n]]
# couche de graves jouée en plus du coup : pression dans la poitrine
def basse(f0,f1,tau,d,dirt=2.4):
    t=np.arange(int(d*SR))/SR; y=np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*22))/SR)*np.exp(-t/tau)
    return nz(flt(np.tanh((y+.25*flt(rng.normal(0,1,len(t)),30,160)*np.exp(-t/(tau*.7)))*dirt),24,320),.95)
OUT['basse_leger']=[basse(150,62,.07,.3)]; OUT['basse_lourd']=[basse(130,44,.15,.6,3.2)]; OUT['basse_enorme']=[basse(120,31,.42,1.7,3.6)]
# --------- GAU-8 : 66 coups/s, 7 tubes, tout saturé ---------
def gau(d,start=True):
    N=int(d*SR); y=np.zeros(N+SR); rate=66.; pat=rng.uniform(.72,1.,7)
    src=[(('W_27',.74),('W_28',.72)),(('W_27',8.83),('W_28',11.68)),(('W_29',.57),('W_26',.85)),(('D_31',.5),('D_27',.5)),(('D_31',7.17),('D_29',.63))]
    pulses=[]
    for a,b in src:
        k=int(.045*SR); q=mix((nz(flt(cut(*a,.045),300)),1.),(nz(comp(cut(*b,.045),.6,.02)),1.1)); q=pitch(q,.8); q=q*np.exp(-np.arange(len(q))/SR/.0085); pulses.append(nz(q))
    t=0.; i=0
    while t<d:
        r=rate*(.72+.28*min(1,t/.35)) if start else rate          # montée en régime : 50 -> 66 coups/s
        q=pulses[rng.integers(len(pulses))]*pat[i%7]*rng.uniform(.88,1.); j=int((t+rng.normal(0,.00035))*SR); j=max(0,j); y[j:j+len(q)]+=q; t+=1/r; i+=1
    y=y[:N]; tt=np.arange(N)/SR; f=rate*(.72+.28*np.minimum(1,tt/.35)) if start else np.full(N,rate); ph=2*np.pi*np.cumsum(f)/SR
    saw=sum(np.sin(ph*k+.4*k)/k**.75 for k in range(1,22))                                         # le « BRRRT » : harmoniques de la cadence
    grind=flt(rng.normal(0,1,N),700,5200)*(.35+.65*np.clip(np.cos(ph*.999),0,1)**2)                    # déchirement de toile
    rum=flt(rng.normal(0,1,N),28,190)*(1+.5*np.sin(ph/7))                                         # souffle grave, modulé par la rotation
    z=mix((nz(y),1.25),(nz(saw),.62),(nz(grind),.5),(nz(rum),.55),(np.sin(ph/2),.3))
    z=clip2(z,4.2); z=mix((z,1.),(nz(flt(z,1400,4200)),.42),(nz(flt(z,None,130)),.5)); z=clip2(z,2.4)
    if start: z[:int(.02*SR)]*=np.linspace(.2,1,int(.02*SR))
    return nz(np.tanh(nz(flt(z,26))*2.6),.97)
g1=gau(8.3); OUT['minigun']=[g1]
last=gau(.22,False); OUT['minigun_queue']=[nz(np.tanh(mix((fade(last,.05,.05),1.),(np.pad(nz(comp(fftconvolve(last,PLAINE),.45,.25)),(200,0)),.9),(np.pad(nz(comp(flt(fftconvolve(last,PLAINE),30,300),.45,.3)),(int(.12*SR),0)),.8))*1.6),.95)]
OUT['minigun_loin']=[nz(np.tanh(nz(flt(pitch(g1[:int(3*SR)],.93),40,900))*1.8),.9)]
OUT['minigun_sourd']=[nz(flt(g1[:int(3*SR)],25,260),.6)]
def motor2(up):
    d=.8 if up else 1.8; t=np.arange(int(d*SR))/SR; u=t/d; f=40+430*u**1.6 if up else 470*np.exp(-u*2.6)+15; ph=2*np.pi*np.cumsum(f)/SR
    y=sum(np.sin(ph*k+rng.uniform(0,6))/k for k in (1,2,3,5,7,11))+.8*flt(rng.normal(0,1,len(t)),600,6500)*(f/470)*(1+.8*np.sign(np.sin(ph/3)))
    return nz(clip2(y,2.)*np.minimum(1,t*20)*np.minimum(1,(d-t)/(.04 if up else .7)),.7)
OUT['rotation']=[motor2(True)]; OUT['rotation_fin']=[motor2(False)]
# --------- silencieux : vrais tirs silencieux ---------
sil=[('X_42',a) for a in SIL42]+[('X_44',a) for a in SIL44]
def quietshot(p,res,d=.35,g=1.6):
    o=[]
    for i,(n,a) in enumerate(sil[:3]):
        y=pitch(comp(cut(n,a,d*1.3),.45,.03),p)[:int(d*SR)]; r=OUT[res][i%len(OUT[res])][:len(y)]; r=np.pad(r,(0,len(y)-len(r)))
        o.append(nz(fade(np.tanh(mix((nz(y),1.),(nz(flt(r,60,900)),.42),(nz(flt(r,3000))*np.exp(-np.arange(len(r))/SR/.01),.18))*g),.05,.07),.8))
    return o
for n,p in (('pistolet',1.),('smg',1.08),('assaut',.86),('lourd',.74),('pompe',.66),('sniper',.62)): OUT[n+'_sil']=quietshot(p,n,.35 if p>.8 else .55)
for n in ('pistolet','smg','assaut','lourd','pompe','sniper','roquette','lance_grenades'): OUT[n+'_sourd']=[nz(flt(OUT[n][0],25,240),.55)]
# --------- explosions ---------
def blast(e,p,d,sf,g,tail):
    e=pitch(nz(e),p)[:int(d*SR)]; e=np.pad(e,(0,int(d*SR)-len(e))); t=np.arange(len(e))/SR
    hit=nz(mix((nz(cut('W_28',.72,.2)),1.),(nz(cut('O_18',21.6,.2)),.8))); hit=np.pad(hit*np.exp(-np.arange(len(hit))/SR/.03),(0,len(e)-len(hit)))
    s1=np.sin(2*np.pi*np.cumsum(sf*(1+3.5*np.exp(-t*16)))/SR)*np.exp(-t/.5); air=flt(rng.normal(0,1,len(t)),40,1500)*np.exp(-t/.22)
    y=clip2(mix((comp(e,.35,.08),1.),(hit,1.5),(s1,.75),(nz(air),1.3)),g); r=nz(fftconvolve(y[:int(.3*SR)],PLAINE))[:len(y)]
    y=clip2(mix((y*np.exp(-t/tail),1.),(np.pad(r,(0,len(y)-len(r))),.5),(debris(d,170,500,8000)*np.minimum(1,t*3),.22)),1.5); return nz(y*np.minimum(1,(t[-1]-t)/.6),.97)
OUT['explosion']=[blast(e1,.8,3.6,30,4.6,.75),blast(e2,.78,3.6,29,4.6,.75)]; OUT['explosion_grenade']=[blast(e1,1.1,2.3,40,4.4,.42),blast(e2,1.05,2.3,40,4.4,.42)]
OUT['explosion_loin']=[nz(np.tanh(nz(flt(x,24,420))*1.8),.95) for x in OUT['explosion']]; OUT['explosion_sourd']=[nz(flt(x[:int(1.8*SR)],20,170),.8) for x in OUT['explosion']]
OUT['roquette']=[nz(clip2(mix((nz(r),1.),(np.pad(blast(e2,1.3,1.,48,3.6,.25),(0,max(0,len(r)-SR)))[:len(r)],.9),(nz(flt(r,1200,7000)),.5)),2.6)*np.minimum(1,np.arange(len(r))[::-1]/(.3*SR)),.97)]
OUT['lance_grenades']=[nz(clip2(mix((nz(pitch(load('launcher_1.ogg'),.72)),1.),(fade(nz(flt(pitch(nz(boom),.55),None,900)),.05,.1),1.1),(basse(170,52,.12,.5),.9)),2.8),.95)]
# --------- aveuglante + acouphènes ---------
def flashbang():
    d=1.5; t=np.arange(int(d*SR))/SR; h=nz(cut('W_28',.72,.25)); h=np.pad(h*np.exp(-np.arange(len(h))/SR/.02),(0,len(t)-len(h)))
    y=clip2(mix((h,2.),(flt(rng.normal(0,1,len(t)),900,14000)*np.exp(-t/.045),.5),(np.sin(2*np.pi*np.cumsum(55*(1+3*np.exp(-t*40)))/SR)*np.exp(-t/.12),1.1)),5.); q=nz(fftconvolve(y[:int(.1*SR)],PLAINE))[:len(y)]
    return nz(np.tanh(mix((y*np.exp(-t/.16),1.),(np.pad(q,(0,len(y)-len(q))),.35))*1.4)*np.minimum(1,(d-t)/.4),.97)
OUT['aveuglante']=[flashbang()]
def ring(d,lvl):
    t=np.arange(int(d*SR))/SR; e=np.minimum(1,t/.12)*np.where(t<d*.3,1,np.exp(-(t-d*.3)/(d*.24)))*np.minimum(1,(d-t)/.8)
    tone=np.sin(2*np.pi*4180*t)+.7*np.sin(2*np.pi*4193*t)+.45*np.sin(2*np.pi*6270*t+.5*np.sin(2*np.pi*3.1*t))+.2*np.sin(2*np.pi*8350*t)
    wool=nz(flt(rng.normal(0,1,len(t)),40,210))*.5*np.exp(-t/(d*.35)); hb=np.zeros(len(t)); k=.35
    while k<d*.75:
        for o,a in ((0,1.),(.17,.65)):
            i=int((k+o)*SR); m=int(.16*SR)
            if i+m<len(hb): q=np.arange(m)/SR; hb[i:i+m]+=a*np.sin(2*np.pi*48*q)*np.exp(-q/.045)*np.exp(-k/(d*.5))
        k+=.62+.03*k
    return nz(nz(tone)*e*.62+wool*.7+hb*.75,lvl)
OUT['acouphene_court']=[ring(3.2,.42)]; OUT['acouphene_moyen']=[ring(6.5,.55)]; OUT['acouphene_long']=[ring(11.,.62)]
# --------- établi ---------
def seq(d,*ev):
    y=np.zeros(int(d*SR))
    for at,x,g in ev: i=int(at*SR); m=min(len(x),len(y)-i); y[i:i+m]+=nz(x[:m])*g
    return y
rat=lambda n,dt,p:[(i*dt,pitch(seg('C_7',.28,.42),p*rng.uniform(.96,1.04)),.7) for i in range(n)]
OUT['etabli_ouvrir']=[nz(comp(tone(seq(.9,(0,pitch(seg('N_10',2.6,3.4),.8),1.),(.32,pitch(seg('P_6',.35,1.05),.7),.7)),.8,300,8000),.35),.8)]
OUT['etabli_visser']=[nz(comp(tone(seq(1.5,*rat(9,.075,1.25),*[(.78+a,b,c) for a,b,c in rat(7,.07,1.4)]),.5,400,9000),.35),.7)]
OUT['etabli_poser']=[nz(comp(tone(seq(.9,(0,seg('X_17',1.02,1.5),1.),(.12,pitch(seg('C_10',.15,.75),.8),1.),(.1,basse(140,60,.06,.25),.6)),.8,250,8500),.35),.9)]
def chime(fs,d):
    y=np.zeros(int(d*SR))
    for i,f in enumerate(fs):
        t=np.arange(int((d-i*.09)*SR))/SR; q=sum(np.sin(2*np.pi*f*m*t)*np.exp(-t*(3+2*m))/m for m in (1,2.01,3.02,5.4)); j=int(i*.09*SR); y[j:j+len(q)]+=q
    return y
OUT['etabli_ameliorer']=[nz(np.tanh(mix((nz(chime((392,523,659,784,1047),1.9)),1.),(OUT['etabli_poser'][0],.9),(basse(90,45,.3,.9),.6))*1.2),.85)]
OUT['etabli_erreur']=[nz(seq(.35,(0,beep(210,.1,.6),1.),(.15,beep(170,.16,.6),1.)),.5)]

def breath():
    a=int(1.25*SR); b=int(1.55*SR); t1=np.arange(a)/a; t2=np.arange(b)/b
    ins=flt(rng.normal(0,1,a),700,3400)*np.sin(np.pi*t1)**1.4; out=flt(rng.normal(0,1,b),180,1300)*np.sin(np.pi*t2**.7)**1.6
    valve=ping([420,910],.05,.012); y=np.concatenate([nz(ins)*.55,np.zeros(int(.18*SR)),nz(out)*.9]); y[a+int(.14*SR):a+int(.14*SR)+len(valve)]+=nz(valve)*.35
    t=np.arange(len(y)); return nz(flt(y+.35*np.roll(y,260)+.2*np.roll(y,610),120,3600),.6)
OUT['respiration']=[breath(),breath()]
def cough(f0):
    y=np.zeros(int(.95*SR))
    for at,g,d in ((0,1.,.2),(.3,.85,.17),(.56,.5,.15)):
        n=int(d*SR); t=np.arange(n)/SR; src=flt(rng.normal(0,1,n),200,5200)*np.exp(-t/.05)+.7*np.sign(np.sin(2*np.pi*f0*(1-.25*t/d)*t))*np.sin(np.pi*np.minimum(1,t/d))
        v=sum(flt(src,c*.82,c*1.2)*q for c,q in ((560,1.),(1180,.8),(2500,.45))); i=int(at*SR); y[i:i+n]+=nz(v)*g*np.minimum(1,t*400)*np.minimum(1,(d-t)*60)
    return nz(np.tanh(nz(y)*1.8),.75)
OUT['toux']=[cough(118),cough(104),cough(131)]
t=np.arange(int(3.9*SR))/SR; OUT['gaz']=[nz(flt(rng.normal(0,1,len(t)),1400,9000)*(1+.2*np.sin(2*np.pi*7*t))*np.minimum(1,t*30)*np.minimum(1,(3.9-t)/.5)+.4*flt(rng.normal(0,1,len(t)),200,700)*np.exp(-t/.2),.7)]
OUT['impact_gilet']=[nz(mix((grit(.22,120,1500,.022),1),(ping([f,f*2.4],.12,.02),.45)),.85) for f in (240,310)]
OUT['equiper']=[nz(mix((np.concatenate([nz(flt(rng.normal(0,1,int(.3*SR)),1200,7000)*(rng.random(int(.3*SR))>.6)*np.linspace(.4,1,int(.3*SR))),np.zeros(int(.2*SR))]),.7),(np.pad(seg('P_6',.35,.6),(int(.2*SR),0)),.9)),.6)]
OUT['zoom']=[nz(mix((ping([1500,3100],.05,.01),1),(np.pad(ping([1900,3600],.05,.01),(int(.03*SR),0)),.7)),.4)]

def siren():
    d=3.9; t=np.arange(int(d*SR))/SR; f=330+330*np.sin(np.pi*np.minimum(1,t/d))**.8; ph=2*np.pi*np.cumsum(f)/SR
    y=np.tanh(2.2*(np.sin(ph)+.55*np.sin(2*ph+.3)+.35*np.sin(3*ph)))+.4*np.tanh(2*np.sin(ph*1.335)); r_=nz(fftconvolve(flt(y,200,3800),PLAINE))[:len(y)]
    return nz((nz(y)*.8+.5*r_)*np.minimum(1,t*4)*np.minimum(1,(d-t)*3),.75)
OUT['sirene']=[siren()]
def rocketlaunch(d,p):
    t=np.arange(int(d*SR))/SR; n=rng.normal(0,1,len(t)); cr=np.abs(flt(rng.normal(0,1,len(t)),5,45)); cr/=cr.max()
    y=nz(flt(n,30,420))*1.2+nz(flt(n,500,5200)*(.35+cr))*.8+nz(flt(n,24,80))*.8; e=np.minimum(1,t*9)*np.where(t<d*.35,1,np.exp(-(t-d*.35)/(d*.26)))
    return nz(clip2(y,3.6)*e*np.minimum(1,(d-t)/.6),p)
OUT['missile_depart']=[rocketlaunch(5.5,.97)]; OUT['missile_loin']=[nz(flt(rocketlaunch(5.5,1),28,420),.8)]
t=np.arange(int(4.2*SR))/SR; w_=t/4.2; ph=2*np.pi*np.cumsum(1500-900*w_**1.5)/SR
OUT['missile_arrive']=[nz((nz(flt(rng.normal(0,1,len(t)),200,3000))*(.2+.8*w_**2)+.4*np.sin(ph)*w_)*np.minimum(1,t*2)*np.minimum(1,(4.2-t)/.15),.8)]
OUT['dca_tir']=[nz(OUT['roquette'][0]*1.,.97)]
def nukes():
    d=9.; t=np.arange(int(d*SR))/SR; b=np.zeros(len(t)); x=OUT['explosion'][0]; b[:len(x)]=pitch(x,.6)[:len(t)][:len(x)]; n=rng.normal(0,1,len(t))
    rum=nz(flt(n,18,120))*(1-np.exp(-t*3))*np.exp(-t/3.4); roar=nz(flt(n,120,1400))*np.exp(-((t-1.1)/.9)**2); s_=np.sin(2*np.pi*np.cumsum(22+70*np.exp(-t*2.4))/SR)*np.exp(-t/2.2)
    y=clip2(b*1.4+rum*1.5+roar*.9+s_*1.1,3.4); r_=nz(fftconvolve(y[:SR],PLAINE))[:len(y)]; y[:len(r_)]+=r_*.5; return nz(np.tanh(y*1.3)*np.minimum(1,(d-t)/2.5),.98)
OUT['nucleaire']=[nukes()]
t=np.arange(int(2.6*SR))/SR; OUT['iem']=[nz(clip2(np.sin(2*np.pi*np.cumsum(1900*np.exp(-t*2.2)+38)/SR)*np.exp(-t/.9)+.5*flt(rng.normal(0,1,len(t)),1500,9000)*(rng.random(len(t))>.985)*8*np.exp(-t/1.1)+.7*np.sign(np.sin(2*np.pi*50*t))*np.exp(-t/.5),2.4)*np.minimum(1,(2.6-t)/.6),.9)]
gk=np.zeros(int(1.*SR)); 
for _ in range(19): i_=int(rng.uniform(0,.95)*SR); k_=int(.004*SR); gk[i_:i_+k_]+=rng.normal(0,1,k_)*np.exp(-np.arange(k_)/40)
OUT['geiger']=[nz(flt(gk,1200),.6)]

def tone(f,d,a=.004,dec=9,h=(1,.3)):
    t=np.arange(int(d*SR))/SR; return sum(k*np.sin(2*np.pi*f*(i+1)*t) for i,k in enumerate(h))*np.minimum(1,t/a)*np.exp(-t*dec)
pg_=tone(1180,.7,dec=7); pg_[int(.16*SR):]+=.35*pg_[:-int(.16*SR)]; OUT['radar_bip']=[nz(pg_,.45)]
al=np.zeros(int(1.9*SR))
for k in range(6): q_=np.tanh(2.5*tone(1480 if k%2==0 else 1050,.24,dec=2.2,h=(1,.5,.3))); j=int(k*.27*SR); al[j:j+len(q_)]+=q_
OUT['radar_alerte']=[nz(al,.8)]
def jetpass(d,pk,base,p=.97):
    t=np.arange(int(d*SR))/SR; n=rng.normal(0,1,len(t)); x=(t-pk)/d; e=np.where(t<pk,np.exp(-((t-pk)/(pk*.5))**2),np.exp(-(t-pk)/(d*.22))); dop=1.35-.5/(1+np.exp(-(t-pk)*5))
    ph=2*np.pi*np.cumsum(base*dop)/SR; wh=(np.sin(ph*6)+.6*np.sin(ph*9.02))*np.exp(-((t-pk*.9)/(pk*.4))**2)*.35
    y=nz(flt(n,60,900))*1.1+nz(flt(n,900,6000))*np.clip(1-(t-pk)*.9,.12,1)*.7+wh+nz(flt(n,24,90))*.7; cr=.6+.4*np.abs(nz(flt(n,8,40))); return nz(clip2(y*e*cr,3.)*np.minimum(1,(d-t)/.8)*np.minimum(1,t*4),p)
OUT['jet']=[jetpass(6.,2.0,210)]; OUT['jet_loin']=[nz(flt(jetpass(6.,2.4,180),30,480),.8)]
OUT['avion_chute']=[nz(pitch(jetpass(4.2,3.2,330),.9),.9)]
t=np.arange(int(1.*SR))/SR; hp=2*np.pi*92*t; OUT['helice']=[nz(np.tanh(2.4*(np.sin(hp)+.7*np.sin(2*hp+.4)+.5*np.sin(3*hp)+.35*np.sin(5*hp)))*(.8+.2*np.sin(2*np.pi*23*t))+.15*flt(rng.normal(0,1,len(t)),800,4000),.8)]
gp=g1[:int(2.0*SR)].copy(); gp[-int(.15*SR):]*=np.linspace(1,0,int(.15*SR)); ec=nz(fftconvolve(gp,PLAINE)); mxl=max(len(gp),len(ec)); q_=np.zeros(mxl); q_[:len(gp)]+=gp; q_[:len(ec)]+=ec*.55; q_=q_[:int(4.2*SR)]; q_[-int(.8*SR):]*=np.linspace(1,0,int(.8*SR))
OUT['gau_passe']=[nz(np.tanh(q_*1.7),.98)]; OUT['gau_passe_loin']=[nz(np.tanh(nz(flt(q_,35,850))*1.6),.9)]
t=np.arange(int(2.6*SR))/SR; w_=2*np.pi*np.cumsum(2100-1300*(t/2.6)**1.3)/SR; OUT['bombe_chute']=[nz((np.sin(w_)+.3*np.sin(2*w_)+.35*nz(flt(rng.normal(0,1,len(t)),900,4000)))*np.minimum(1,t*1.5)*np.minimum(1,(2.6-t)*8),.6)]

def tupass(d,pk,p):
    t=np.arange(int(d*SR))/SR; e=np.where(t<pk,np.exp(-((t-pk)/(pk*.55))**2),np.exp(-(t-pk)/(d*.3))); dop=1.16-.26/(1+np.exp(-(t-pk)*3)); y=np.zeros(len(t))
    for f in(49,49.7,50.6,51.2):   # quatre turbopropulseurs légèrement désaccordés
        ph=2*np.pi*np.cumsum(f*dop)/SR; y+=np.sin(ph)+.8*np.sin(2*ph+.5)+.6*np.sin(4*ph+1)+.45*np.sin(8*ph)+.3*np.sin(16*ph)
    n=rng.normal(0,1,len(t)); return nz(clip2((nz(y)*1.2+nz(flt(n,70,1500))*.5+nz(flt(n,2000,7000))*np.exp(-((t-pk)/1.3)**2)*.3)*e,2.8)*np.minimum(1,t*3)*np.minimum(1,(d-t)/1.2),p)
OUT['tu95']=[tupass(8.5,3.2,.97)]; OUT['tu95_loin']=[nz(flt(tupass(8.5,3.6,1),30,420),.8)]
t=np.arange(int(3.4*SR))/SR; w_=2*np.pi*np.cumsum(1450-1050*(t/3.4)**1.2)/SR; OUT['bombe_lourde']=[nz((np.sin(w_)+.5*np.sin(1.5*w_)+.3*np.sin(3*w_)+.5*nz(flt(rng.normal(0,1,len(t)),300,2600))*(t/3.4))*np.minimum(1,t*1.2)*(.35+.65*t/3.4)*np.minimum(1,(3.4-t)*10),.85)]

def servo_(d,f0,f1,p):
    t=np.arange(int(d*SR))/SR; f=np.interp(t,(0,d*.18,d*.8,d),(f0*.5,f1,f1*1.04,f0*.45)); ph=2*np.pi*np.cumsum(f)/SR; n=rng.normal(0,1,len(t))
    y=np.tanh(1.6*(np.sin(ph)+.5*np.sin(2.01*ph)+.35*np.sin(5*ph+.4)))+.35*nz(flt(n,900,5000))*(.6+.4*np.sin(ph/3))+.4*nz(flt(n,60,300)); return nz(y*np.minimum(1,t*14)*np.minimum(1,(d-t)*9),p)
OUT['servo']=[servo_(.62,190,320,.55)]
dp=np.zeros(int(3.3*SR)); a_=servo_(1.6,90,150,.7); dp[:len(a_)]+=a_; b_=servo_(1.35,140,230,.6); j_=int(1.6*SR); dp[j_:j_+len(b_)]+=b_
for q_,x_ in((0.,OUT['tube_verrou'][0]),(1.55,OUT['tube_mis'][0]),(3.0,OUT['tube_verrou'][0])): j_=int(q_*SR); x_=x_[:len(dp)-j_]; dp[j_:j_+len(x_)]+=x_*.9
OUT['deploiement']=[nz(np.tanh(dp*1.5),.9)]
t=np.arange(int(1.1*SR))/SR; OUT['leurre']=[nz(clip2(nz(flt(rng.normal(0,1,len(t)),300,7000))*(np.exp(-t*30)*1.5+.5*np.exp(-t*3.2)),2.2),.8)]

def T_(d): return np.arange(int(d*SR))/SR
def N_(t): return rng.normal(0,1,len(t))
def crack_(t,rate,lo=600,hi=9000):  # crépitement de tuyère : impulsions irrégulières
    y=(rng.random(len(t))<rate/SR)*rng.uniform(.3,1,len(t))*rng.choice([-1,1],len(t)); return nz(flt(fftconvolve(y,np.exp(-np.arange(400)/60))[:len(t)],lo,hi))
def depart_():
    t=T_(7.5); n=N_(t); on=.55; g_=np.where(t<on,0,1-np.exp(-(t-on)*7)); far=np.where(t<2.2,1,np.exp(-(t-2.2)/1.9))
    hiss=nz(flt(n,2500,11000))*np.clip(t/on,0,1)**2*np.where(t<on,1,np.exp(-(t-on)*5))*.6
    pop=np.zeros(len(t)); x=OUT['explosion'][0]; j=int(on*SR); m_=min(len(x),len(t)-j); pop[j:j+m_]=x[:m_]
    lp=np.clip(1-(t-2.2)/5,.15,1); roar=nz(flt(n,28,380))*1.5+nz(flt(n,380,3200))*lp*(.55+.45*np.abs(nz(flt(n,3,22))))+crack_(t,260)*lp*1.1
    y=hiss+pop*.9+roar*g_*far+nz(flt(n,18,60))*g_*far*.9; r_=nz(fftconvolve(y[:3*SR],PLAINE)); q=np.zeros(len(t)); m_=min(len(r_),len(t)); q[:m_]=r_[:m_]
    return nz(clip2(y+q*.35,3.)*np.minimum(1,(7.5-t)/1.6),.98)
OUT['missile_depart']=[depart_()]; OUT['missile_loin']=[nz(flt(OUT['missile_depart'][0],26,460),.85)]
def tir_(s_):
    t=T_(3.2); n=N_(t); pop=np.sin(2*np.pi*np.cumsum(70+260*np.exp(-t*34))/SR)*np.exp(-t*13)*1.5+nz(flt(n,300,7000))*np.exp(-t*38)*1.3
    on=.09; e=np.where(t<on,0,(1-np.exp(-(t-on)*60))*np.exp(-(t-on)/.75)); c_=np.exp(-np.clip(t-on,0,9)*1.1)
    wh=nz(flt(n,180,900))*.9+nz(flt(n,900,8000))*c_*1.1+crack_(t,420,900,11000)*c_*.9; y=pop+wh*e*1.3; r_=nz(fftconvolve(y[:SR],PLAINE)); q=np.zeros(len(t)); m_=min(len(r_),len(t)); q[:m_]=r_[:m_]
    return nz(clip2(y+q*.4,2.7)*np.minimum(1,(3.2-t)/.6),.97)
OUT['dca_tir']=[tir_(0),tir_(1),tir_(2)]
t=T_(1.25); ph=2*np.pi*np.cumsum(118+0*t)/SR; mo=np.tanh(1.4*(np.sin(ph)+.6*np.sin(2*ph+.3)+.3*np.sin(7*ph)))*.8+.35*nz(flt(N_(t),700,3600))*(.7+.3*np.sin(ph*.5))+.3*nz(flt(N_(t),50,200))
OUT['servo']=[nz(mo*np.minimum(1,t*9)*np.minimum(1,(1.25-t)*5),.5)]
t=T_(.4); OUT['pointe']=[nz(np.sin(2*np.pi*1650*t)*(np.sin(2*np.pi*13*t)>-.2)*np.exp(-t*3)*.6+nz(flt(N_(t),200,3000))*np.exp(-t*45),.6)]
t=T_(.85); OUT['klaxon']=[nz(np.tanh(3*(np.sin(2*np.pi*392*t)+.8*np.sin(2*np.pi*466*t)+.5*np.sin(2*np.pi*784*t)))*np.minimum(1,t*40)*np.minimum(1,(.85-t)*14),.7)]
t=T_(2.4); OUT['vapeur']=[nz(nz(flt(N_(t),1800,9000))*np.minimum(1,t*3)*np.exp(-t*1.5),.45)]
t=T_(3.6); OUT['radar_tour']=[nz((np.sin(2*np.pi*62*t)+.5*np.sin(2*np.pi*124*t)+.25*np.sin(2*np.pi*310*t)*(1+np.sin(2*np.pi*.55*t))+.35*nz(flt(N_(t),200,900))*(.5+.5*np.sin(2*np.pi*.55*t)))*np.minimum(1,t*2)*np.minimum(1,(3.6-t)*2),.4)]
rc=np.zeros(int(2.*SR)); s_=servo_(1.5,110,170,.4); rc[:len(s_)]+=s_
for q_,x_,k_ in((.05,OUT['tube_verrou'][0],1.),(.8,OUT['tube_mis'][0],1.),(1.5,OUT['tube_verrou'][0],1.2)): j_=int(q_*SR); x_=x_[:len(rc)-j_]; rc[j_:j_+len(x_)]+=x_*k_
OUT['recharge_dca']=[nz(np.tanh(rc*1.4),.85)]
# =============== V14 : métal lourd, déploiement, rechargement, crash ===============
def pad_(x,n): return np.pad(x,(0,max(0,n-len(x))))[:n]
def modes(f0,d,tau,k=1.):   # poutre d'acier : partiels inharmoniques légèrement battants
    t=T_(d); return nz(sum(np.sin(2*np.pi*f0*r*(1+rng.uniform(-.006,.006))*t+rng.uniform(0,6))*np.exp(-t/(tau/(1+i*.45)))*a for i,(r,a) in enumerate(((1,1),(1.506,.8),(2.44,.75),(2.51,.5),(3.83,.45),(5.4,.3),(7.2,.2)))))*k
def clonk(src,a,b,p,f0,low=1.,ring_=.5,d=1.5,g=2.6):   # verrou d'acier massif : vrai bruit ralenti + résonance + coup dans le sol + écho dehors
    x=nz(comp(pitch(seg(src,a,b),p),.45,.04)); i=int(np.argmax(np.abs(x)>.35)); x=x[max(0,i-int(.03*SR)):]; n=int(d*SR); at=int(.03*SR); t=T_(d); x=pad_(x,n)
    hit=np.zeros(n); q=nz(flt(cut('O_18',21.6,.12),None,2600))*np.exp(-np.arange(int(.12*SR))/SR/.022); hit[at:at+len(q)]+=q
    m_=np.zeros(n); y=modes(f0,d,.32); m_[at:]+=y[:n-at]; b_=np.zeros(n); y=basse(125,41,.13,min(d,.9)); b_[at:at+len(y)]+=y[:n-at]
    y=mix((x,1.1),(hit,.9),(m_,ring_),(b_,low),(nz(flt(x,2400)),.35)); r_=pad_(nz(fftconvolve(y[:int(.25*SR)],PLAINE)),n)
    return nz(clip2(mix((nz(y),1.),(r_,.3)),g)*np.minimum(1,(d-t)/.35),.97)
CL=[clonk('N_10',2.6,3.4,.46,118),clonk('N_12',.5,1.15,.42,96),clonk('P_6',.35,1.05,.45,141),clonk('X_17',1.02,1.5,.36,83,1.3)]
petit=[clonk('N_10',2.6,3.4,.75,330,.5,.35,.7,2.),clonk('P_6',.35,1.05,.72,390,.5,.3,.7,2.),clonk('C_14',.25,1.,.7,460,.4,.3,.7,2.)]
def moteur(d,f0,f1,p=1.,rough=.5):   # gros vérin : pompe hydraulique, engrenages, tôles qui vibrent
    t=T_(d); u=t/d; f=np.interp(u,(0,.14,.82,1),(f0*.45,f1*.94,f1,f0*.4)); ph=2*np.pi*np.cumsum(f*(1+.012*np.sin(2*np.pi*6.3*t)))/SR; n=N_(t)
    pump=np.tanh(2.2*(np.sin(ph)+.6*np.sin(2*ph+.4)+.45*np.sin(3*ph+1)+.3*np.sin(5.02*ph)+.22*np.sin(9*ph)))
    gear=nz(flt(n,900,4200))*np.clip(np.sin(ph*.5),0,1)**3; whine=np.sin(ph*11.3)*.5+np.sin(ph*17.1)*.3; rat_=nz(flt(n,140,700))*(.5+.5*np.abs(nz(flt(n,4,18))))
    y=nz(pump)*.9+gear*.7*rough+whine*.16+rat_*.55+nz(flt(n,28,85))*.4; return nz(clip2(y,1.25)*np.minimum(1,t*8)*np.clip((d-t)/.22,0,1),p)*.42
def pschitt(d,p=1.):   # purge d'air comprimé
    t=T_(d); n=N_(t); return nz((nz(flt(n,1500,11000))*np.exp(-t*3.4)+nz(flt(n,300,1600))*np.exp(-t*9)*.8)*np.minimum(1,t*200)*np.minimum(1,(d-t)*6),p)
def grince(d,f0,f1,p=1.):   # tôle qui plie : frottement par à-coups
    t=T_(d); w_=np.cumsum(np.abs(rng.normal(0,1,len(t)//600+2))); j_=np.interp(np.arange(len(t)),np.arange(len(w_))*600,rng.uniform(.72,1.35,len(w_))); f=np.interp(t/d,(0,.4,1),(f0,f1,f0*.6))*j_; ph=2*np.pi*np.cumsum(f)/SR
    y=np.tanh(3*(np.sin(ph)+.7*np.sin(2.02*ph)+.6*np.sin(3.07*ph)+.4*np.sin(5.2*ph)))*(.35+.65*np.abs(nz(flt(N_(t),6,30))))+.5*nz(flt(N_(t),500,5000))*np.abs(nz(flt(N_(t),8,40))); return nz(flt(y,90,6500)*np.minimum(1,t*10)*np.minimum(1,(d-t)*4),p)
def piste(d,*ev,g=1.5,p=.97,rev=.22):
    y=np.zeros(int(d*SR))
    for at,x,k in ev: i=int(at*SR); m_=min(len(x),len(y)-i); y[i:i+m_]+=x[:m_]*k
    r_=pad_(nz(fftconvolve(y,PLAINE[:int(1.2*SR)])),len(y))*np.abs(y).max(); t=T_(d)[:len(y)]; return nz(np.tanh(nz(y+r_*rev)*g)*np.minimum(1,(d-t)/.4),p)
crans=lambda a,n,dt,k: [(a+i*dt,petit[i%3],k*rng.uniform(.8,1)) for i in range(n)]
bp_=lambda f,d=.09: beep(f,d,.5)
# déploiement : calé sur l'animation (choc au sol, montée 0-1,7 s, ouverture 1,5-3 s, verrouillage 3,1 s)
OUT['deploiement_lm']=[piste(4.4,(0,CL[3],1.),(.12,moteur(1.6,46,74),.6),(.5,grince(.8,150,230),.2),(1.6,CL[1],.95),(1.7,moteur(1.4,62,98),.62),(2.1,grince(.7,210,160),.16),(3.05,CL[0],1.15),(3.2,pschitt(1.),.45),(3.55,bp_(1500),.2),(3.7,bp_(2250,.14),.22))]
OUT['deploiement_dca']=[piste(4.4,(0,CL[2],1.),(.12,moteur(1.55,68,120),.55),(1.55,CL[0],.9),*crans(1.75,8,.14,.34),(1.7,moteur(1.3,95,165),.45),(3.05,CL[1],1.15),(3.2,pschitt(.8),.4),(3.5,bp_(1800),.2),(3.62,bp_(1800),.2),(3.76,bp_(2700,.15),.24))]
t=T_(2.6); ph=2*np.pi*np.cumsum(60+380*np.minimum(1,t/2.1)**2)/SR; charge_=nz((np.sin(ph)+.4*np.sin(2*ph)+.3*np.sin(3.01*ph))*np.minimum(1,t*3)*np.minimum(1,(2.6-t)*2))
OUT['deploiement_radar']=[piste(4.8,(0,CL[2],.95),(.12,moteur(1.55,80,132),.5),(1.55,CL[1],.9),(1.65,moteur(1.35,120,190),.42),(1.7,charge_,.3),(3.05,CL[0],1.1),(3.15,pschitt(.7),.3),(3.6,OUT['radar_bip'][0],.5),(4.1,OUT['radar_bip'][0],.3))]
# chargement : missile hissé sur le mât (1,6 s), choc, verrous, purge
OUT['chargement_missile']=[piste(3.6,(0,CL[2],.8),(.1,moteur(1.55,52,88),.62),*crans(.3,6,.2,.26),(.9,grince(.6,170,240),.15),(1.56,CL[3],1.25),(1.86,petit[0],.8),(1.98,petit[1],.8),(2.12,pschitt(1.),.5),(2.5,bp_(1500),.2),(2.64,bp_(2250,.15),.24))]
OUT['recharge_dca']=[piste(3.2,(0,CL[0],.75),(.08,moteur(.6,95,150),.5),*[(.62+i*.105,clonk('N_12',.5,1.15,.6+.02*i,190+14*i,.7,.4,.6),.62) for i in range(8)],(1.45,moteur(.45,110,150),.4),(1.86,CL[1],1.15),(2.02,pschitt(.7),.4),(2.4,bp_(1900),.2),(2.53,bp_(2700,.14),.24))]
OUT['servo']=[piste(1.25,(0,moteur(1.2,88,128),2.),(0,petit[1],.35),g=1.3,p=.6,rev=.1)]
OUT['pointe']=[piste(.8,(0,petit[0],1.),(.08,bp_(1650,.05),.3),(.16,bp_(1650,.05),.3),g=1.5,p=.8)]
OUT['mat_ouvert']=[piste(2.4,(0,CL[0],1.),(.05,pschitt(1.6),.8),(.1,moteur(1.3,60,85),.55),(1.35,CL[1],.7))]
OUT['etabli_poser']=[nz(mix((OUT['etabli_poser'][0],.8),(CL[2],.6)),.92)]
# armes : mêmes vraies prises, plus de poids (corps grave), de claquant (métal vif) et un court écho
COURT=STAND[:int(.35*SR)]
def poids(y,k):
    y=nz(y); n=len(y)+int(.18*SR); y=pad_(y,n); lo=pad_(nz(flt(pitch(y,.52),70,480)),n); hi=nz(flt(y,2600)); e=np.abs(y); r_=pad_(nz(fftconvolve(y,COURT)),n)
    z=clip2(mix((comp(y,.35,.03),1.),(lo,.55*k),(hi*np.minimum(1,nz(flt(e,None,60)).clip(0)*1.6),.5),(r_,.22)),1.7); return nz(z*np.minimum(1,np.arange(n)[::-1]/(.12*SR)),.95)
for n_ in list(OUT):
    if n_.endswith(('_sorti','_mis','_culasse')) or n_ in('tube_verrou','obus'): OUT[n_]=[poids(y,1.5 if n_.startswith(('lourd','sniper','pompe','tube')) else .9) for y in OUT[n_]]
OUT['degainer']=[poids(seg('X_18',.5,.8),.8),poids(pitch(seg('P_6',.35,.8),1.15),.8)]
OUT['degainer_lourd']=[piste(1.,(0,petit[1],.8),(.16,poids(pitch(seg('P_7',.02,.85),.8),1.6),1.),g=1.5,p=.92,rev=.08)]
# --------- avion qui tombe : sirène de piqué, moteur qui s'emballe, tôle qui hurle ---------
def chute_():
    d=6.; t=T_(d); u=t/d; n=N_(t); f=230+620*u**1.5; ph=2*np.pi*np.cumsum(f*(1+.02*np.sin(2*np.pi*7*t)))/SR
    cri=np.tanh(2.6*(np.sin(ph)+.6*np.sin(1.5*ph+.3)+.5*np.sin(2*ph)+.3*np.sin(3.02*ph)))*(.45+.55*u); mo_=np.cumsum(96-34*u+9*nz(flt(n,2,7)))/SR*2*np.pi
    rate=np.tanh(2.5*(np.sin(mo_)+.8*np.sin(2*mo_+.5)+.6*np.sin(4*mo_)))*(np.abs(nz(flt(n,3,11)))**.5)
    y=nz(cri)*1.15+nz(rate)*.75*(1-.4*u)+nz(flt(n,120,1400))*(.15+.3*u)+nz(flt(n,1800,9000))*(.04+.16*u)+pad_(grince(2.6,160,320),len(t))*.35+nz(flt(n,24,80))*.35
    return nz(clip2(y,1.7)*np.minimum(1,t*3)*(.45+.55*np.minimum(1,u*1.5))*np.minimum(1,(d-t)*5),.97)
OUT['avion_chute']=[chute_()]
OUT['dechirure']=[piste(2.8,(0,OUT['explosion_grenade'][0],1.),(.05,grince(1.5,260,520),.8),(.02,CL[3],.9),(.35,grince(1.3,140,90),.5),(.3,CL[1],.5),(.62,CL[2],.4),g=2.2)]
def racle(d):
    t=T_(d); n=N_(t); sec=np.abs(nz(flt(n,9,38))); y=nz(flt(n,30,260))*(.4+sec)+nz(flt(n,260,3400))*(.06+sec**1.4)*1.3+grince(d,120,260)*.75+grince(d,330,480)*.35+debris(d,220,600,8000)[:len(t)]*.5
    return nz(clip2(y,1.7)*np.minimum(1,t*25)*np.minimum(1,(d-t)*3),.97)
OUT['raclage']=[racle(1.7),racle(1.7)]
def crash_(e,p):
    b_=blast(e,p,6.8,25,5.2,1.25); t=T_(6.8); n=len(b_); x=OUT['explosion'][1]
    rum=nz(flt(N_(t),20,110))*np.exp(-t/1.9)*np.minimum(1,t*8)
    y=mix((b_,1.),(np.pad(CL[3],(int(.02*SR),0)),.8),(np.pad(grince(1.6,190,90),(int(.12*SR),0)),.5),(rum[:n],.75),(basse(105,24,.75,2.6,4.2),.9),*[(np.pad(CL[k%4],(int(a*SR),0)),g) for k,(a,g) in enumerate(((.75,.42),(1.15,.34),(1.5,.3),(2.05,.24),(2.7,.18),(3.4,.12)))],(np.pad(debris(4.6,420,500,7500),(int(.5*SR),0)),.3),(np.pad(nz(flt(x,30,1500)),(int(.62*SR),0)),.55))[:n]
    return nz(clip2(nz(y),2.3)*np.minimum(1,(6.8-t[:n])/1.6),.98)
OUT['crash']=[crash_(e1,.62),crash_(e2,.66)]
OUT['crash_loin']=[nz(np.tanh(nz(flt(y,22,380)+.5*pad_(nz(fftconvolve(flt(y[:2*SR],30,380),PLAINE)),len(y)))*2.),.96) for y in OUT['crash']]
OUT['souffle']=[nz(clip2(nz(flt(N_(T_(1.6)),35,900))*np.exp(-((T_(1.6)-.16)/.2)**2)+.6*nz(flt(N_(T_(1.6)),25,120))*np.exp(-T_(1.6)*3),2.),.9)]
# =============== V15 : nouvelles armes, engins et batteries ===============
OUT['dmr']=brutal(T('C_25',(.79,4.02,7.52),'C_42',(3.89,9.55,3.89))+T('W_29',(.57,),'C_39',(10.97,)),.7,.88,58,1.15,1.2,.8,.11,.15,4.2)
OUT['antimat']=brutal([(('W_27',.74),('W_28',.72)),(('W_27',8.83),('W_26',8.94)),(('W_29',.57),('W_28',11.68))],2.6,.68,30,1.9,1.5,.75,.34,.55,5.2)
OUT['antimat']=[nz(np.tanh(mix((y,1.),(np.pad(basse(110,26,.4,1.4,4.),(0,max(0,len(y)-int(1.4*SR)))),.75),(np.pad(nz(fftconvolve(y[:int(.12*SR)],PLAINE)),(int(.05*SR),0))[:len(y)],.5))*1.4)*np.minimum(1,np.arange(max(len(y),int(1.4*SR)))[::-1][:len(y)]/(.6*SR)),.98) for y in OUT['antimat']]
tail('dmr_queue','C_42',3.89,.92)
for n_ in('dmr','antimat'): OUT[n_+'_loin']=[nz(np.tanh(nz(flt(y,30,620))*1.6),.9) for y in OUT[n_][:2]]; OUT[n_+'_sil']=quietshot(.72 if n_=='dmr' else .55,n_,.5); OUT[n_+'_sourd']=[nz(flt(OUT[n_][0],25,240),.55)]
def boucle(y,k_=.25):   # raccord invisible : la fin se fond dans le début
    k=int(k_*SR); a=y[:-k].copy(); a[:k]=y[:k]*np.sqrt(np.linspace(0,1,k))+y[-k:]*np.sqrt(np.linspace(1,0,k)); return a
def feu_(d):
    t=T_(d); n=N_(t); fl=.55+.45*np.abs(nz(flt(n,4,17))); return clip2(nz(flt(n,45,420))*1.2*fl+nz(flt(n,420,2600))*.7*fl+nz(flt(N_(t),2600,9000))*.28+crack_(t,90,300,3000)*.5+nz(flt(n,24,70))*.7,2.2)
fb=feu_(2.45); OUT['flammes']=[nz(fb*np.minimum(1,T_(2.45)*14)*np.minimum(1,(2.45-T_(2.45))*7),.9)]; OUT['flammes_loin']=[nz(flt(OUT['flammes'][0],40,700),.7)]
t=T_(1.3); OUT['flammes_queue']=[nz(feu_(1.3)*np.exp(-t*3.6)+.4*nz(flt(N_(t),1500,8000))*np.exp(-t*7),.8)]
t=T_(.7); OUT['flammes_allume']=[nz(clip2(nz(flt(N_(t),60,1800))*np.minimum(1,t*22)*np.exp(-t*4.5)+.9*basse(150,48,.12,.7)[:len(t)],2.4),.9)]
def brou_(d):
    t=T_(d); ph=2*np.pi*np.cumsum(118+5*np.sin(2*np.pi*3*t))/SR; am=.6+.4*np.sign(np.sin(2*np.pi*27*t)); hf=np.sin(2*np.pi*np.cumsum(2300+900*np.sin(2*np.pi*5.5*t))/SR)
    return np.tanh(2.2*(np.sin(ph)+.6*np.sin(3*ph)+.4*np.sin(7*ph)))*.6*am+hf*.14*am+nz(flt(N_(t),2500,9000))*.12*am+np.sin(2*np.pi*50*t)*.35
OUT['brouille']=[nz(brou_(2.2)*np.minimum(1,T_(2.2)*16)*np.minimum(1,(2.2-T_(2.2))*8),.6)]; OUT['brouille_loin']=[nz(flt(OUT['brouille'][0],60,600),.35)]
t=T_(.6); OUT['brouille_queue']=[nz(np.sin(2*np.pi*np.cumsum(900*np.exp(-t*6)+70)/SR)*np.exp(-t*6)+.2*nz(flt(N_(t),2000,8000))*np.exp(-t*14),.5)]
t=T_(.9); gl_=np.repeat(rng.uniform(300,3600,30),int(.03*SR)); gl_=pad_(gl_,len(t)); OUT['drone_brouille']=[nz(np.tanh(2*np.sin(2*np.pi*np.cumsum(gl_)/SR))*(np.repeat(rng.random(30)>.35,int(.03*SR)).astype(float)[:len(t)] if 30*int(.03*SR)>=len(t) else pad_(np.repeat(rng.random(30)>.35,int(.03*SR)).astype(float),len(t)))*np.exp(-t*1.6)+.5*nz(flt(N_(t),1500,9000))*np.exp(-t*5),.6)]
def mort_():
    t=T_(1.9); tub=sum(np.sin(2*np.pi*f*t+rng.uniform(0,6))*np.exp(-t/tau)*a for f,tau,a in((92,.11,1),(184,.08,.8),(277,.06,.55),(371,.05,.4))); y=mix((nz(tub),1.1),(nz(cut('O_18',21.6,.3))*np.exp(-np.arange(int(.3*SR))/SR/.05),1.),(basse(140,38,.2,.9,3.6),1.),(nz(flt(N_(t),200,2600))*np.exp(-t*11),.5),(pad_(CL[1],len(t))[:len(t)],.25)); r_=pad_(nz(fftconvolve(y[:int(.3*SR)],PLAINE)),len(y)); return nz(clip2(y+r_[:len(y)]*.5,2.6)*np.minimum(1,(1.9-t)/.5),.97)
OUT['mortier']=[mort_(),mort_()]; OUT['mortier_loin']=[nz(flt(OUT['mortier'][0],30,520),.85)]; OUT['mortier_sourd']=[nz(flt(OUT['mortier'][0],25,240),.55)]
def siffle_(d,f0,f1,bruit,p=.8):
    t=T_(d); u=t/d; f=f0+(f1-f0)*u**1.3; w=2*np.pi*np.cumsum(f*(1+.01*np.sin(2*np.pi*11*t)))/SR; return nz((np.sin(w)+.35*np.sin(2.01*w)+bruit*nz(flt(N_(t),500,5000))*(.3+u))*(.12+.88*u**1.6)*np.minimum(1,(d-t)*22),p)
OUT['mortier_siffle']=[siffle_(2.1,1900,780,.6)]; OUT['roquette_sol_arrive']=[siffle_(1.7,1350,520,1.3,.9),siffle_(1.7,1500,600,1.3,.9)]
def quad_(d,b=1.):
    t=T_(d); y=0
    for f in(212,219,226,233): ph=2*np.pi*f*b*t+rng.uniform(0,6)+.6*np.sin(2*np.pi*3.7*t+f); y=y+np.tanh(1.8*(np.sin(ph)+.7*np.sin(2*ph)+.5*np.sin(3*ph)+.35*np.sin(6*ph)))
    return nz(y)*.8+nz(flt(N_(t),1800,8500))*.32
OUT['fpv_moteur']=[nz(quad_(1.3)*np.minimum(1,T_(1.3)*9)*np.minimum(1,(1.3-T_(1.3))*9),.6)]
t=T_(1.1); OUT['fpv_decollage']=[nz(resample(quad_(1.5),len(t))*np.minimum(1,t*2.2)*np.minimum(1,(1.1-t)*5)+.3*pad_(petit[1],len(t)),.7)]
t=T_(.8); OUT['fpv_statique']=[nz(flt(N_(t),400,9000)*(rng.random(len(t))>.25)*np.exp(-t*2.6),.6)]
OUT['fpv_choc']=[blast(e2,1.02,2.6,36,4.8,.5),blast(e1,1.05,2.6,37,4.8,.5)]
t=T_(4.2); OUT['thermite']=[nz(nz(flt(N_(t),1500,11000))*(.6+.4*np.abs(nz(flt(N_(t),8,45))))*np.minimum(1,t*9)+nz(flt(N_(t),60,500))*.6*np.minimum(1,t*5)+crack_(t,160,800,9000)*.7,.75)*np.minimum(1,(4.2-t)/.8)]
def gat_(d,rate):
    N=int(d*SR); y=np.zeros(N+SR); t0=0; pl=[nz(pitch(nz(cut(*a,.05)),1.05))*np.exp(-np.arange(len(pitch(nz(cut(*a,.05)),1.05)))/SR/.009) for a in(('D_31',.5),('D_31',7.17),('D_32',.7),('W_27',.74))]
    while t0<d: q=pl[rng.integers(4)]*rng.uniform(.8,1); j=int(t0*SR); y[j:j+len(q)]+=q; t0+=1/rate
    y=y[:N]; t=np.arange(N)/SR; ph=2*np.pi*rate*t; return clip2(nz(y)*1.2+nz(sum(np.sin(ph*k+.5*k)/k**.7 for k in range(1,18)))*.6+nz(flt(N_(t),35,240))*.5+nz(flt(N_(t),900,5000))*.3,4.)
gc_=gat_(1.05,75.); t=T_(1.05); OUT['ciws_tir']=[nz(gc_[:len(t)]*np.minimum(1,t*60)*np.minimum(1,(1.05-t)*24),.95)]; OUT['ciws_tir_loin']=[nz(np.tanh(nz(flt(OUT['ciws_tir'][0],38,800))*1.7),.85)]
r_=nz(fftconvolve(gc_[-int(.2*SR):],PLAINE))[:int(1.9*SR)]; t=np.arange(len(r_))/SR; OUT['ciws_fin']=[nz(r_*np.minimum(1,(t[-1]-t)/.7)+.35*pad_(motor2(False),len(r_))[:len(r_)],.8)]
t=T_(.7); OUT['eclat_air']=[nz(clip2(nz(cut('W_28',.72,.3).copy())[:int(.3*SR)]*1.,2.),.8),nz(flt(blast(e2,1.7,.7,70,3.,.14),60,9000),.8)]
def lrmt_():
    t=T_(3.); n=N_(t); on=.05; e=np.where(t<on,0,(1-np.exp(-(t-on)*70))*np.exp(-(t-on)/.62)); y=np.sin(2*np.pi*np.cumsum(60+220*np.exp(-t*30))/SR)*np.exp(-t*11)*1.6+nz(flt(n,300,7000))*np.exp(-t*34)*1.2+(nz(flt(n,70,700))*1.2+nz(flt(n,700,6500))*np.exp(-t*1.4)+crack_(t,520,900,9000)*np.exp(-t*1.6)*1.1)*e*1.5; r_=pad_(nz(fftconvolve(y[:SR],PLAINE)),len(y)); return nz(clip2(y+r_[:len(y)]*.45,2.9)*np.minimum(1,(3.-t)/.7),.97)
OUT['lrm_tir']=[lrmt_(),lrmt_(),lrmt_()]; OUT['lrm_tir_loin']=[nz(flt(OUT['lrm_tir'][0],30,480),.85)]
OUT['deploiement_ciws']=[piste(4.4,(0,CL[2],1.),(.12,moteur(1.55,84,150),.5),(1.55,CL[1],.85),(1.65,moteur(1.3,130,230),.4),(2.1,motor2(True)[:int(.8*SR)],.35),(3.05,CL[0],1.15),(3.2,pschitt(.6),.3),*[(3.5+i*.1,bp_(2100,.05),.18) for i in range(3)])]
OUT['deploiement_lrm']=[piste(4.5,(0,CL[3],1.1),(.12,moteur(1.6,42,70),.6),(.6,grince(.8,140,200),.18),(1.6,CL[0],.95),(1.7,moteur(1.35,58,92),.55),(3.05,CL[3],1.2),(3.2,pschitt(1.),.45),(3.6,bp_(1400),.2),(3.76,bp_(2100,.14),.24))]
OUT['recharge_ciws']=[piste(3.,(0,CL[1],.8),*[(.35+i*.062,pitch(petit[i%3],1.25)[:int(.12*SR)],.4) for i in range(22)],(1.86,CL[2],1.05),(2.05,OUT['lourd_culasse'][0],.8),(2.5,bp_(2100),.2))]
OUT['recharge_lrm']=[piste(3.6,(0,CL[2],.8),(.1,moteur(.7,60,95),.45),*[(.75+i*.19,clonk('N_12',.5,1.15,.5+.02*i,120+10*i,.8,.4,.7),.6) for i in range(6)],(2.05,CL[3],1.1),(2.25,pschitt(.8),.4),(2.75,bp_(1400),.2),(2.9,bp_(2100,.14),.24))]
OUT['mine_arme']=[piste(1.1,(0,petit[0],.9),(.18,petit[2],.7),(.5,bp_(1900,.05),.3),(.62,bp_(2700,.1),.3),g=1.4,p=.8)]
OUT['mine_declic']=[piste(.4,(0,poids(seg('C_7',.25,.6),.9)[:int(.35*SR)],1.),(.05,bp_(3100,.12),.35),g=1.5,p=.9,rev=.05)]
OUT['soin']=[piste(2.4,(0,nz(flt(N_(T_(.35)),1500,8000)*(rng.random(int(.35*SR))>.5)),.35),(.45,poids(seg('X_18',.5,.8),.4),.5),(.8,nz(flt(N_(T_(.5)),900,6000)*np.sin(np.pi*T_(.5)/.5)**2),.35),(1.45,chime((523,784,1047),.9),.5),g=1.2,p=.6,rev=.05)]
t=T_(.7); OUT['vision_on']=[nz(np.sin(2*np.pi*np.cumsum(900+5200*np.minimum(1,t*2.4)**.6)/SR)*np.exp(-t*3)*.25+pad_(OUT['zoom'][0],len(t))*1.4,.5)]
OUT['hypersonique']=[nz(clip2(mix((siffle_(1.4,5200,900,2.2),.8),(nz(flt(N_(T_(1.4)),40,900))*(T_(1.4)/1.4)**3,1.)),2.4)*np.minimum(1,(1.4-T_(1.4))*30),.95)]
OUT['tele']=[nz(np.concatenate([beep(3100,.03,.4),np.zeros(700),beep(3900,.05,.4)]),.4)]
# =============== V16 : alarmes, voix, départs et vols, écho de vallée ===============
def vallee(d=3.2):   # réponse d'un grand espace : premières réflexions nettes, puis roulement qui s'assombrit
    t=T_(d); y=np.zeros(len(t))
    for at,g,hc in((.11,.5,5200),(.23,.42,3800),(.37,.5,2600),(.58,.36,1900),(.83,.4,1300),(1.15,.27,950),(1.6,.22,700),(2.1,.15,520)):
        k=int(.09*SR); b=nz(flt(rng.normal(0,1,k),60,hc))*np.exp(-np.arange(k)/SR/.022)*g; i=int(at*SR); y[i:i+k]+=b[:len(y)-i]
    n=rng.normal(0,1,len(t)); return y+nz(flt(n,40,1500))*np.exp(-t/.55)*.10+nz(flt(n,30,420))*np.exp(-t/1.1)*.13
VAL=vallee()
def espace(y,k,extra=1.6,hold=.8):
    y=np.array(y,float); q=min(len(y),int(.09*SR)); y[-q:]*=np.linspace(1,0,q); n=len(y)+int(extra*SR); r=nz(fftconvolve(y,VAL))[:n]; o=np.zeros(n); o[:len(y)]=y; o[:len(r)]+=r*k*np.abs(y).max(); return o*np.minimum(1,np.arange(n)[::-1]/(hold*SR))
def rotor(f,n_=(1,.62,.42,.3,.2,.15,.1)):   # sirène mécanique : le vent haché par un tambour, dents en scie adoucies
    ph=2*np.pi*np.cumsum(f)/SR; return sum(a*np.sin(ph*(i+1)+.35*i) for i,a in enumerate(n_))
def sirene_(d,montee,descente,trem=0.):
    t=T_(d); up=1-np.exp(-t/montee); dn=np.where(t<d-descente,1,np.exp(-(t-(d-descente))/(descente*.45))); v=up*dn*(1+trem*np.sin(2*np.pi*.32*t)); f=95+355*v
    y=rotor(f)+.8*rotor(f*1.2)+.18*nz(flt(N_(t),700,4500))*v; y=np.tanh(nz(y)*2.1)*(.25+.75*v)*(1+.12*np.sin(2*np.pi*2.3*t)); return nz(espace(flt(y,150,5200)*np.minimum(1,t*3),.55,1.8,1.2),.92)
OUT['sirene']=[sirene_(7.6,1.1,2.4,.10)]; OUT['fin_alerte']=[sirene_(4.6,.35,2.6)]
OUT['sirene_loin']=[nz(flt(OUT['sirene'][0],120,1100),.8)]
def combat_():   # alarme de combat : deux tons râpeux, coupés net
    t=T_(2.1); f=np.where((t*3.33).astype(int)%2<1,515.,690.); ph=2*np.pi*np.cumsum(f)/SR; g=((t*3.33)%1<.86)*1.; g=flt(np.pad(g,(2000,2000)),None,90)[2000:-2000]
    y=np.tanh(3.2*(np.sin(ph)+.6*np.sign(np.sin(ph))+.4*np.sin(3*ph)))*g; return nz(espace(flt(y,230,4600),.4,.7,.5),.9)
OUT['alarme_combat']=[combat_()]
def corne_():
    t=T_(3.); e=np.minimum(1,t*7)*np.minimum(1,(3.-t)*3.5); y=sum(np.tanh(2.2*(np.sin(2*np.pi*f*t*(1+.002*np.sin(2*np.pi*5*t)))+.7*np.sin(4*np.pi*f*t)+.5*np.sin(6*np.pi*f*t))) for f in(116.5,146.8,174.6))+.25*nz(flt(N_(t),300,3500)); return nz(espace(flt(clip2(y,1.8),70,3800)*e,.6,2.,1.2),.95)
OUT['corne']=[corne_()]
def pulses_(d,n,f1,f2):
    t=T_(d); k=(t/d*n)%1; ph=2*np.pi*np.cumsum(f1+(f2-f1)*k)/SR; g=np.clip(np.minimum(k*30,(.62-k)*30),0,1); return nz(espace((np.sin(ph)+.45*np.sin(2*ph)+.3*np.sign(np.sin(ph)))*g,.18,.3,.25),.75)
OUT['alerte_proche']=[pulses_(1.,4,1180,1480)]; OUT['alerte_critique']=[pulses_(1.,10,1750,1950)]; OUT['radar_alerte']=[pulses_(1.5,3,880,1320)]
# --- départs ---
def craq_(t,rate,p_):   # crépitement de fusée : chocs dissymétriques, montée brutale et détente lente
    y=(rng.random(len(t))<rate/SR)*rng.pareto(2.4,len(t)).clip(0,6); k=np.arange(int(.012*SR))/SR; w=np.where(k<.0006,k/.0006,np.exp(-(k-.0006)/.0022)*1.25-.25*np.exp(-(k-.0006)/.006)); return nz(flt(fftconvolve(y,w)[:len(t)],50,p_))
def depart2():
    d=9.; t=T_(d); n=N_(t); on=.62; x=np.clip(t-on,0,None); g=np.where(t<on,0,1-np.exp(-x*9)); loin=1/(1+(x/2.6)**2.1); som=np.clip(1-x/7.5,.08,1)
    pre=nz(flt(n,2600,11000))*np.clip(t/on,0,1)**3*np.where(t<on,.55,.55*np.exp(-x*7)); cl=pad_(np.pad(CL[1],(int(.08*SR),0)),len(t))*.4; bang=np.zeros(len(t)); b_=blast(e1,.72,3.2,27,3.2,.6); i=int(on*SR); m_=min(len(b_),len(t)-i); bang[i:i+m_]=b_[:m_]
    corps=nz(flt(n,24,110))*1.1+nz(flt(n,110,650))*1.0*(.7+.3*np.abs(nz(flt(n,3,16))))+nz(flt(n,650,4200))*som**2*.55; y=pre+cl+bang*.95+(corps+craq_(t,420,7500)*som*1.25)*g*loin*1.25; y=y*np.minimum(1,(d-t)/2.5)
    return nz(espace(np.tanh(nz(y)*2.3),.32,1.2,1.4),.98)
OUT['missile_depart']=[depart2()]; OUT['missile_loin']=[nz(flt(OUT['missile_depart'][0],24,520),.9)]
def fusee_(d,f,tau,dop,g):   # petite fusée : claquement, souffle qui file et baisse de ton en s'éloignant
    t=T_(d); on=.045; x=np.clip(t-on,0,None); e=np.where(t<on,0,(1-np.exp(-x*90))/(1+(x/tau)**2.2)); q=np.exp(-x*dop); u=np.cumsum(.72+.55*q)/SR*SR; src=N_(np.arange(int(u[-1])+10)); n=np.interp(u,np.arange(len(src)),src)
    hit=nz(pad_(cut('O_18',21.6,.3),len(t)))*np.exp(-t*18)*1.1+pad_(basse(150,f,.16,.8,3.),len(t))*1.; y=hit+(nz(flt(n,60,500))*.9+nz(flt(n,500,6500))*q*1.05+craq_(t,700,9500)*q*1.15)*e*1.5; return nz(espace(clip2(nz(y),g),.34,1.,1.),.97)
OUT['lrm_tir']=[fusee_(2.6,44,.62,1.1,2.5) for _ in range(4)]; OUT['lrm_tir_loin']=[nz(flt(OUT['lrm_tir'][0],28,520),.88)]
OUT['dca_tir']=[fusee_(2.8,52,.75,1.5,2.4) for _ in range(3)]
# --- en vol ---
def volb_(d,lo,hi):
    t=T_(d); n=N_(t); y=nz(flt(n,lo,lo*7))*1.+nz(flt(n,lo*7,hi))*.5+craq_(t,240,5000)*.5; return nz(np.tanh(nz(y)*1.6)*np.minimum(1,t*7)*np.minimum(1,(d-t)*7),.8)
OUT['vol_missile']=[volb_(1.75,50,3200)]; OUT['vol_fusee']=[volb_(1.1,90,5200)]
def passage_(d,pk):
    t=T_(d); x=(t-pk); e=1/(1+(x/.32)**2); k=1.32-.55/(1+np.exp(-x*9)); u=np.cumsum(k); src=N_(np.arange(int(u[-1])+10)); n=np.interp(u,np.arange(len(src)),src); w=2*np.pi*np.cumsum(620*k)/SR
    return nz(espace(np.tanh(nz((nz(flt(n,70,900))+nz(flt(n,900,8000))*.8+.25*np.sin(w)+.15*np.sin(2.02*w))*e)*2.2)*np.minimum(1,t*5)*np.minimum(1,(d-t)*3),.25,.6,.5),.92)
OUT['passage']=[passage_(2.6,1.35),passage_(2.4,1.2)]
OUT['roquette_sol_arrive']=[nz(siffle_(1.7,f0,f1,1.6,1.)*.8+.7*nz(flt(N_(T_(1.7)),60,900))*(T_(1.7)/1.7)**2.5,.92) for f0,f1 in((1350,480),(1500,560),(1220,430))]
def interc_():
    b_=blast(e2,1.25,1.6,52,3.6,.22); return nz(espace(clip2(mix((b_,1.),(nz(cut('W_28',.72,.25))*np.exp(-np.arange(int(.25*SR))/SR/.02),.9)),2.),.7,2.4,1.6),.95)
OUT['interception']=[interc_(),interc_()]; OUT['interception_loin']=[nz(flt(OUT['interception'][0],35,900),.9)]
OUT['explosion']=[nz(espace(y,.30,1.4,1.2),.98) for y in OUT['explosion']]; OUT['explosion_loin']=[nz(np.tanh(nz(flt(y,24,460))*1.7),.95) for y in OUT['explosion']]
OUT['crash']=[nz(espace(y,.22,1.,1.4),.98) for y in OUT['crash']]
# --- mécanique ---
OUT['coquilles']=[piste(2.6,(0,CL[0],.9),(.03,pschitt(1.2),.7),(.06,moteur(.62,70,120),1.),(.12,grince(.5,180,260),.12),(.64,CL[3],1.),(.9,pschitt(.7),.3),g=1.5,rev=.3)]
OUT['mat_ouvert']=OUT['coquilles']
OUT['klaxon']=[nz(espace(np.tanh(3*(np.sin(2*np.pi*370*T_(.62))+.8*np.sin(2*np.pi*466*T_(.62))+.5*np.sin(2*np.pi*740*T_(.62))))*np.minimum(1,T_(.62)*50)*np.minimum(1,(.62-T_(.62))*18),.45,.9,.6),.88)]
OUT['menu_ok']=[nz(mix((tone(1320,.12,dec=22),1.),(np.pad(tone(1760,.16,dec=18),(int(.06*SR),0)),.9)),.4)]; OUT['menu_onglet']=[nz(tone(1180,.07,dec=45),.3)]

# =============== V19 : sons choisis au banc d'écoute, plus de voix ===============
for k_ in [k for k in OUT if k.startswith("v_")]: del OUT[k_]
L=lambda n,a=0,b=None: load(n)[int(a*SR):None if b is None else int(b*SR)].copy()
def fin(y,f=.15): y=np.asarray(y,float).copy(); k=min(len(y),int(f*SR)); y[-k:]*=np.linspace(1,0,k)**1.5; return y
def at_(d,*ev):
    y=np.zeros(int(d*SR))
    for a,x,g in ev: i=int(a*SR); m=min(len(x),len(y)-i); y[i:i+m]+=x[:m]*g
    return y
def sat(y,g): return nz(np.tanh(nz(y)*g))
def bout(d,y,f=.2): return fin(pad_(y,int(d*SR)),f)
press='hydraulic_press.ogg'; TON=nz(flt(L('cd_thunder_far.ogg',1,9),25,1500)); TON[:int(.1*SR)]*=np.linspace(0,1,int(.1*SR)); PIANO='169462__felixblume__impact-on-a-piano-slowed-down.wav'; BB=nz(L('189779__unfa__big-boom.flac'))
bip1=lambda f,d:np.sin(2*np.pi*f*T_(d))*np.minimum(1,T_(d)*400)*np.minimum(1,(d-T_(d))*300)
RL=nz(L('rocket_launcher.ogg',.28)); R1=nz(L('cd_rocket_1.ogg',0,2.)); 
def dep_reel():
    d=8.; n=int(d*SR); t=T_(d); a=pad_(pitch(RL,.62),n); b=pad_(pitch(RL,.85),n); e=np.exp(-t/3.4); y=nz(flt(a,28))*1.2+nz(b)*.7+craq_(t,360,8000)*np.exp(-t/2.)*.55+nz(flt(N_(t),22,85))*np.minimum(1,t*6)*e*.7+pad_(nz(BB[:n]),n)*.6
    return fin(nz(espace(np.tanh(nz(y)*2.2)*np.minimum(1,(d-t)/3),.35,1.4,1.4)),.6)
P1=nz(L(PIANO,0,7)); 
def ex_reel():
    d=6.; n=int(d*SR); return fin(nz(espace(np.tanh(nz(at_(d,(0,nz(e2),1.),(0,BB,.9),(.002,nz(L('cd_explosion_small.ogg',.01)),.6),(.35,debris(4.,320,500,8000),.22)))*2.),.35,1.6,1.5)),.6)
HP=lambda a,b,p=1.: (lambda x:nz(x*np.minimum(1,np.arange(len(x))/(.15*SR))*np.minimum(1,np.arange(len(x))[::-1]/(.2*SR))))(pitch(L(press,a,b),p))
SAFE=nz(pitch(L('cd_close_safe.ogg',.12),.55)); OS=nz(pitch(L('cd_open_safe.ogg'),.6)); GEN=nz(L('generator-tug-3.ogg'))
def bat_lourd():
    y=at_(5.4,(0,CL[0],.8),(.1,moteur(1.9,38,60),.8),(.1,HP(0,2.6,.55),.4),(.5,grince(1.2,110,170),.22),(2.05,CL[3],1.3),(2.05,nz(P1[:int(2.5*SR)]),.7),(2.5,CL[1],.8),(2.85,CL[2],.8),(3.15,pschitt(1.4),.6),(4.3,bp_(1500),.12),(4.45,bp_(2250,.15),.14)); return fin(nz(espace(clip2(nz(y),2.),.45,1.4,1.2)))
def gat(rate,p,low,tail_):
    d=1.7; ev=[]; n=int(d*rate); tk=[nz(cut(a,b,.16)) for a,b in (('W_28',.72),('W_28',11.68),('W_29',.57),('C_42',3.89))]
    for i in range(n): ev.append((.05+i/rate+rng.uniform(-.0012,.0012),pitch(tk[i%4],p*rng.uniform(.96,1.04)),rng.uniform(.8,1)))
    y=at_(d+.4,*ev); t=T_(d+.4); on=(t<d+.02)*1.; z=np.tanh(nz(y)*3.4)+low*np.tanh(2*np.sin(2*np.pi*rate*t)+np.sin(4*np.pi*rate*t))*on*.5; z=comp(z,.35,.03); return fin(nz(espace(np.tanh(nz(z)*2.),tail_,2.,1.6)))

OUT['missile_depart']=[dep_reel()]; OUT['missile_loin']=[nz(np.tanh(nz(flt(OUT['missile_depart'][0],24,520))*1.6),.92)]
OUT['explosion']=[ex_reel()]; e1_,e2_=e1,e2; e2=pitch(e1_,.94); OUT['explosion'].append(ex_reel()); e2=e2_
OUT['explosion_loin']=[nz(np.tanh(nz(flt(y,24,460))*1.7),.95) for y in OUT['explosion']]
OUT['chargement_missile']=[bat_lourd()]
def monstre(d,debut,milieu,verrou,pas): # même acier que la rampe : vérin, chargement, choc énorme, purge
    y=at_(d,(0,CL[0],.8),(.1,moteur(debut,40,64),.75),(.1,HP(0,debut*1.35,.62),.4),(.35,grince(.8,120,170),.16),*milieu,(verrou,CL[3],1.3),(verrou,nz(P1[:int(2.*SR)]),.55),(verrou+.35,CL[1],.7),(verrou+.62,pschitt(1.1),.5),*pas); return fin(nz(espace(clip2(nz(y),1.9),.4,1.3,1.1)))
OUT['recharge_dca']=[monstre(5.,.9,[(1.+i*.2,clonk('N_12',.5,1.15,.5+.015*i,128+9*i,.9,.5,.8),.72) for i in range(8)],2.9,[(4.1,bp_(1900),.12),(4.25,bp_(2700,.14),.14)])]
OUT['recharge_lrm']=[monstre(5.2,.8,[(.9+i*.16,clonk('N_12',.5,1.15,.44+.012*i,104+7*i,.9,.5,.8),.66) for i in range(12)],3.05,[(4.3,bp_(1400),.12),(4.45,bp_(2100,.14),.14)])]
OUT['recharge_ciws']=[monstre(4.8,.8,[(.9+i*.058,pitch(petit[i%3],1.1)[:int(.14*SR)],.42*(.8+.2*np.sin(i))) for i in range(25)]+[(.9,moteur(1.5,70,95),.35)],2.6,[(3.1,motor2(True)[:int(.9*SR)],.3),(4.1,bp_(2100),.12)])]
def geant(p,plus=()):
    y=at_(5.6,(0,CL[3],1.),(0,nz(e2[:int(1.5*SR)]),.49),(.15,HP(0,2.1,p),.55),(.15,moteur(1.6,60*p,100*p),.49),(1.6,SAFE,.9),(1.65,CL[1],.84),(1.75,HP(6.5,8.6,p*1.2),.5),(2.1,grince(.7,190*p/.62,140*p/.62),.2),(3.05,CL[0],1.2),(3.06,SAFE,.7),(3.25,pschitt(1.2),.5),(4.4,bp_(1500),.1),(4.55,bp_(2250,.14),.12),*plus); return fin(nz(espace(np.tanh(nz(y)*2.4),.55,1.4,1.1)))
OUT['deploiement_lm']=[geant(.62)]; OUT['deploiement_dca']=[geant(.7,crans(1.75,8,.14,.25))]; OUT['deploiement_lrm']=[geant(.56)]; OUT['deploiement_ciws']=[geant(.85,((2.1,motor2(True)[:int(.8*SR)],.3),))]; OUT['deploiement_radar']=[geant(.8,((1.7,charge_,.22),(3.7,OUT['radar_bip'][0],.4),(4.9,OUT['radar_bip'][0],.3)))]
# Gatling : la rafale tourne en boucle, l'écho part à la fin
_g=gat(65,.62,1.1,.7); g_=_g[int(.35*SR):int(1.4*SR)]; t=T_(1.05)[:len(g_)]
OUT['ciws_tir']=[nz(g_*np.minimum(1,t*50)*np.minimum(1,(t[-1]-t)*20),.96)]; OUT['ciws_tir_loin']=[nz(np.tanh(nz(flt(OUT['ciws_tir'][0],34,800))*1.7),.88)]
q_=_g[int(1.5*SR):]; OUT['ciws_fin']=[fin(nz(mix((q_,1.),(motor2(False),.22))),.4)]
# approche : un bip par appel, la cadence vient du jeu
OUT['approche']=[nz(espace(bip1(1780,.085),.06,.12,.1),.6)]; OUT['approche_fin']=[nz(bip1(1780,.95),.6)]
OUT['alerte_critique']=[nz(np.concatenate([np.concatenate([bip1(1780,.07),np.zeros(int(.05*SR))]) for _ in range(6)]),.65)]; OUT.pop('alerte_proche',None)
# gestes du rechargement
OUT['gant']=[nz(comp(flt(seg('X_18',a,a+.28),250,7000),.4),.5) for a in(.5,.62)]
OUT['tape']=[nz(clip2(mix((nz(pitch(load(f'small_bash_flesh_{i}.ogg')[:int(.2*SR)],.8)),.7),(petit[1][:int(.16*SR)],.55),(nz(seg('P_6',.62,.8)),.7)),1.8),.85) for i in(1,2)]
OUT['inspecte']=[nz(at_(2.,(0,OUT['gant'][0],.6),(.75,OUT['gant'][1],.6),(1.5,nz(seg('X_18',.5,.8)),.7)),.55)]
def export(dst):
    shutil.rmtree(dst,ignore_errors=True); os.makedirs(dst); man={}
    for n,vs in OUT.items():
        man[n]=[]
        for i,y in enumerate(vs):
            y=np.nan_to_num(np.asarray(y)); live=np.nonzero(np.abs(y)>.002)[0]; y=y[:live[-1]+1].copy(); k=min(len(y),400); y[-k:]*=np.linspace(1,0,k); y=np.clip(y,-.98,.98)
            w=f'/tmp/s_{n}_{i}.wav'
            with wave.open(w,'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y*32767).astype(np.int16).tobytes())
            subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libvorbis','-q:a','5.5',f'{dst}/{n}_{i}.ogg'],check=True); man[n].append(round(len(y)/SR,2))
    json.dump(man,open('/opt/arsenal/fabrication/sons.json','w')); return man
if __name__=='__main__':
    m=export('/opt/arsenal/fabrication/sons')
    for n,v in m.items():
        y=OUT[n][0]; f=np.abs(np.fft.rfft(y)); q=np.fft.rfftfreq(len(y),1/SR); n in('minigun','minigun_queue','aveuglante','acouphene_long','assaut_sil','basse_lourd','roquette','pistolet','smg','assaut','lourd','minigun','pompe','sniper','explosion','explosion_grenade') and print(f'{n:20s} {v} rms120={np.sqrt(np.mean(y[:5292]**2)):.2f} pk={np.abs(y).max():.2f} centroide={int((f*q).sum()/f.sum())}')
