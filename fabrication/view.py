import sys; from anim import *
from PIL import ImageDraw
FQ={'n':((-1,1,-1),(1,1,-1),(1,-1,-1),(-1,-1,-1)),'s':((1,1,1),(-1,1,1),(-1,-1,1),(1,-1,1)),'e':((1,1,-1),(1,1,1),(1,-1,1),(1,-1,-1)),'w':((-1,1,1),(-1,1,-1),(-1,-1,-1),(-1,-1,1)),'u':((-1,1,1),(1,1,1),(1,1,-1),(-1,1,-1)),'d':((-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1))}
SH={'n':.8,'s':.8,'e':.7,'w':.66,'u':1.,'d':.5}
_B={}
def baked(n):
    if n not in _B: _B[n]=bake(n)
    return _B[n]
def visible(n,b,mods):
    if b=='mire': return not mods.get('opt')
    if b[:4] in('opt_','can_','acc_','cha_','rar_'): return mods.get(b[:3])==int(b[4:])
    if b.startswith('feu_'): return {'feu_1':mods.get('opt')==1,'feu_2':mods.get('opt')==2,'feu_3':False}[b]
    return True
def quads(n,tr=None,flash=False,armsv=True,only=None,mods={}):
    """tr : {os:(pos,rot)} dans l'espace arme"""
    groups,at,ex=baked(n); tr=tr or {}; g=W[n]; out=[]
    def ap(q,b,pv):
        if b in tr: p,r=tr[b]; q=(q-pv)@R(*r).T+pv+np.array(p)
        return q
    for nm,M,o,ps in groups:
        if nm!='arme' and not armsv: continue
        for p in ps:
            if only:
                if p['bone'] not in ([only] if isinstance(only,str) else only): continue
            elif not visible(n,p['bone'],mods): continue
            Rp=R(*p['rot'])
            for f,i in p['f'].items():
                q=(np.array(FQ[f],float)*p['s']/2)@Rp.T+p['c']
                if nm!='arme': q=ap(q@M.T+o,nm,o)
                elif p['bone']!='corps': q=ap(q,p['bone'],np.array(g.piv.get(p['bone'],Z),float))
                out.append((ap(q,'corps',np.zeros(3)),at.im[at.uv[i][1]:at.uv[i][1]+at.uv[i][3],at.uv[i][0]:at.uv[i][0]+at.uv[i][2]],SH[f]))
    if flash and not g.simple:
        u=at.uv[ex['flash']]; t=at.im[u[1]:u[1]+u[3],u[0]:u[0]+u[2]]; m=np.array(g.muzzle,float); r=3.6
        out.append((ap(np.array([(-r,r,0),(r,r,0),(r,-r,0),(-r,-r,0)])+m,'corps',np.zeros(3)),t,1.4))
    return out
def draw(qs,view,size,bg=(126,168,210)):
    Wd,H=size; img=np.zeros((H,Wd,3),float)+np.array(bg); zb=np.full((H,Wd),1e9)
    for q,tex,sh in qs:
        P=np.array([view(p) for p in q]); h,w=tex.shape[:2]; UV=np.array([(0,0),(w,0),(w,h),(0,h)],float)
        for tri in ((0,1,2),(0,2,3)):
            a,b,c=P[list(tri)]; ua,ub,uc=UV[list(tri)]
            lo=np.maximum(np.floor(np.min([a,b,c],0)[:2]),0).astype(int); hi=np.minimum(np.ceil(np.max([a,b,c],0)[:2]),[Wd-1,H-1]).astype(int)
            if (hi<lo).any(): continue
            xs,ys=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); X,Y=xs+.5,ys+.5
            den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(den)<1e-9: continue
            l1=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den; l2=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den; l3=1-l1-l2
            iz=l1/a[2]+l2/b[2]+l3/c[2]; d=1/np.where(iz==0,1e-9,iz); m=(l1>=-1e-6)&(l2>=-1e-6)&(l3>=-1e-6)&(d<zb[ys,xs]-1e-3)
            if not m.any(): continue
            U=((l1*ua[0]/a[2]+l2*ub[0]/b[2]+l3*uc[0]/c[2])*d)[m]; V=((l1*ua[1]/a[2]+l2*ub[1]/b[2]+l3*uc[1]/c[2])*d)[m]
            t=tex[np.clip(V.astype(int),0,h-1),np.clip(U.astype(int),0,w-1)]; k=t[:,3]>0
            yy,xx=ys[m][k],xs[m][k]; zb[yy,xx]=d[m][k]; img[yy,xx]=np.clip(t[k,:3]*sh,0,255)
    return Image.fromarray(img.astype(np.uint8))
