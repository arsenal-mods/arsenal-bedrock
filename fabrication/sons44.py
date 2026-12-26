# v44 : sons de l'artillerie, entièrement fabriqués (aucun enregistrement repris)
import json,sys,numpy as np
TEST=1; exec(open('/opt/arsenal/fabrication/sons39.py').read().split("if __name__=='__main__'")[0].replace("ref=lire('/tmp/tk/a.wav')","ref=None"))
rng=np.random.default_rng(44); OUT={}
def bb(d): return rng.standard_normal(int(d*SR))
def env(d,a,t): x=T(d); return np.clip(x/a,0,1)*np.exp(-np.clip(x-a,0,None)/t)
def pose(y,x,t,g=1.):
    i=int(t*SR); n=min(len(x),len(y)-i)
    if n>0: y[i:i+n]+=x[:n]*g
def boum(f0,f1,d,t,g=1.): x=T(d); f=f1+(f0-f1)*np.exp(-x/.045); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/t)*np.clip(x/.0015,0,1)*g
def echo(y,L,lp=1500):
    o=y.copy()
    for t,g in L: pose(o,passe(y,40,lp),t,g)
    return o
def coup(cal,d=3.2):
    '''départ : claquement sec, onde de choc, masse grave qui dépend du calibre, puis le roulement renvoyé par le relief'''
    y=np.zeros(int(d*SR)); k=cal/155.; q=k**.5
    c=bb(.05)*env(.05,.0004,.006); pose(y,passe(c,900,14000),0,2.6)
    p=np.concatenate([np.linspace(1,-.7,int(.006*q*SR)),np.linspace(-.7,0,int(.012*q*SR))]); pose(y,p,0,2.4)
    pose(y,boum(150/q,34/q,1.4,.24*q),.001,2.3); pose(y,passe(bb(.9)*env(.9,.002,.11*q),60,1700/q),.002,2.9); pose(y,passe(bb(1.6)*env(1.6,.03,.36*q),35,420/q),.02,2.6)
    z=passe(bb(d-.1)*env(d-.1,.25,.75*q),40,260)*(1+.5*np.sin(2*np.pi*T(d-.1)*3.1)); pose(y,z,.1,.9)
    return echo(y,[(.19,.22),(.41,.16),(.78,.10)],900)
def loin(y,d=4.2):
    o=np.zeros(int(d*SR)); pose(o,passe(y,32,330),0); x=passe(bb(d)*env(d,.12,1.05),34,190)*(1+.6*np.sin(2*np.pi*T(d)*2.3+1)); o+=x*.5*np.abs(o).max(); return o
def metal(fs,d,t,g=1.): x=T(d); return sum(np.sin(2*np.pi*f*x+rng.random()*6)*np.exp(-x/(t*rng.uniform(.5,1.2)))*a for f,a in fs)*np.clip(x/.0008,0,1)*g
def choc(k=1.,d=.5): return metal([(210*k,1),(343*k,.8),(521*k,.7),(877*k,.5),(1430*k,.35),(2310*k,.2)],d,.09)+passe(bb(d)*env(d,.0006,.018),300,6000)*1.3+boum(120,55,d,.05)*1.4
def bouche(d,f,Q,lent): # sifflement d'air : bruit filtré autour d'une hauteur qui bouge
    n=int(d*SR); x=bb(d); y=np.zeros(n); w=1024; h=256; W=np.hanning(w); F=np.fft.rfftfreq(w,1/SR)
    for i in range(0,n-w,h):
        c=f(i/SR); y[i:i+w]+=np.fft.irfft(np.fft.rfft(x[i:i+w]*W)*np.exp(-((F-c)/(c*Q))**2),w)*W
    return y
def roquette(d,grave,cri,att=.03,tenue=.5,dep=.0):
    '''moteur de roquette : arrachement, jet de gaz, éloignement'''
    x=T(d); e=np.clip(x/att,0,1)*np.exp(-np.clip(x-tenue,0,None)/(d*.22)); j=passe(bb(d),70,900)*1.5+passe(bb(d),900,5200)*cri*np.exp(-x/(d*.35)); cr=np.sign(bb(d))*np.maximum(0,np.abs(bb(d))-2.2); y=(j+passe(cr,300,4000)*2.2)*e*(1+.18*passe(bb(d),2,38)/.03*.02)
    y+=boum(110,grave,d,.35)*1.6; s=bouche(d,lambda t:2600*np.exp(-t*1.5)+500,.16,0); y+=s/np.abs(s).max()*1.2*cri*e; pose(y,passe(bb(.08)*env(.08,.0005,.01),600,9000),0,2.2); return y
