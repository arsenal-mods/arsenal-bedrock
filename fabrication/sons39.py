# v39 : le passage du Zircon, d'après une vidéo. Aucun échantillon repris : seules des mesures (courbes de hauteur, niveaux par bande) guident des sons fabriqués ici.
import wave,json,subprocess,numpy as np
SR=44100; R='/opt/arsenal/fabrication/'; rng=np.random.default_rng(39)
T=lambda d: np.arange(int(d*SR))/SR
def lire(p):
    w=wave.open(p); return np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768
ref=lire('/tmp/tk/a.wav')
BA=np.geomspace(35,15000,31)
def niveaux(x,t0,t1,pas=.025,n=2048):
    '''niveau médian (hors sifflements) de 30 bandes toutes les 25 ms'''
    W=np.hanning(n); f=np.fft.rfftfreq(n,1/SR); L=[]
    for s in np.arange(t0,t1,pas):
        i=int(s*SR)-n//2; q=np.abs(np.fft.rfft(x[max(0,i):max(0,i)+n]*W))**2; L.append([np.sqrt((np.median(q[(f>=a)&(f<max(b,a+44))])/.69 if a>240 else q[(f>=a)&(f<max(b,a+44))].mean())) for a,b in zip(BA[:-1],BA[1:])])
    return np.array(L)
def bruit(L,pas=.025,n=2048):
    '''bruit neuf, coloré à chaque instant par ces niveaux'''
    d=len(L)*pas; N=int(d*SR); h=n//4; W=np.hanning(n); z=rng.standard_normal(N+2*n); y=np.zeros(N+2*n); f=np.fft.rfftfreq(n,1/SR); c=np.sqrt(BA[:-1]*BA[1:]); k=1/np.sqrt((W**2).sum())
    for i in range(0,N+n,h):
        u=min(len(L)-1,max(0,(i-n/2)/SR/pas)); a=int(u); l=L[a]+(L[min(a+1,len(L)-1)]-L[a])*(u-a); y[i:i+n]+=np.fft.irfft(np.fft.rfft(z[i:i+n]*W)*np.interp(f,c,l)*k,n)*W/1.5
    return y[n//2:n//2+N]
def ton(pts,amp,N,flou=.004,t0=0.):
    '''sifflement qui suit une courbe de hauteur ; un léger flou le rend soufflé et non électronique'''
    t=np.arange(N)/SR+t0; p=np.array(pts); a=np.array(amp); f=np.exp(np.interp(t,p[:,0],np.log(p[:,1]))); k=int(.012*SR); f=np.convolve(np.pad(f,k,'edge'),np.ones(2*k+1)/(2*k+1),'valid')
    j=np.interp(np.arange(N),np.arange(0,N,90),np.cumsum(rng.standard_normal(len(range(0,N,90))))*.05); g=np.interp(np.arange(N),np.arange(0,N,220),1+.35*rng.standard_normal(len(range(0,N,220)))); return np.sin(2*np.pi*np.cumsum(f*(1+flou*rng.standard_normal(1)[0]))/SR+j)*np.interp(t,a[:,0],a[:,1],0,0)*g
A=[(.2,520),(.38,550),(.5,595),(.6,690),(.7,900),(.76,1060),(.82,1600),(.86,2300),(.885,3200),(.905,4600),(.93,8000)]
B=[(.5,600),(.65,680),(.75,750),(.85,1000),(.9,1450),(.95,2300),(.98,3500),(1.0,5200),(1.025,9000)]
C=[(.9,1240),(1.0,1300),(1.1,1320),(1.25,1350),(1.35,1310),(1.42,1260),(1.5,1120),(1.58,1000),(1.64,780),(1.7,690)]
G=[(.98,560),(1.0,520),(1.05,420),(1.15,375),(1.3,360)]
def passage(g=1.,tenue=1.):
    '''un passage : de 0,25 s à 1,75 s dans la mesure, puis le grondement de la fin qui s'éteint'''
    La=niveaux(ref,.25,1.72); Lb=niveaux(ref,4.7,7.8); m=6
    for i in range(m): La[-m+i]=La[-m+i]*(1-(i+1)/(m+1))+Lb[i]*((i+1)/(m+1))
    q=np.exp(-np.arange(len(Lb)-m)*.025/1.05)[:,None]; L=np.vstack([La,Lb[m:]*q]); y=bruit(L); N=len(y); t0=.25
    y+=ton(A,[(.25,.012),(.55,.02),(.7,.04),(.86,.055),(.9,.045),(.93,0)],N,t0=t0)*g+ton(B,[(.55,0),(.72,.03),(.88,.05),(.97,.055),(1.0,.04),(1.03,0)],N,t0=t0)*g
    y+=ton(C,[(.89,0),(.94,.05),(1.05,.066),(1.27,.058),(1.42,.042),(1.55,.036),(1.68,.016),(1.72,0)],N,t0=t0)*g*tenue+ton([(a,b*2.0) for a,b in C],[(.95,.002),(1.2,.009),(1.38,.011),(1.5,0)],N,t0=t0)*g*tenue
    y+=ton(G,[(.97,0),(1.01,.03),(1.1,.022),(1.3,0)],N,t0=t0)+ton([(a+.09,b*1.03) for a,b in G],[(1.06,0),(1.1,.028),(1.2,.02),(1.38,0)],N,t0=t0)
    y[:900]*=np.linspace(0,1,900); y[-int(.6*SR):]*=np.linspace(1,0,int(.6*SR))**1.5; return y

def passe(y,a,b):
    F=np.fft.rfft(y); f=np.fft.rfftfreq(len(y),1/SR); return np.fft.irfft(F/(1+(f/b)**6)*(1-1/(1+(f/a)**4)),len(y))
def fort(y,g=2.,crete=.95): y=np.tanh(y/np.abs(y).max()*g*1.3); return y/np.abs(y).max()*crete
def ecrire(x,f):
    with wave.open('/tmp/e.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/e.wav',*(['-c:a','libvorbis','-q:a','6'] if f.endswith('ogg') else ['-b:a','192k']),f],check=True)
