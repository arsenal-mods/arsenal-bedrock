"""Texture de la planète (gros pixels, atmosphère) et du soleil."""
import sys; sys.path.insert(0,'/opt/arsenal/fabrication/plans24'); from orbite import *
S=1536; im=np.zeros((S,S,3),np.float32); planete(im,S/2,S/2,S*.437,7,(-.45,-.45),6,ox=330,oy=400,ec=.95); im=cv2.resize(im,(768,768),interpolation=cv2.INTER_AREA)
y,x=np.mgrid[0:768,0:768]; d=np.hypot(x-383.5,y-383.5)/(768*.437); l=im.max(2); a=np.where(d<1.002,1,l>16); im=np.clip(im,0,255); g=np.random.default_rng(1).random((768,768)); a=np.where(d<1.002,1,(l/150)**.7>g)   # halo en pointillé : la matière ne connaît pas la demi-transparence
out=np.zeros((1024,1024,4),np.uint8); GA=36; out[:768,:768,:3]=im; out[:768,:768,3]=np.where(a>0,GA,0)
y,x=np.mgrid[0:256,0:256]; r=np.hypot(x-127.5,y-127.5)/128; s=np.clip(1.2-r*1.05,0,1)**2.2; out[:256,768:,:3]=np.clip(np.dstack([255*np.ones_like(r),255-40*np.clip(r*3-1,0,1),255-140*np.clip(r*3-1,0,1)]),0,255); out[:256,768:,3]=np.where((r<.3)|(s*1.1>np.random.default_rng(2).random((256,256))),GA,0)
Image.fromarray(out).save('/opt/arsenal/fabrication/planete.png')