def near(q,zmin,wt):
    return q
def fp(n,ads=0,tr=None,flash=False,size=(480,270),label=None,mods={}):
    c0,D0,s=place(n,False); c1,D1,_=place(n,True); cam=c0+(c1-c0)*ads-np.array([0,(W[n].opt[mods['opt']]-W[n].sight)*s*ads if mods.get('opt') else 0,0]); D=D0 if ads<.5 else D1
    qs=[(cam+(q*s)@D.T,t,h) for q,t,h in quads(n,tr,flash,mods=mods)]; f=size[1]/2/np.tan(np.radians(35)); out=[]
    for q,t,h in qs:                       # découpe grossière au plan proche
        z=q[:,2]
        if (z<.6).all(): continue
        if (z<.6).any():
            q=q.copy(); 
            for i in range(4):
                if q[i,2]<.6:
                    for j in ((i+1)%4,(i-1)%4):
                        if qs is not None and z[j]>=.6: k=(.6-z[i])/(z[j]-z[i]); q[i]=q[i]+(q[j]-q[i])*k; break
                    q[i,2]=max(q[i,2],.6)
        out.append((q,t,h))
    im=draw(out,lambda p:(size[0]/2-(p[0]-EYE[0])/p[2]*f,size[1]/2-(p[1]-EYE[1])/p[2]*f,p[2]),size)
    d=ImageDraw.Draw(im); x,y=size[0]//2,size[1]//2; d.line([x-5,y,x+5,y],fill=(255,255,255)); d.line([x,y-5,x,y+5],fill=(255,255,255)); d.text((6,4),label or n,fill=(0,0,0)); return im
def item(n,size=64,ss=6,angle=None,bg=None,only=None,mods={},vue=None):
    qs=quads(n,armsv=False,only=only,mods=mods); P=np.concatenate([q for q,_,_ in qs]); simple=W[n].simple
    a=np.radians(35 if angle is None and not simple else (angle or 0)); Y=R(0,0,0) if not simple else R(-30 if n=='c4' else -10,(-32 if n.startswith('port_') else 32),0)
    def pr(p): v=Y@p; v=R(vue[0],0,0)@R(0,vue[1],0)@p if vue else v; u,w=((-v[2],v[1]) if not simple else (v[0],v[1])); return u*np.cos(a)-w*np.sin(a),u*np.sin(a)+w*np.cos(a),(100-v[0] if not simple else 100-v[2]*-1)
    q=np.array([pr(p) for p in P]); S=size*ss; k=S*.94/max(np.ptp(q[:,0]),np.ptp(q[:,1])); cx,cy=(q[:,0].max()+q[:,0].min())/2,(q[:,1].max()+q[:,1].min())/2
    v=lambda p:(lambda t:(S/2+(t[0]-cx)*k,S/2-(t[1]-cy)*k,t[2]))(pr(p))
    im=np.array(draw([(q_,t,min(1.15,h*1.35)) for q_,t,h in qs],v,(S,S),(1,254,1)).convert('RGBA')); m=(im[:,:,:3]==(1,254,1)).all(2); im[m]=0
    f=im.astype(float); al=f[...,3:]/255; f[...,:3]*=al; f=f.reshape(size,ss,size,ss,4).mean((1,3)); A=f[...,3:]/255; rgb=np.where(A>0,f[...,:3]/np.maximum(A,1e-6),0); al=(A[...,0]>.42)
    o=al.copy(); o[1:]|=al[:-1]; o[:-1]|=al[1:]; o[:,1:]|=al[:,:-1]; o[:,:-1]|=al[:,1:]; r=np.zeros((size,size,4),np.uint8); r[o]=(14,14,18,255); r[al]=np.dstack([rgb,np.full((size,size),255)])[al].astype(np.uint8); return Image.fromarray(r)
def sheet(ims,c):
    w,h=ims[0].size; s=Image.new('RGB',(w*c,h*((len(ims)+c-1)//c)),(44,48,56))
    for i,im in enumerate(ims): s.paste(im,(i%c*w,i//c*h),im if im.mode=='RGBA' else None)
    return s
GUNS=[n for n in W if not W[n].simple]
if __name__=='__main__':
    sheet([fp(n,size=(400,225)) for n in GUNS],3).save('fp.png'); sheet([item(n).resize((192,192),0) for n in W if not n.startswith('vol_') and n!='etabli'],7).save('items.png')
