import sys,time; t0=time.time(); sys.path.insert(0,'/opt/arsenal/fabrication'); sys.argv=['x']
from audio import *
C={}
def add(c,n,d,y,ref=False): C.setdefault(c,[]).append((n,d,y,ref))
S_=lambda y,k=.45,g=2.,ex=2.,h=1.8: fin(nz(espace(clip2(nz(y),g),k,ex,h)),.9)
W28=nz(cut('W_28',.72,.3))
def bang(p=1.,g=.045):   # double coup de l'onde de choc : deux claquements collés, sans feu
    a=nz(mix((pitch(W28,.42*p),1.),(basse(90*p,30,.18,.9,4.),.9),(flt(crack,900,9000),.5))); y=np.zeros(int(1.2*SR)); 
    for o,k in((0,1.),(g,.85)): i=int(o*SR); m=min(len(a),len(y)-i); y[i:i+m]+=a[:m]*k
    return nz(y)
def dechire(d,f0,f1,mont=True,sec=0):   # l'air arraché : souffle à bandes serrées, haché et saturé
    t=T_(d); n=N_(t); k=t/d; e=k**2.6 if mont else np.exp(-t/(d*.33)); r=np.abs(nz(flt(N_(t),18,70)))**.7
    lo=nz(flt(n,60,420)); hi=nz(flt(n,900,7000)); w=k if mont else np.exp(-t/(d*.2)); y=lo*(1-.4*w)+hi*w*.9*(.35+.65*r)+siffle_(d,f0,f1,1.6)*.55*(w**.8)
    return nz(np.tanh(nz(y)*2.6)*e)
def roule(d): # grondement qui revient de l'horizon
    t=T_(d); return nz(nz(flt(N_(t),24,190))*np.minimum(1,t*2.5)*np.exp(-t/(d*.32))*(.6+.4*nz(flt(N_(t),.4,2.5)))+pad_(TON,len(t))*np.exp(-t/(d*.5))*.6)
ex=nz(pitch(nz(e1),.75))
add('piquant','Actuel','le missile hypersonique déjà dans le mod',at_(4.6,(0,nz(OUT['hypersonique'][0]),.8),(1.38,nz(OUT['explosion'][0]),1.)),True)
add('piquant','Réaliste : le bruit arrive après','silence, impact, double claquement, puis le ciel qui se déchire à rebours',S_(at_(8.5,(.5,W28,.7),(.5,ex,1.),(.5,basse(110,24,.7,2.4,4.6),1.),(1.15,bang(),.95),(1.35,dechire(4.5,700,3200,False),.75),(1.5,roule(6.5),.8))))
add('piquant','Cinéma : on l’entend plonger','déchirure qui monte en une seconde et demie, coupure, choc énorme',S_(at_(8.,(0,dechire(1.7,900,5200),.8),(1.74,W28,.8),(1.76,ex,1.),(1.76,basse(130,22,1.,3.2,5.),1.2),(1.76,BB,.8),(2.1,roule(5.5),.6)),.55,2.4))
add('ras','Réaliste : ras du sol','rien, puis un claquement de fouet énorme au passage et la traînée qui s’éloigne',S_(at_(7.5,(.6,bang(1.25,.03),1.),(.62,dechire(5.,4200,500,False),1.),(.8,roule(5.5),.6)),.5,2.2))
add('ras','Hurlement de moteur','même passage, avec un moteur aigu et rauque qui baisse de ton',S_(at_(7.,(0,dechire(1.1,2400,3800),.4),(1.1,bang(1.1,.035),1.),(1.1,nz(flt(dechire(3.8,3600,420,False)+.7*crack_(T_(3.8),300)*np.exp(-T_(3.8)/1.1),80,8000)),1.),(1.3,roule(5.),.5)),.4,2.4))
def salve(forts,feu):
    ev=[]
    for i in range(6):
        a=.3+i*.92+rng.uniform(-.1,.1)
        for j in range(6): b=a+j*rng.uniform(.025,.05); ev+=[(b,pitch(W28,rng.uniform(.4,.62)),.55),(b,clonk('N_12',.5,1.15,rng.uniform(.4,.5),70+9*j,1.,.35,.9)[:int(1.2*SR)],.28)]
        ev+=[(a,basse(95,24,.5,1.7,4.5),forts),(a+.02,pitch(nz(e2),.7)[:int(1.8*SR)],feu)]
    return at_(11.5,*ev,(1.,roule(9.5),.75))
