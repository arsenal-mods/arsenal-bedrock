"""Relit les fichiers livrés (géométrie, textures, animations) et les affiche avec la convention de Bedrock."""
import json; from view import *
RP='out/Arsenal_RP/'; TF={'north':'n','south':'s','east':'e','west':'w','up':'u','down':'d'}
m=lambda v:np.array([-v[0],v[1],v[2]],float)
def num(c,t):
    if isinstance(c,dict):
        ks=sorted((float(k),v) for k,v in c.items()); return Track(*[(k,[float(x) for x in v]) for k,v in ks])(t) if len(ks)>1 else np.array(ks[0][1],float)
    if isinstance(c,(int,float)): return np.array([c]*3,float)
    return np.array(c,float)
def load(n,anims,t=0,fpv=True):
    g=json.load(open(f'{RP}models/entity/{n}.geo.json'))['minecraft:geometry'][0]; tex=np.array(Image.open(f'{RP}textures/entity/arsenal/{n}.png').convert('RGBA')); B={b['name']:b for b in g['bones']}
    A=json.load(open(f'{RP}animations/arme_{n}.json'))['animations']; tr={}
    for a in anims:
        for b,ch in A[f'animation.arsenal.{n}.{a}']['bones'].items():
            q=tr.setdefault(b,[np.zeros(3),np.zeros(3),1.]); 
            if 'position' in ch: q[0]=q[0]+num(ch['position'],t)
            if 'rotation' in ch: q[1]=q[1]+num(ch['rotation'],t)
            if 'scale' in ch: q[2]*=ch['scale']
    out=[]
    for b in g['bones']:
        if b['name'] in('flash','lunette') or b['name'][:4] in('opt_','can_','acc_','cha_','rar_','feu_') or ('tp' in anims and b['name'].startswith('bras')): continue
        for c in b.get('cubes',[]):
            o,s=np.array(c['origin']),np.array(c['size']); ctr=m(o+s/2)
            for f,u in c['uv'].items():
                q=np.array(FQ[TF[f]],float)*s/2+ctr
                if 'rotation' in c: pv=m(c['pivot']); q=(q-pv)@Rf(c['rotation']).T+pv
                k=b
                while k:
                    pv=m(k['pivot']); p,r,sc=tr.get(k['name'],(np.zeros(3),np.zeros(3),1.)); r0=np.array(k.get('rotation',[0,0,0]),float)
                    q=((q-pv)*sc)@Rf(r0+r).T+pv+m(p); k=B.get(k.get('parent'))
                x,y=u['uv']; w,h=u['uv_size']; out.append((q+OFF,tex[int(y):int(np.ceil(y+h)),int(x):int(np.ceil(x+w))],SH[TF[f]]))
    return out
def show(n,anims,t=0,size=(400,225)):
    qs=[((q-PA)@ARM.T+PA+ARMPOS,tx,s) for q,tx,s in load(n,anims,t)]; qs=[(np.column_stack([q[:,0],q[:,1],np.maximum(q[:,2],.6)]),tx,s) for q,tx,s in qs if (q[:,2]>.6).any()]; f=size[1]/2/np.tan(np.radians(35))
    im=draw(qs,lambda p:(size[0]/2-(p[0]-EYE[0])/p[2]*f,size[1]/2-(p[1]-EYE[1])/p[2]*f,p[2]),size); ImageDraw.Draw(im).text((5,3),f'{n} {"+".join(anims)} {t}',fill=(0,0,0)); return im
def tp(n,yaw,size=(300,300)):
    """personnage complet, bras posés, arme lue depuis les fichiers"""
    po=pose(n); Rr=Rf(po['right']); qs=[]; sk=lambda mat,w,h,r=np.random.default_rng(3):paint(mat,max(w,4),max(h,4),'n',r)
    def bx(lo,hi,mat,M=np.eye(3),pv=np.zeros(3),sh=0):
        lo,hi=np.array(lo,float),np.array(hi,float)
        for f in 'nsewud': qs.append(((np.array(FQ[f],float)*(hi-lo)/2+(lo+hi)/2-pv)@M.T+pv+sh,sk(mat,24,24),SH[f]))
    bx((-4,12,-2),(4,24,2),'manche'); bx((-4,24,-4),(4,32,4),'c4'); bx((-4,28,-4.2),(4,32.3,4.2),'olive'); bx((-3.9,0,-2),(-.1,12,2),'polymere'); bx((.1,0,-2),(3.9,12,2),'polymere'); bx((4,12,-2),(8,24,2),'manche',Rr,RS)
    l=po['left']; bx((-8,12,-2),(-4,24,2),'manche',Rf(l[0]) if l else np.eye(3),LS,l[1] if l else 0)
    for q,tx,s in load(n,['tp']): qs.append(((q-RS)@Rr.T+RS,tx,s))
    Y=R(0,yaw,0); v=lambda q:(lambda w:(size[0]/2+w[0]/(70+w[2])*520,size[1]/2-w[1]/(70+w[2])*520,70+w[2]))(Y@(q-np.array([0,18,0])))
    return draw(qs,v,size)
if __name__=='__main__':
    sheet([show('fusil_assaut',['hanche','taille']),show('fusil_assaut',['visee','taille']),show('fusil_assaut',['hanche','taille','recharge'],1.2),show('minigun',['hanche','taille']),show('grenade',['hanche','taille']),show('c4',['hanche','taille']),show('pistolet',['hanche','taille','recharge'],.65),show('sniper',['hanche','taille','cycle'],.7),show('detonateur',['hanche','taille'])],3).save('chk.png')
    sheet([tp(n,y) for n,y in (('fusil_assaut',145),('fusil_assaut',90),('minigun',130),('lance_roquettes',125),('pistolet',110),('sniper',145),('mitrailleuse',60),('grenade',140))],4).save('tp.png')