if __name__=='__main__' and not globals().get('TEST'):
    man=json.load(open(R+'sons.json')); L=[passage() for _ in range(3)]
    for i,y in enumerate(L):
        ecrire(fort(y),R+f'sons/hs_zircon_{i}.ogg'); ecrire(fort(passe(y,60,3600)),R+f'sons/hs_zircon_loin_{i}.ogg')
    man['hs_zircon']=[round(len(y)/SR,2) for y in L]; man['hs_zircon_loin']=list(man['hs_zircon']); json.dump(man,open(R+'sons.json','w'))
    # version plus puissante : sifflets devant, plus d'air dans l'aigu, plus de grave
    p=passage(1.7,1.6); t=np.arange(len(p))/SR; e=np.clip((t-.5)/.12,0,1)*np.exp(-np.clip(t-.75,0,None)/.9); p=p+passe(p,5000,15000)*1.6+passe(rng.standard_normal(len(p)),28,75)*e*.9
    bip=lambda n: np.concatenate([np.concatenate([np.sin(2*np.pi*880*T(.09))*.15,np.zeros(int(.12*SR))]) for _ in range(n)]+[np.zeros(int(.5*SR))]); sil=np.zeros(int(.9*SR))
    trio=np.zeros(int(6.6*SR)); 
    for y,o in zip(L,(0,1.05,2.0)): i=int(o*SR); trio[i:i+len(y)]+=y[:len(trio)-i]
    ecrire(np.concatenate([bip(1),fort(L[0]),sil,bip(2),fort(p,2.4),sil,bip(3),fort(trio)]),'/opt/arsenal/fabrication/envoi/Zircon_passage.mp3')