add('pluie','Réaliste : six vagues d’acier','six chocs lourds et secs, presque sans explosion, le tonnerre roule derrière',S_(salve(1.,.25),.5,1.9,2.2,2.))
add('pluie','Apocalypse','même rythme, chaque vague précédée d’une déchirure, sol qui tremble',S_(at_(11.8,*[(i*.92,dechire(.42,1400,6000),.45) for i in range(6)],(.1,salve(1.3,.7),1.4)),.7,2.5,2.2,2.))
def depart(d2):
    d=8.5; t=T_(d); x=nz(OUT['missile_depart'][0]); y=pad_(x,len(t))*np.where(t<d2,1,.5); u=np.clip(t-d2,0,None); on=(t>d2)*1.; b=nz(flt(N_(t),30,240))*np.exp(-u/1.6)*on+craq_(t,520,9000)*np.exp(-u/1.1)*on*.8; return at_(d,(0,nz(y),.8),(d2,bang(1.,.05),1.),(0,nz(b),.95))
add('depart','Deux étages','décollage lourd, puis second allumage : bang et accélération brutale',S_(depart(2.1),.45,2.1))
add('depart','Fouet immédiat','le bang arrive presque tout de suite, le missile a déjà disparu',S_(at_(6.5,(0,W28,.8),(0,basse(120,28,.5,1.6,4.6),1.),(.02,dechire(3.4,3800,300,False),1.),(.55,bang(1.05,.04),1.),(.8,roule(5.),.6)),.45,2.3))

SR_=SR
def norme(y,c=.21):
    y=nz(np.asarray(y)-np.mean(y)); y=y[:np.nonzero(np.abs(y)>.003)[0][-1]+1].copy(); y[-300:]*=np.linspace(1,0,300); w=int(.4*SR); e=np.convolve(flt(y,120)**2,np.ones(w)/w,'same'); return nz(np.tanh(y*min(.98/np.abs(y).max(),1.6*c/np.sqrt(e.max()))*1.15),.96)
P_={'hs_depart':norme(C['depart'][0][2]),'hs_fouet':norme(C['depart'][1][2]),'hs_dague':norme(C['piquant'][1][2][int(.49*SR):]),'hs_zircon':norme(C['ras'][1][2]),'hs_noisetier':norme(C['pluie'][1][2])}
man=json.load(open('/opt/arsenal/fabrication/sons.json'))
for n,y in list(P_.items()):
    for m_,x in((n,y),(n+'_loin',nz(np.tanh(nz(flt(y,24,620))*1.6),.92))):
        with wave.open('/tmp/e.wav','wb') as q: q.setnchannels(1); q.setsampwidth(2); q.setframerate(SR); q.writeframes((x*32767).astype(np.int16).tobytes())
        subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/e.wav','-c:a','libvorbis','-q:a','5',f'/opt/arsenal/fabrication/sons/{m_}_0.ogg'],check=True); man[m_]=[round(len(x)/SR,2)]; print(m_,man[m_])
def mecanique(nom,y): 
    x=nz(y,.9); 
    with wave.open('/tmp/e.wav','wb') as q: q.setnchannels(1); q.setsampwidth(2); q.setframerate(SR); q.writeframes((x*32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/e.wav','-c:a','libvorbis','-q:a','5',f'/opt/arsenal/fabrication/sons/{nom}_0.ogg'],check=True); man[nom]=[round(len(x)/SR,2)]
mecanique('trappe',fin(nz(espace(clip2(nz(at_(2.2,(0,CL[0],.7),(.08,moteur(.95,48,80),.7),(.1,HP(0,1.1,.7),.4),(1.02,CL[3],1.2),(1.1,pschitt(.7),.4))),1.8),.3,1.,.8))))
mecanique('monte_charge',fin(nz(espace(clip2(nz(at_(2.9,(0,CL[1],.6),(.05,moteur(1.6,42,96),.9),(.1,HP(0,1.6,.6),.45),(.3,grince(1.,130,200),.1),(1.72,CL[3],1.3),(1.74,CL[2],.7),(1.9,pschitt(.8),.35))),1.9),.3,1.,.9))))
json.dump(man,open('/opt/arsenal/fabrication/sons.json','w')); print('fin')
