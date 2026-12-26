# faces invisibles : une face entièrement noyée dans d'autres pièces du même os n'est jamais vue. On la retire (moins à dessiner).
import json,glob,math,numpy as np
def rot(r):   # même convention que rendu.py
    x,y,z=np.radians([-r[0],r[1],-r[2]]); cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
N={'north':(2,-1),'south':(2,1),'east':(0,1),'west':(0,-1),'up':(1,1),'down':(1,-1)}
def opaque(c,im,k):
    '''pièce pleine : aucun pixel transparent sur ses faces'''
    if im is None: return True
    for u in c['uv'].values():
        x,y=u['uv']; w,h=u['uv_size']; a=im[int(max(0,min(y,y+h))*k+.02):int(math.ceil(max(y,y+h)*k-.02)),int(max(0,min(x,x+w))*k+.02):int(math.ceil(max(x,x+w)*k-.02))]
        if a.size and a.min()<1: return False
    return True
def nettoie(bones,im=None,k=1.,n=9):
    tot=ret=0
    for b in bones:
        C=b.get('cubes') or []
        if len(C)<2 and not C: continue
        O=np.array([c['origin'] for c in C],float); S=np.array([c['size'] for c in C],float); I=np.array([c.get('inflate',0) for c in C],float); O=O-I[:,None]; S=S+2*I[:,None]
        R=np.array([rot(c.get('rotation',(0,0,0))) for c in C]); P=np.array([c.get('pivot',(0,0,0)) for c in C],float); plein=np.array([min(s)>.02 and isinstance(c.get('uv'),dict) and opaque(c,im,k) for s,c in zip(S,C)])
        for i,c in enumerate(C):
            if not isinstance(c.get('uv'),dict): continue
            for f in list(c['uv']):
                tot+=1; ax,sg=N[f]; u,v=[k for k in(0,1,2) if k!=ax]; g=np.linspace(.012,.988,n); A,B=np.meshgrid(g,g); q=np.zeros((n*n,3)); q[:,u]=O[i,u]+A.ravel()*S[i,u]; q[:,v]=O[i,v]+B.ravel()*S[i,v]; q[:,ax]=O[i,ax]+(S[i,ax] if sg>0 else 0)+sg*.004
                w=(q-P[i])@R[i].T+P[i]; ok=np.zeros(n*n,bool)
                for j in range(len(C)):
                    if j==i or not plein[j] or ok.all(): continue
                    l=(w-P[j])@R[j]+P[j]; ok|=((l>O[j]+.001)&(l<O[j]+S[j]-.001)).all(1)
                if ok.all(): del c['uv'][f]; ret+=1
        b['cubes']=[c for c in C if not isinstance(c.get('uv'),dict) or c['uv']]
    return tot,ret
if __name__=='__main__':
    T=[0,0]; L=[]
    for f in sorted(glob.glob('/opt/arsenal/fabrication/out/Arsenal_RP/models/*/*.geo.json')):
        for g in json.load(open(f))['minecraft:geometry']:
            t,r=nettoie(g['bones']); T[0]+=t; T[1]+=r; L.append((r,t,f.split('/')[-1][:-9]))
    print(T); print(sorted(L,reverse=True)[:14])
