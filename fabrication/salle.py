import sys,os,random; sys.path.insert(0,'/opt/arsenal/fabrication')
from rendu import *
import plans,plans_tour,rendu
P=plans_tour.tour(); plans.equipe28(P); P.q.update({(x,y,z):c for x,y,z,c in plans.bunker31(P)}); plans.marque(P); plans.PLANS['tour']=P
from rendu import base
rendu.NEUF=True
SA=P.sa
def pose(S,n,x,y,z,props={},t=3.,yaw=0): return joue(S,n,(SA[0]+x,SA[1]+y,SA[2]+z),props,t,yaw)
def ecrans(S,seed=2):
    r=random.Random(seed); Z=13.4
    for x,y,ta in [(0,-13.3,70.),*[(x,-15.15,20.) for x in(-9.45,-6.75,6.75,9.45)]]: pose(S,'ecran_cadre',x,y,Z-.02,{'taille':ta,'face':0.,'num':1.,'cap':2.,'etat':0.})
    def px(x,y,t):
        pr={}
        for k in range(32):
            v=0
            for b in range(8):
                n=k*8+b
                if n>=252: break
                X,Y=n%21,n//21; c=min(6,max(0,int(3.2+2.2*np.sin(X*.33+x)+1.3*np.cos(Y*.8+y)+(2 if Y>7 else -1)))); v+=c*8**b
            if k==31: v+=t*4096
            pr[f'i{k}']=float(v)
        pose(S,'ecran_pix',x,y,Z-.05,pr)
    for i,j in((0,0),(1,0),(0,1),(1,1)): px((1 if i else -1)*2.297,-13.3+(-1 if j else 1)*1.3125,35)
    for x in(-9.45,-6.75,6.75,9.45): px(x,-15.15,20)
    pose(S,'ecran_etat',8.1,-12.25,Z,{'taille':27.,'face':0.,'b0':84.,'b1':60.,'b2':72.,'p0':85.,'p1':85.,'p2':1365.,'p3':5.,'p4':1.,'temps':754.,'cred':123.,'ec':2.,'etat':1.})
    pose(S,'radar_mural',-8.1,-12.25,Z,{'cap':180.,'etat':577.})
    pose(S,'table_tac',0,-18,0,{}); g={f'g{i}':float(sum(r.randint(3,9)*16**k for k in range(6))) for i in range(24)}; pose(S,'holo',0,-17.03,0,g)
    pose(S,'holo_vif',0,-17.03,0,{f'v{i}':float(r.randint(8,55)+64*r.randint(8,55)+4096*r.randint(6,20)+131072*[1,2,3,4,5,6][i%6]) for i in range(12)}|{'v30':float(32+64*32+4096*7+131072*7)})
def photo(S,eye,at,f,size=(1200,680),fov=80,ss=2): return S.photo((SA[0]+eye[0],SA[1]+eye[1],SA[2]+eye[2]),(SA[0]+at[0],SA[1]+at[1],SA[2]+at[2]),f,size,fov,ss)
