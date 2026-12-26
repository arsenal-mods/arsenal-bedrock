# v38 : le Zircon. Deux détonations très fortes : l'onde de choc (sèche, sans grave de feu), puis la charge. Ensuite le ciel gronde à rebours.
import sys; sys.path.insert(0,'/opt/arsenal/fabrication'); sys.argv=['x']
_s=open('/opt/arsenal/fabrication/sons_hyper.py').read(); i=_s.index("add('piquant','Actuel'"); exec(_s[:i])
i=_s.index("SR_=SR"); j=_s.index("P_={",i); exec(_s[i:j])
rng=np.random.default_rng(38)
def onde(p=1.,dur=.011):
    '''onde en N d'un corps de dix mètres : deux fronts à onze millièmes, plus durs qu'une explosion'''
    t=T_(.5); y=np.zeros(len(t)); n=int(dur*SR); y[:n]=np.linspace(1,-1,n); y=nz(y)
    cl=nz(flt(crack,1400,12000)); m=min(len(cl),len(t)); z=np.zeros(len(t)); z[:m]+=cl[:m]; z[n:n+m]+=cl[:len(z)-n][:m]*.8
    return nz(mix((nz(y+.0),1.3),(z,1.),(pitch(W28,.62*p),.95),(basse(105*p,34,.12,.5,4.),1.1)))
def murs(y,l=((.19,.34),(.33,.27),(.52,.2),(.81,.14),(1.27,.09))):
    '''retours sur les façades'''
    d=nz(flt(y,90,2600)); o=np.zeros(len(y)+int(1.6*SR)); o[:len(y)]+=y
    for t,k in l: a=int(t*SR); o[a:a+len(d)]+=d[:len(o)-a]*k
    return o
def recul(d):
    '''après le passage, on entend sa route à l'envers : la déchirure descend et s'éloigne'''
    return nz(dechire(d,3600,380,False))
charge=lambda k=1.: nz(mix((nz(pitch(nz(e1),.68)),1.),(basse(84,21,1.1,3.2,4.8),1.25*k),(pitch(W28,.5),.5)))
sec=lambda y,tau,reste: y*(np.exp(-np.arange(len(y))/SR/tau)*(1-reste)+reste)
def zircon(ecart,ouv=0.,loin=False):
    a=murs(onde()); b=sec(murs(charge()),.3,.1); a=sec(a,.2,.12); ev=[(ouv,a,1.),(ouv+ecart,b,1.05),(ouv+ecart+.12,recul(4.2),.17),(ouv+ecart+.35,roule(6.5),.26)]
    if ouv: ev.insert(0,(0,nz(dechire(ouv,1800,7000))*.8,.5))
    return at_(8.8+ouv+ecart,*ev)
V={'A':('Deux coups serrés, un tiers de seconde',zircon(.34)),'B':('Deux coups détachés, 0,55 s',zircon(.55)),'C':("Déchirure d'une demi-seconde, puis les deux coups",zircon(.36,.5))}
def relief(x,t2):
    t=np.arange(len(x))/SR; e=np.where(t<t2+.1,1.,.2+.8*np.exp(-(t-t2-.1)/.5)); return x*e
N={k:nz(relief(norme(S_(y,.25,1.7,1.6,1.6),.2),d),.96) for (k,(_,y)),d in zip(V.items(),(.34,.55,.86))}
def ecrire(x,f,q='5'):
    with wave.open('/tmp/e.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/e.wav',*(['-c:a','libvorbis','-q:a',q] if f.endswith('ogg') else ['-b:a','192k']),f],check=True)
R='/opt/arsenal/fabrication/'; man=json.load(open(R+'sons.json'))
def pose(n,x,loin=True):
    ecrire(x,R+f'sons/{n}_0.ogg'); man[n]=[round(len(x)/SR,2)]
    if loin: z=nz(np.tanh(nz(flt(x,24,900))*1.15),.92); ecrire(z,R+f'sons/{n}_loin_0.ogg'); man[n+'_loin']=[round(len(z)/SR,2)]
def lit_(n): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',R+f'../v37/sons/{n}_0.ogg','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
vieux=lit_('hs_zircon')[int(.57*SR):]
pose('hs_ras',vieux); pose('hs_zircon',N['A']); json.dump(man,open(R+'sons.json','w'))
sil=np.zeros(int(1.1*SR)); bip=lambda n: np.concatenate([np.concatenate([np.sin(2*np.pi*880*T_(.09))*.18,np.zeros(int(.12*SR))]) for _ in range(n)])
ecrire(np.concatenate([np.concatenate([bip(i+1),np.zeros(int(.5*SR)),N[k][:int(6.5*SR)]*np.minimum(1,(6.5-T_(6.5)[:len(N[k][:int(6.5*SR)])])/1.2),sil]) for i,k in enumerate('ABC')]),'/opt/arsenal/fabrication/envoi/Zircon_trois_sons.mp3')
for k,x in N.items():
    e=np.abs(x); w=int(.02*SR); r=np.array([np.sqrt((x[i:i+w]**2).mean()) for i in range(0,int(1.6*SR),w)]); print(k,V[k][0],'durée',round(len(x)/SR,1),'crête',round(e.max(),2),'pics (s)',[round(i*.02,2) for i in range(1,len(r)-1) if r[i]>.3 and r[i]>=r[i-1] and r[i]>r[i+1]][:6],'énergie 0-1,6 s',' '.join(str(int(v*99)) for v in r[::4]))
