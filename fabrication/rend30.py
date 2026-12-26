# rendu logiciel simple : cubes texturés, orthographique, tampon de profondeur
import json,math,sys,os,numpy as np
from PIL import Image,ImageDraw
RP='/opt/arsenal/fabrication/out/Arsenal_RP/'
def rot(rx,ry,rz):
    a,b,c=np.radians([rx,ry,rz]); X=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); Y=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]]); Z=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]]); return Z@Y@X
F={'north':((1,1,-1),(-1,1,-1),(1,-1,-1),.8),'south':((-1,1,1),(1,1,1),(-1,-1,1),.8),'east':((1,1,1),(1,1,-1),(1,-1,1),.62),'west':((-1,1,-1),(-1,1,1),(-1,-1,-1),.62),'up':((-1,1,-1),(1,1,-1),(-1,1,1),1),'down':((-1,-1,1),(1,-1,1),(-1,-1,-1),.45)}
def rendre(path,tex,yaw=35,pitch=25,size=420,sans=(),dec={}):
    g=json.load(open(path))['minecraft:geometry'][0]; tw,th=g['description']['texture_width'],g['description']['texture_height']
    T=tex if isinstance(tex,dict) else {'*':tex}; TT={k:np.array(Image.open(v).convert('RGBA')).astype(float) for k,v in T.items()}
    Q=[]
    for b in g['bones']:
        if b['name'] in sans: continue
        d=np.array(dec.get(b['name'],[0,0,0]),float)
        for c in b.get('cubes',[]):
            o=np.array(c['origin'],float)+d; s=np.array(c['size'],float); inf=c.get('inflate',0); m=o+s/2; s=s+2*inf; M=np.eye(3); pv=m
            if c.get('rotation'): r=c['rotation']; M=rot(r[0],r[1],r[2]); pv=np.array(c.get('pivot',[0,0,0]),float)+d
            uv=c['uv']
            if isinstance(uv,list):
                x,y=uv; w,h,p=[math.floor(k) for k in c['size']]; uv={'east':{'uv':[x,y+p],'uv_size':[p,h]},'north':{'uv':[x+p,y+p],'uv_size':[w,h]},'west':{'uv':[x+p+w,y+p],'uv_size':[p,h]},'south':{'uv':[x+2*p+w,y+p],'uv_size':[w,h]},'up':{'uv':[x+p,y],'uv_size':[w,p]},'down':{'uv':[x+p+w,y],'uv_size':[w,p]}}
            for f,q in uv.items():
                A=[(np.array(k)*s/2+m-pv)@M.T+pv for k in F[f][:3]]; mat=q.get('material_instance','*'); Q.append((A,q['uv'],q.get('uv_size',[s[0],s[1]]),F[f][3],mat))
    V=rot(pitch,0,0)@rot(0,yaw,0); P=np.array([V@a for A,*_ in Q for a in (*A,A[1]+A[2]-A[0])]); lo,hi=P.min(0),P.max(0); k=size*.92/max(hi[0]-lo[0],hi[1]-lo[1]); cx,cy=(lo+hi)[:2]/2
    img=np.zeros((size,size,3))+np.array([70,78,90]); Zb=np.full((size,size),-1e9)
    yy,xx=np.mgrid[0:size,0:size]; X=(xx-size/2)/k+cx; Y=-(yy-size/2)/k+cy
    for A,uv,us,sh,mat in Q:
        a,b,c=[V@p for p in A]; e1,e2=b-a,c-a; det=e1[0]*e2[1]-e1[1]*e2[0]
        if abs(det)<1e-6: continue
        px,py=X-a[0],Y-a[1]; u=(px*e2[1]-py*e2[0])/det; v=(e1[0]*py-e1[1]*px)/det; z=a[2]+u*e1[2]+v*e2[2]
        tx=TT.get(mat,TT.get('*',list(TT.values())[0])); H,W=tx.shape[:2]
        ok=(u>=0)&(u<1)&(v>=0)&(v<1)&(z>Zb)
        if not ok.any(): continue
        iu=((uv[0]+u[ok]*us[0])/tw*W).astype(int)%W; iv=((uv[1]+v[ok]*us[1])/th*H).astype(int)%H; col=tx[iv,iu]; vis=col[:,3]>30; iy,ix=np.where(ok); iy,ix=iy[vis],ix[vis]; img[iy,ix]=col[vis][:,:3]*sh; Zb[iy,ix]=z[ok][vis]
    return Image.fromarray(img.clip(0,255).astype('uint8'))
def icone(dest,cubes,atlas,yaw,pitch):
    import tempfile
    from PIL import ImageFilter
    t=tempfile.mktemp('.png'); atlas.save(t); g=tempfile.mktemp('.json'); json.dump({'minecraft:geometry':[{'description':{'texture_width':atlas.width,'texture_height':atlas.height},'bones':[{'name':'n','cubes':cubes}]}]},open(g,'w')); im=rendre(g,t,yaw,pitch,480); a=np.array(im); m=(np.abs(a.astype(int)-[70,78,90]).sum(2)>6); im=im.convert('RGBA'); im.putalpha(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MinFilter(3)))
    im=im.rotate(38,expand=False,resample=Image.BICUBIC); k=im.getbbox(); im=im.crop(k); s=max(im.size); q=Image.new('RGBA',(s,s),(0,0,0,0)); q.paste(im,((s-im.width)//2,(s-im.height)//2)); q=q.resize((56,56),Image.LANCZOS); W=Image.new('RGBA',(64,64),(0,0,0,0)); W.paste(q,(4,4)); al=W.split()[3].point(lambda v:255 if v>90 else 0); o=Image.new('RGBA',(64,64),(16,18,22,255)); o.putalpha(al.filter(ImageFilter.MaxFilter(3))); W.putalpha(al); o.alpha_composite(W); o.save(dest)