def orgue():
    '''Katioucha : un hurlement par roquette, chacune un peu décalée en hauteur ; le son glisse vers le bas en s'éloignant'''
    d=2.3; b=rng.uniform(.93,1.07); f=lambda t:(420+760*np.exp(-((t-.30)/.34)**2)+240*np.exp(-t/.8))*b; s=bouche(d,f,.045,0); s2=bouche(d,lambda t:f(t)*2.02,.05,0); x=T(d); e=np.clip(x/.09,0,1)*np.exp(-np.clip(x-.75,0,None)/.42); y=(s/np.abs(s).max()*1.7+s2/np.abs(s2).max()*.75)*e; y+=passe(bb(d),90,1500)*.42*e+boum(130,48,d,.2)*1.1; return y
def sifflet(d=2.1,f0=2100,f1=620):
    '''obus qui arrive : le sifflement descend et gonfle, puis se coupe net'''
    x=T(d); f=lambda t:f1+(f0-f1)*(1-(t/d))**1.25; s=bouche(d,f,.035,0); s2=bouche(d,lambda t:f(t)*1.52,.06,0); e=(x/d)**2.1*np.clip((d-x)/.02,0,1); return (s/np.abs(s).max()+.45*s2/np.abs(s2).max()+passe(bb(d),200,1600)*.12)*e
def verin(d,f=180,mont=1.18):
    x=T(d); p=f*(1+(mont-1)*x/d); w=2*np.pi*np.cumsum(p)/SR; y=(np.sin(w)+.55*np.sin(2*w+.4)+.3*np.sin(3*w)+.22*np.sin(5*w))*.34+passe(bb(d),500,3800)*.15; return y*np.clip(x/.08,0,1)*np.clip((d-x)/.1,0,1)
def diesel(d,rpm,mont=0.):
    x=T(d); f=rpm/60*3*(1+mont*np.sin(np.pi*np.clip(x/d,0,1))); ph=np.cumsum(f)/SR; pu=np.mod(ph,1); y=np.exp(-pu*7)*np.sin(2*np.pi*pu*2.2)*1.6; y=y*(1+.16*np.sin(2*np.pi*ph/3))+passe(bb(d),120,900)*.32*(np.exp(-pu*4)+.3)+passe(bb(d),1500,5000)*.05; return passe(y,38,2600)*np.clip(x/.25,0,1)*np.clip((d-x)/.4,0,1)
def met(n,L): OUT[n]=L
met('art_petit',[fort(coup(66,2.4),2.4) for _ in range(2)]); met('art_moyen',[fort(coup(118,2.8),2.6) for _ in range(2)]); met('art_gros',[fort(coup(155,3.3),3.0) for _ in range(3)]); met('art_enorme',[fort(coup(230,4.),3.3) for _ in range(2)]); met('art_geant',[fort(coup(420,5.),3.6)])
met('art_loin',[fort(loin(coup(155)),1.8) for _ in range(2)]); met('art_loin_gros',[fort(loin(coup(330,4.),5.),2.)])
met('art_roquette',[fort(roquette(1.9,46,1.05,.02,.28),2.2) for _ in range(3)]); met('art_roquette_lourde',[fort(roquette(3.4,34,.75,.04,.9),2.8) for _ in range(2)]); met('art_roquette_loin',[fort(passe(roquette(3.,38,.3,.1,.8),35,420),1.8)]); met('art_orgue',[fort(orgue(),1.7) for _ in range(4)]); met('art_orgue_loin',[fort(passe(orgue(),180,1500),1.5)])
met('art_sifflet',[fort(sifflet(),1.3,.9),fort(sifflet(1.7,2500,700),1.3,.9),fort(sifflet(2.4,1700,480),1.3,.9)])
def culasse():
    y=np.zeros(int(2.3*SR)); pose(y,choc(1.1,.4),.0,.8); pose(y,passe(bb(.5)*env(.5,.02,.14),400,5000),.05,.5); pose(y,verin(.55,240,1.3),.42,.55); g=passe(bb(.42),250,2600)*np.linspace(.2,1,int(.42*SR)); pose(y,g,1.0,.5); pose(y,choc(.62,.6),1.42,1.25); pose(y,choc(1.25,.45),1.92,1.05); return y
met('art_culasse',[fort(culasse(),1.7) for _ in range(2)])
def culasse_main():
    y=np.zeros(int(1.1*SR)); pose(y,choc(1.9,.3),0,.7); pose(y,metal([(1180,1),(1760,.7),(2630,.5),(3900,.3)],.6,.16),.16,.5); pose(y,choc(1.5,.3),.52,.9); return y
met('art_culasse_main',[fort(culasse_main(),1.6) for _ in range(2)])
def deploie():
    y=np.zeros(int(2.6*SR)); pose(y,choc(1.3,.3),0,.5); pose(y,verin(1.7,120,1.35),.12,.9); pose(y,choc(.42,.8),1.86,1.7); pose(y,passe(bb(.6)*env(.6,.003,.1),80,900),1.87,1.3); pose(y,passe(bb(.5)*env(.5,.03,.16),1500,8000),2.05,.35); return y
met('art_deploie',[fort(deploie(),1.8)]); met('art_replie',[fort(np.concatenate([verin(1.5,170,.72)*.8,choc(.7,.6)]),1.6)]); met('art_tourelle',[fort(verin(1.0,260,1.02),1.3,.8)]); met('art_moteur',[fort(diesel(2.,900,.5),1.7,.9)])
def fusee():
    y=np.zeros(int(1.6*SR)); pose(y,choc(2.2,.2),0,.6); s=bouche(1.5,lambda t:3200-900*t,.3,0); pose(y,s/np.abs(s).max()*env(1.5,.05,.5),.05,.8); return y
met('art_eclairant',[fort(fusee(),1.4,.8)])
def dechire():
    y=np.zeros(int(1.4*SR)); 
    for i in range(16): pose(y,passe(bb(.05)*env(.05,.001,.009),900,8000),.02+i*.021+rng.random()*.01,rng.uniform(.4,1)); 
    pose(y,metal([(640,1),(930,.7),(1490,.4)],1.,.25),.03,.35); return y
met('filet_dechire',[fort(dechire(),1.5) for _ in range(2)])
def treuil():
    x=T(1.3); y=verin(1.3,330,1.1)*.5
    for t in np.arange(.05,1.15,.075): pose(y,passe(bb(.03)*env(.03,.0006,.005),1500,7000),t,.55)
    pose(y,choc(1.6,.25),1.05,.5); return y
met('filet_treuil',[fort(treuil(),1.4,.8)])
man=json.load(open(R+'sons.json')); dur=0
for n,L in OUT.items():
    for i,y in enumerate(L): y=np.asarray(y); y[-400:]*=np.linspace(1,0,400); ecrire(y,R+f'sons/{n}_{i}.ogg')
    man[n]=[round(len(y)/SR,2) for y in L]
json.dump(man,open(R+'sons.json','w')); json.dump({n:len(L) for n,L in OUT.items()},open(R+'sons44.json','w'))
# extrait à écouter, dans l'ordre
sil=lambda t:np.zeros(int(t*SR)); g=lambda n,i=0:OUT[n][i%len(OUT[n])]
def salve(n,k,p,q=.6): y=np.zeros(int((k*p+3.4)*SR)); [pose(y,g(n,i),i*p*rng.uniform(.93,1.07),q) for i in range(k)]; return y/max(1,np.abs(y).max()/.95)
M=[g('art_deploie'),sil(.4),g('art_petit'),sil(.4),g('art_moyen'),sil(.4),g('art_gros'),sil(.3),g('art_culasse'),g('art_gros',1),sil(.5),g('art_enorme'),sil(.5),g('art_geant'),sil(.5),g('art_loin'),sil(.4),g('art_sifflet'),sil(.7),salve('art_roquette',14,.30),sil(.4),salve('art_orgue',12,.36,.7),sil(.4),salve('art_roquette_lourde',3,1.),sil(.4),g('filet_treuil'),sil(.3),g('filet_dechire')]
ecrire(np.concatenate(M),'/opt/arsenal/fabrication/envoi/Artillerie_sons.mp3'); print({n:len(L) for n,L in OUT.items()},round(sum(map(len,M))/SR,1),'s')
