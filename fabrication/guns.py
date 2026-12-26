"""Modèles 3D, textures peintes, poses et animations. Repère arme : x droite, y haut, -z vers le canon, origine = poignée."""
import numpy as np
from PIL import Image
T8=np.tan(np.radians(22.5))
def R(x,y,z):
    x,y,z=np.radians([x,y,z]);cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
def Rf(r): return R(-r[0],-r[1],r[2])
def euler(M):
    return [float(-np.degrees(np.arctan2(M[2,1],M[2,2]))),float(-np.degrees(np.arcsin(np.clip(-M[2,0],-1,1)))),float(np.degrees(np.arctan2(M[1,0],M[0,0])))]

class Gun:
    def __init__(s,**k): s.p=[]; s.bone='corps'; s.__dict__.update(dict(guard=None,sight=0,muzzle=(0,2,-10),simple=False,epaule=False,mag=(0,-3,-4),bolt=(1,2,-1),pull=2.2,kick=1.,piv={})); s.__dict__.update(k)
    def on(s,b): s.bone=b; return s
    def b(s,x,y,z,w,h,d,m,rot=(0,0,0),hide=''):
        s.p.append(dict(c=np.array([x,y+h/2,z+d/2],float),s=np.array([w,h,d],float),m=m,rot=rot,bone=s.bone,hide=hide)); return s
    def pair(s,x,*a,**k): s.b(x,*a,**k); return s.b(-x,*a,**k)
    def cyl(s,x,y,z,r,l,m,axis='z',**k):
        for i,a in enumerate((0,45,90,135)):
            e=.012*i; w=2*r*T8
            if axis=='z': s.p.append(dict(c=np.array([x,y,z+l/2],float),s=np.array([w,2*r,l-e]),m=m,rot=(0,0,a),bone=s.bone,hide='we',cyl=1))
            elif axis=='y': s.p.append(dict(c=np.array([x,y+l/2,z],float),s=np.array([w,l-e,2*r]),m=m,rot=(0,a,0),bone=s.bone,hide='we',cyl=1))
            else: s.p.append(dict(c=np.array([x+l/2,y,z],float),s=np.array([l-e,2*r,w]),m=m,rot=(a,0,0),bone=s.bone,hide='ns',cyl=1))
        return s
    def grip(s,m='polymere',a=-14):
        s.b(0,-3.3,.1,1.35,3.9,1.9,m,(a,0,0)); s.b(0,-3.75,.62,1.5,.5,2.1,'noir',(a,0,0)); return s
    def trigger(s,m='acier'):
        s.b(0,-1.25,-2.7,.5,.25,2.6,m); s.b(0,-1.25,-2.9,.5,1.6,.25,m); s.b(0,-.85,-1.3,.3,1.1,.3,'clair',(-18,0,0)); return s
    def irons(s,y,zf,zr):
        old=s.bone; s.mire=old; s.bone='mire'
        s.b(0,y,zf,.18,.9,.3,'noir'); s.pair(.42,y,zf-.05,.14,1.05,.4,'noir'); s.b(0,y,zr,1.1,.45,.5,'noir'); s.pair(.4,y,zr,.32,.95,.5,'noir'); s.b(0,y+.62,zf+.31,.12,.12,.02,'lumi'); s.sight=y+.72; s.bone=old; return s
    def rail(s,y,z,l,w=1.15): return s.b(0,y,z,w,.45,l,'rail')
    def stock(s,m,y=0,z=3,l=8,h=3.2):
        s.b(0,y+.6,z,1.5,1.9,l*.45,m); s.b(0,y-.5,z+l*.38,1.6,h,l*.6,m); s.b(0,y-.75,z+l*.94,1.75,h+.5,.6,'caoutchouc'); return s
W={}
def G(n,**k): W[n]=Gun(**k); W[n].nom=n; return W[n]

# ---- pistolet automatique ----
g=G('pistolet',guard=(-.1,-2.4,.2),mag=(0,-4,.6),bolt=(0,2.6,2.2),pull=2.3,muzzle=(0,2.15,-7.4),kick=1.1)
g.grip().trigger('polymere').b(0,.25,-6,1.5,1.05,7.6,'polymere').b(0,-.15,-6,1.1,.45,2.8,'rail').b(0,.0,1.5,1.2,.7,1.4,'polymere')
g.on('culasse').b(0,1.3,-6.2,1.75,1.65,8.4,'acier').b(.02,1.55,.4,1.8,1.1,1.5,'stries').b(.02,1.55,-5.9,1.8,1.1,1.1,'stries').b(.5,2.2,-2.4,.82,.78,1.9,'clair').irons(2.95,-5.8,1.5)
g.on('corps').cyl(0,2.15,-7.3,.5,1.5,'noir'); g.on('chargeur').b(0,-5.4,.72,1.15,4.6,1.55,'chargeur',(-14,0,0)).b(0,-5.7,1.1,1.4,.5,1.9,'noir',(-14,0,0))
# ---- pistolet-mitrailleur ----
g=G('smg',guard=(0,-.7,-8.2),mag=(0,-3.6,-4.4),bolt=(-1,2.8,-5),pull=2.6,muzzle=(0,1.9,-13.4),kick=.6)
g.grip().trigger('polymere').b(0,.2,-5.4,1.9,1.5,8.6,'polymere').b(0,1.6,-5.8,1.7,1.4,9.4,'acier').rail(3.,-5.6,8.8).b(0,.3,-10,2.1,2.3,4.4,'event').cyl(0,1.9,-13.2,.62,3.4,'noir').b(0,-1.7,-9.4,1.25,2.1,1.4,'grip',(-8,0,0))
g.pair(.98,1.1,-4.6,.1,.5,2.4,'clair').b(1.,2,-2.3,.12,.9,2,'noir').pair(.62,1.5,3.4,.32,.5,4.6,'clair').b(0,-1,7.6,1.6,3.9,.8,'caoutchouc').b(0,-1.1,-4.9,1.5,1.4,2,'polymere')
g.irons(3.4,-5.2,1.6); g.on('culasse').b(-1.05,2.1,-5.2,.7,.45,.8,'noir'); g.on('chargeur').b(0,-6.9,-4.7,1.1,6.3,1.55,'chargeur',(4,0,0)).b(0,-7.3,-4.95,1.3,.5,1.8,'noir',(4,0,0))
# ---- fusil d'assaut ----
g=G('fusil_assaut',guard=(0,-.55,-10),mag=(0,-3,-5),bolt=(1.2,1.9,-1.6),pull=2.8,muzzle=(0,1.75,-22.6),kick=1.)
g.grip('bois').trigger().b(0,.2,-6.4,1.8,1.7,9.6,'acier').b(0,1.8,-6.2,1.6,1.1,9.2,'acier').b(0,2.75,-5.8,1.2,.4,7.6,'noir')
g.b(0,.15,-12.6,2.1,1.55,6.2,'bois').b(0,1.75,-12.4,1.7,1.35,5.8,'bois').pair(.86,2.05,-11.4,.06,.35,3.6,'noir').b(0,.0,-6.9,2.2,3.2,.5,'clair').b(0,.0,-12.9,2.2,3.2,.4,'clair')
g.cyl(0,1.75,-20.6,.45,8.2,'noir').cyl(0,2.75,-15.6,.36,3.2,'acier').cyl(0,1.75,-22.5,.68,2.2,'acier').b(0,1.3,-16.2,.9,2.1,.8,'acier').b(0,1.8,-19.5,.6,2,.6,'acier').cyl(0,.75,-18.6,.17,6,'clair')
g.b(.93,1.1,-1.8,.1,.5,2.6,'clair').b(.93,2,-4.4,.08,.7,2.6,'noir').b(0,.4,3,1.6,2.1,1.2,'acier').stock('bois',0,4,8.4).irons(3.15,-19.4,-4.6)
g.on('culasse').b(1.15,1.95,-2.2,.95,.4,.5,'clair').b(.86,1.85,-3.2,.2,.7,2,'clair'); g.on('chargeur').b(0,-1.9,-5.9,1.25,2.6,2.5,'chargeur',(8,0,0)).b(0,-4,-6.7,1.25,2.6,2.45,'chargeur',(18,0,0)).b(0,-5.9,-7.9,1.25,2.5,2.4,'chargeur',(29,0,0)).b(0,-6.4,-8.4,1.45,.5,2.7,'noir',(29,0,0))
# ---- mitrailleuse lourde ----
g=G('mitrailleuse',guard=(0,-.4,-11),mag=(-2,-2,-3),bolt=(1.5,1.4,-1),pull=3,muzzle=(0,2,-25.4),kick=1.1)
g.grip().trigger().b(0,.1,-7,2.6,2.6,11.6,'acier').b(0,2.7,-6.6,2.3,.9,9.4,'olive').rail(3.6,-6.2,8.2).b(0,.2,-14.4,2.5,2.6,7.4,'event').cyl(0,2,-23,.55,9.4,'noir').cyl(0,2,-25.2,.85,2.6,'acier').cyl(0,.65,-19.4,.4,5.4,'acier')
g.b(0,1.5,-15.2,1.4,1.7,.9,'acier').b(.55,-3.7,-16.4,.35,5,.4,'clair',(0,0,14)).b(-.55,-3.7,-16.4,.35,5,.4,'clair',(0,0,-14)).pair(1.25,-4.1,-16.6,.8,.35,.9,'noir')
g.b(0,.3,4.6,1.7,2,2.4,'noir').stock('polymere',0,5.4,7).pair(.95,4,-2.2,.25,1.3,.4,'acier').b(1.45,4.9,-6.4,.6,.6,5,'polymere').b(.95,3.6,-6.3,.3,1.6,.5,'acier').irons(4.05,-14.6,1.2).b(0,2.6,-14.4,.8,1.5,.6,'noir')
g.on('culasse').b(1.6,1.3,-1.6,1,.5,.6,'clair'); g.on('chargeur').b(-2.7,-3.8,-5.2,2.9,4.6,5,'olive').b(-2.7,.7,-5.3,3.05,.4,5.2,'olive').b(-2.7,-2.3,-5.25,3,.5,5.1,'bande').b(-1.75,1.05,-4,1.1,1.1,.45,'laiton',(0,0,24))
for i in range(5): g.b(-2.5+i*.42,1.1+i*.33,-4,.36,.36,2.5,'laiton',(0,0,20))
# ---- minigun ----
g=G('minigun',guard=(0,5.75,-3),mag=(-3.4,-2,-1),bolt=(0,2,-1),muzzle=(0,1.6,-23.6),kick=.35,piv={'barillet':(0,1.6,0)})
g.grip().trigger().b(0,-.6,-6,3.7,4.3,8,'olive').b(0,-1,-6.6,4.2,5.1,.9,'acier').cyl(0,1.6,1.6,1.7,2.6,'acier').cyl(0,1.6,3.9,1.2,.9,'noir').b(0,3.7,-5.6,.9,2.1,.7,'acier').b(0,3.7,-.6,.9,2.1,.7,'acier').b(0,5.5,-5.8,1.1,.9,6.1,'grip')
g.b(2.05,.2,-4.6,.5,2.3,4.6,'bande').b(0,3.6,-4.4,1.9,.35,3.2,'noir').b(-1.95,1.6,-3.4,.3,1.3,2.6,'acier')
g.on('barillet').cyl(0,1.6,-14,.55,8,'acier').cyl(0,1.6,-8.2,1.95,1,'acier').cyl(0,1.6,-14.6,1.9,.7,'clair').cyl(0,1.6,-22,1.9,.8,'acier')
for i in range(6):
    a=np.radians(60*i); g.b(np.cos(a)*1.3,1.6+np.sin(a)*1.3-.33,-23.2,.66,.66,16.6,'canon')
g.on('chargeur').b(-3.7,-4.4,-4.2,3.1,5.2,6.2,'olive').b(-3.7,.8,-4.3,3.25,.45,6.4,'olive').b(-3.7,-2.6,-4.25,3.2,.6,6.3,'bande')
for i in range(4): g.b(-2.9+i*.35,1.1+i*.3,-2.8,.36,.36,2.6,'laiton',(0,0,30))
g.sight=6.6
# ---- fusil à pompe automatique ----
g=G('pompe_auto',guard=(0,-.75,-11),mag=(0,-3,-4.6),bolt=(1.3,2.2,-2),pull=3.2,muzzle=(0,2.55,-20.6),kick=2.1)
g.grip().trigger().b(0,.2,-6.6,2.1,3.1,10,'acier').rail(3.3,-6,8.6).b(1.07,1.7,-4.6,.08,1.1,3,'noir').cyl(0,2.55,-19.4,.72,13,'noir').cyl(0,2.55,-20.5,.95,1.6,'acier').cyl(0,.95,-17.2,.62,10.8,'acier').b(0,-.35,-13.6,2.2,2.3,6.2,'cannele').b(0,.8,-17,1.3,2.3,.7,'acier')
g.b(0,.5,3.4,1.5,1.7,1.6,'noir').stock('polymere',0,4.4,7.4).irons(3.75,-19,.8).b(0,3.2,-19.1,.6,.7,.6,'noir'); g.on('culasse').b(1.35,2,-3,1,.45,.55,'clair').b(1.05,1.75,-4.2,.12,.95,1.9,'clair')
g.on('chargeur').cyl(0,-2.9,-6,2.9,3,'polymere').cyl(0,-2.9,-6.2,1.9,3.4,'noir').cyl(0,-2.9,-6.35,.7,3.7,'clair').b(0,-.6,-5.4,1.5,1.4,2,'noir')
# ---- fusil de précision ----
g=G('sniper',guard=(0,-.75,-9),mag=(0,-2,-4),bolt=(1.6,1.6,.2),pull=3.2,muzzle=(0,2,-31),kick=2.6)
g.grip('olive').trigger().b(0,.3,-6.6,1.7,1.5,9.8,'olive').cyl(0,2,-6.4,.95,9.6,'acier').b(0,-.35,-13,1.9,1.7,6.6,'olive').b(0,.3,-15.6,1.5,1.1,2.8,'olive').cyl(0,2,-29,.52,22.8,'noir').cyl(0,2,-31,.85,2.8,'acier').b(0,1.7,-30.4,1.9,.6,.5,'noir').b(0,1.7,-29.4,1.9,.6,.5,'noir')
g.cyl(0,4.7,-6.4,.72,9.4,'noir').cyl(0,4.7,-9.4,1.2,3.4,'noir').cyl(0,4.7,2.4,1.05,2.4,'noir').cyl(0,4.7,-9.46,1.0,.1,'verre').cyl(0,4.7,4.75,.85,.1,'verre').cyl(0,5.2,-1.8,.5,.75,'clair','y').cyl(.5,4.7,-1.8,.5,.75,'clair','x').pair(0,2.9,-4.9,1,1.3,.8,'acier').b(0,2.9,-.4,1,1.3,.8,'acier')
g.b(0,.1,3.2,1.5,2,3.4,'olive').b(0,-1.3,6.2,1.6,3.7,5.6,'olive').b(0,2.3,6.4,1.4,.9,4,'polymere').b(0,-1.5,11.7,1.75,4.2,.7,'caoutchouc').pair(.75,-3.9,-15,.3,4,.35,'clair')
g.on('culasse').cyl(0,2,1.4,.62,2.4,'clair').b(1.35,1.5,1.9,1.8,.4,.4,'clair',(0,0,-24)).cyl(1.75,1.15,2.1,.42,.8,'noir','x'); g.on('chargeur').b(0,-2.4,-5.2,1.2,2.9,2.9,'chargeur').b(0,-2.7,-5.3,1.4,.4,3.1,'noir')
g.sight=4.7
# ---- lance-roquettes ----
g=G('lance_roquettes',guard=(0,-1.8,-7.6),mag=(0,1.7,-18),muzzle=(0,1.7,-24),kick=3.,epaule=True)
g.grip('bois').trigger().cyl(0,1.7,-13.6,1.15,24,'olive').cyl(0,1.7,-6,1.55,8.6,'bois').cyl(0,1.7,9.4,1.5,2,'olive').cyl(0,1.7,11.2,2,1.6,'noir').cyl(0,1.7,-14.2,1.4,1.4,'acier').cyl(0,1.7,3.2,1.32,.6,'acier').b(0,-2.7,-8.2,1.2,3.3,1.5,'bois',(-6,0,0)).b(0,-.1,-3.6,1.3,.9,4.8,'acier')
g.b(-1.6,2.4,-7.4,.5,.6,4,'acier').b(-2.2,2.4,-7,1.1,1.6,3.2,'noir').b(-2.2,2.75,-7.05,.8,.9,.05,'verre').b(0,2.8,-12.4,.2,1.5,.3,'noir').b(0,2.8,-1.4,.9,1.2,.3,'noir')
g.on('chargeur').cyl(0,1.7,-17.6,1.05,3.8,'olive').cyl(0,1.7,-20.6,1.75,3.2,'olive').cyl(0,1.7,-22.2,1.25,1.8,'olive').cyl(0,1.7,-23.4,.7,1.4,'olive').cyl(0,1.7,-24,.3,.8,'laiton').cyl(0,1.7,-19.2,1.79,.4,'bande'); g.sight=4.3
# ---- lance-missiles ----
g=G('lance_missiles',guard=(0,-1.8,-7.6),mag=(0,2.4,-14),muzzle=(0,2.4,-19),kick=2.,epaule=True)
g.grip().trigger().cyl(0,2.4,-16,2.05,26,'olive').cyl(0,2.4,-17.8,2.45,2.2,'caoutchouc').cyl(0,2.4,9.6,2.45,2,'caoutchouc').cyl(0,2.4,-9.4,2.12,.7,'bande').cyl(0,2.4,5,2.12,.7,'bande').b(0,-.6,-3.8,1.6,1.1,6,'polymere').b(0,-2.7,-8.2,1.3,2.9,1.6,'polymere',(-6,0,0))
g.b(-3.2,1.5,-7.4,2.5,3.2,5.4,'polymere').b(-3.2,2,-7.5,1.7,2,.1,'verre').b(-3.2,2.1,-2,1.8,2,.7,'caoutchouc').b(-3.2,2.3,-1.32,1.3,1.5,.06,'ecran').b(-3.2,4.7,-5.4,1.2,.4,2,'noir').b(0,4.5,-8,1,.9,8,'polymere').b(2.2,1.6,-3,.3,1.6,3.4,'noir')
g.on('chargeur').cyl(0,2.4,-16.9,1.45,2,'blanc').cyl(0,2.4,-18.2,.9,1.4,'rouge'); g.sight=5.9
# ---- lance-grenades ----
g=G('lance_grenades',guard=(0,-2,-12.4),mag=(0,1,-6),muzzle=(0,1.7,-16.4),kick=1.8,piv={'chargeur':(0,1,0)})
g.grip().trigger().b(0,.2,-2.8,1.9,2.9,6.2,'acier').b(0,3.4,-9.4,1.1,.6,12,'acier').rail(3.9,-14.4,16).b(0,-1.5,-9.4,1.2,.5,8,'acier').cyl(0,1.7,-16,1.25,6.8,'noir').cyl(0,1.7,-16.3,1.45,1.2,'acier').cyl(0,1.7,-16.36,1.02,.1,'noir').b(0,-3.4,-13,1.3,3.7,1.5,'grip',(-6,0,0)).b(0,-.1,-12.9,1.4,.6,3.4,'acier')
g.b(0,.6,3,1.4,1.6,2,'acier').stock('polymere',0,4.2,7).irons(4.3,-13.6,.6); g.on('chargeur').cyl(0,1,-8.6,2.7,5.2,'acier').cyl(0,1,-9.1,2.3,.5,'clair').cyl(0,1,-3.5,2.3,.5,'clair')
for i in range(6):
    a=np.radians(60*i+30); g.cyl(np.cos(a)*1.6,1+np.sin(a)*1.6,-9.15,.5,.12,'laiton')
# ---- fusil semi-automatique de soutien (7,62) ----
g=G('dmr',guard=(0,-.6,-10.5),mag=(0,-3,-5),bolt=(-1.2,2.3,-4),pull=3,muzzle=(0,1.9,-27.6),kick=1.7)
g.grip().trigger().b(0,.2,-6.8,1.8,1.8,10,'acier').b(0,1.9,-6.6,1.7,1.4,10,'sable').rail(3.3,-14.8,18).b(0,.5,-15.4,2.1,2.6,9,'sable').pair(1.07,1.1,-14.6,.08,.7,7.4,'event').b(0,.05,-15,1.4,.5,8,'rail').cyl(0,1.9,-25.6,.48,11,'noir').cyl(0,1.9,-28,.72,3.2,'acier').b(0,1.65,-27.6,1.7,.45,.5,'noir').b(0,1.65,-26.6,1.7,.45,.5,'noir').cyl(0,2.75,-18.6,.32,3.4,'acier')
g.b(.93,1.2,-2.6,.1,.6,3,'clair').b(0,.9,3.2,1.4,1.4,3,'noir').b(0,-1.6,5.6,1.5,4,5.8,'sable').b(0,2.4,5.8,1.3,.8,4.6,'polymere').b(0,-1.8,11.2,1.65,4.6,.7,'caoutchouc').b(0,-2.1,6.6,1.1,.6,2.4,'noir').pair(.7,-3.6,-15.6,.3,3.8,.35,'clair').pair(.75,-3.9,-15.7,.6,.35,.7,'noir')
g.cyl(0,5.,-6.4,.66,8.6,'noir').cyl(0,5.,-9,1.12,3.2,'noir').cyl(0,5.,1.8,1.,2.2,'noir').cyl(0,5.,-9.06,.95,.1,'verre').cyl(0,5.,3.95,.8,.1,'verre').cyl(0,5.5,-2.2,.46,.7,'clair','y').cyl(.5,5.,-2.2,.46,.7,'clair','x').b(0,3.7,-4.8,1.2,.9,1.2,'acier').b(0,3.7,-.4,1.2,.9,1.2,'acier')
g.on('culasse').b(-1.1,2.1,-4.4,.9,.45,.8,'noir').b(.86,2.05,-3.4,.2,.8,2.4,'clair'); g.on('chargeur').b(0,-4.6,-6.2,1.25,4.6,2.7,'chargeur',(5,0,0)).b(0,-5,-6.6,1.45,.5,2.9,'noir',(5,0,0)); g.sight=5.
# ---- fusil antimatériel 12,7 ----
g=G('antimateriel',guard=(0,-1.,-9),mag=(0,-2.6,-5),bolt=(1.5,2.3,-2),pull=4.4,muzzle=(0,2.2,-39),kick=3.4)
g.grip().trigger().b(0,.1,-8.4,2.4,2.4,13.6,'acier').b(0,2.5,-8.2,2.2,1.5,13.2,'noir').rail(4.,-7.4,11).b(0,.6,-15.4,2.5,3,7.2,'event').b(0,3.4,-15.2,1.6,.6,7,'acier').cyl(0,2.2,-34.6,.82,20,'canon').cyl(0,2.2,-20,1.1,5,'acier')
g.cyl(0,2.2,-36.8,1.15,3,'acier').b(0,1.5,-38.6,3.6,1.5,2.6,'noir').pair(1.6,1.6,-37.9,.6,1.3,.5,'clair').pair(1.6,1.6,-36.9,.6,1.3,.5,'clair').cyl(0,2.2,-39,.72,.5,'noir')
g.b(0,-.4,-14,1.8,1.1,2,'acier').pair(1.1,-6.2,-14.4,.45,6.6,.55,'clair',(0,0,0)).pair(1.3,-6.6,-14.7,1.3,.45,1.2,'noir').b(0,4.4,-3.4,.6,2.8,5.4,'polymere').b(0,6.8,-3.4,.9,.7,5.4,'grip')
g.cyl(-0,7.7,-8.4,.9,11,'noir').cyl(0,7.7,-11.8,1.5,4,'noir').cyl(0,7.7,2.2,1.25,2.6,'noir').cyl(0,7.7,-11.86,1.3,.1,'verre').cyl(0,7.7,4.75,1.02,.1,'verre').cyl(0,8.4,-3,.6,.9,'clair','y').cyl(.7,7.7,-3,.6,.9,'clair','x').b(0,4.4,-6.4,1.2,2.6,1.2,'acier').b(0,4.4,2,1.2,2.6,1.2,'acier')
g.b(0,.4,5,2,2.6,5,'acier').b(0,-2.6,8,1.8,5.8,3.4,'polymere').b(0,-2.8,11.4,2.1,6.4,1.1,'caoutchouc').b(0,3.1,6,1.7,.8,4.6,'polymere').b(0,-3.6,8.6,.9,1.4,1.2,'acier')
g.on('culasse').b(1.5,2.2,-2.6,1.2,.55,.7,'clair').b(1.14,2,-4.6,.2,1.1,4,'clair'); g.on('chargeur').b(0,-4.6,-7,1.7,5,4.4,'chargeur').b(0,-5,-7.1,1.95,.55,4.6,'noir'); g.sight=7.7
# ---- lance-flammes ----
g=G('lance_flammes',guard=(0,-.9,-10),mag=(0,-3.4,-1.5),bolt=(-1.4,1.4,-4),pull=.8,muzzle=(0,1.7,-24.6),kick=.12)
g.grip().trigger().b(0,.1,-6,2.4,2.8,9.4,'olive').b(0,2.9,-5.4,1.4,.8,7,'acier').b(0,3.6,-4.8,1.2,.5,5.6,'grip').cyl(0,1.7,-20.4,.72,14.6,'acier').cyl(0,1.7,-17.6,1.25,8,'troue').cyl(0,1.7,-23.6,1.25,3.6,'noir').cyl(0,1.7,-24.4,1.5,1.,'acier').cyl(0,.2,-22.4,.3,12.6,'laiton').cyl(0,-.05,-23.4,.5,1.4,'rouge')
g.b(0,-1.1,-12,1.5,1.,5,'polymere').b(0,.2,3.4,1.6,1.8,3,'noir').b(0,-1.2,6.2,1.7,3.8,4.6,'polymere').b(0,-1.4,10.8,1.85,4.2,.7,'caoutchouc').cyl(1.5,2.,-3,.9,.4,'clair','x').cyl(1.85,2.,-3,.7,.1,'blanc','x').cyl(-1.3,.8,-8,.28,10,'noir').irons(4.1,-4.5,.2)
g.on('culasse').b(-1.4,1.5,-4.4,.8,.5,.9,'rouge'); g.on('chargeur').cyl(1.35,-5,-1.6,1.45,5.,'rouge','y').cyl(-1.35,-5,-1.6,1.45,5.,'rouge','y').cyl(1.35,-5.3,-1.6,1.52,.5,'noir','y').cyl(-1.35,-5.3,-1.6,1.52,.5,'noir','y').cyl(1.35,-1.8,-1.6,1.5,.5,'bande','y').cyl(-1.35,-1.8,-1.6,1.5,.5,'bande','y').b(0,-.4,-2.4,4.2,.7,1.8,'acier')
# ---- fusil anti-drone (brouilleur directionnel) ----
g=G('antidrone',guard=(0,-.6,-10),mag=(0,-3,-4.4),bolt=(-1.3,2,-3),pull=.6,muzzle=(0,2,-27),kick=.05)
g.grip().trigger('polymere').b(0,.1,-6.2,2.3,2.9,10.4,'polymere').rail(3.,-6,9).b(0,.3,-11.6,2.8,3.2,5.6,'polymere').b(1.17,1.2,-5.2,.1,1.2,3.4,'ecran').b(0,.6,3.6,1.5,1.7,3,'noir').b(0,-1.2,6.4,1.6,3.8,4.4,'polymere').b(0,-1.4,10.8,1.8,4.2,.7,'caoutchouc')
g.b(0,1.8,-27,.5,.5,16,'clair')
for i_ in range(6): g.b(0,1.85,-14.2-i_*2.3,7.2-i_*.75,.32,.42,'clair').b(0,2.05-(3.4-i_*.36),-14.2-i_*2.3,.32,6.8-i_*.72,.42,'clair')
g.pair(1.6,.8,-11.8,.5,2.2,4.6,'noir').pair(3.9,1.2,-13,.35,1.6,2.4,'cyan').b(0,3.5,-11.4,1.7,.5,4.4,'cyan').irons(3.45,-10.8,1.4)
g.on('culasse').b(-1.35,1.9,-3.4,.7,.7,1.,'cyan'); g.on('chargeur').b(0,-5,-5.4,1.9,4.8,2.8,'acier').b(0,-5.3,-5.5,2.1,.6,3,'noir').b(0,-3.6,-5.55,1.4,2.2,.1,'ecran').b(0,-1,-5.45,1.95,.5,2.9,'bande')
# ---- mortier d'appui ----
g=G('mortier',guard=(0,-1.8,-7.6),mag=(0,2,-16),muzzle=(0,2,-22),kick=3.2,epaule=True)
g.grip('bois').trigger().cyl(0,2,-20.6,1.75,27,'olive').cyl(0,2,-21.2,2.05,1.6,'acier').cyl(0,2,-8.6,1.95,1.2,'acier').cyl(0,2,4.6,2.05,2.2,'acier').cyl(0,2,6.8,2.7,1.2,'noir').cyl(0,2,-21.25,1.45,.1,'noir').b(0,-1.2,-9.4,1.4,2.4,2.6,'cuir').b(0,3.7,-8.4,1.6,.6,8,'cuir').b(0,-.4,-3.6,1.5,.9,5,'acier')
g.b(-2.9,2.2,-7.2,1.8,2.2,3.4,'polymere').b(-2.9,2.8,-7.3,1.2,1.2,.1,'verre').b(-2.9,2.6,-3.75,1.3,1.4,.1,'ecran').b(-2.,2.6,-6,.7,.9,1.4,'acier')
g.on('chargeur').cyl(0,2,-23.6,1.3,4.6,'olive').cyl(0,2,-25,.95,1.5,'olive').cyl(0,2,-25.9,.5,1,'laiton').cyl(0,2,-20.6,1.34,.5,'bande'); g.sight=5.6
# ---- explosifs ----
# ---- grenade aveuglante ----
g=G('grenade_flash',simple=True); g.cyl(0,-.6,0,1.2,.6,'acier','y').cyl(0,0,0,1.05,3.2,'troue','y').cyl(0,1.35,0,1.09,.5,'cyan','y').cyl(0,3.2,0,1.2,.5,'acier','y').cyl(0,3.7,0,.5,.8,'clair','y').b(0,4.3,.35,.65,.4,1.5,'acier').b(0,1.6,1.35,.6,2.8,.22,'acier',(-6,0,0))
g.b(.9,3.9,-.1,1.1,.12,.12,'laiton').b(1.55,3.45,-.05,.12,1.1,.12,'laiton').b(2.3,3.45,-.05,.12,1.1,.12,'laiton').b(1.92,3.4,-.05,.86,.12,.12,'laiton').b(1.92,4.5,-.05,.86,.12,.12,'laiton')
g=G('grenade',simple=True); g.cyl(0,-.1,.0,1.5,3.1,'grenade','y').cyl(0,-.5,0,1.15,.5,'olive','y').cyl(0,2.95,0,1.1,.5,'olive','y').cyl(0,3.4,0,.55,.9,'acier','y').b(0,4.1,.4,.7,.45,1.6,'acier').b(0,1.2,1.7,.7,3,.25,'acier',(-7,0,0))
g.b(.95,3.7,-.1,1.2,.12,.12,'laiton').b(1.7,3.2,-.05,.12,1.2,.12,'laiton').b(2.5,3.2,-.05,.12,1.2,.12,'laiton').b(2.1,3.15,-.05,.9,.12,.12,'laiton').b(2.1,4.35,-.05,.9,.12,.12,'laiton')
g=G('c4',simple=True); g.pair(1.35,-1,-3.5,2.6,2.1,7,'c4').b(0,-1.08,-2.4,5.5,2.3,.8,'noir').b(0,-1.08,1.6,5.5,2.3,.8,'noir').b(0,1.1,-1.9,3.2,.9,3.6,'polymere').b(0,2,-1.4,2.2,.06,1.4,'ecran').b(-.9,2,.6,.5,.22,.5,'rouge').b(0,2,.6,.5,.22,.5,'clair')
g.b(1.9,1.3,-2.8,.2,.2,3.2,'rouge',(0,24,0)).b(-1.9,1.3,-2.8,.2,.2,3.2,'verre',(0,-24,0)).on('led').b(.95,2,.6,.42,.34,.42,'lumi')
g=G('detonateur',simple=True); g.b(0,-3.4,0,1.7,5.4,1.9,'polymere').b(0,-2.8,-.12,1.4,3.6,.2,'grip').b(0,2,-.3,2.1,1.7,2.5,'olive').b(0,2.2,-.36,1.5,.9,.1,'ecran').cyl(0,3.7,1,.55,.6,'rouge','y').b(.7,3.7,1.7,.22,4.4,.22,'noir').b(.7,8,1.62,.38,.4,.38,'rouge').b(-1.02,2.5,.5,.3,.5,.9,'clair')
# versions en vol
g=G('vol_roquette',simple=True); g.cyl(0,0,-6,1.05,9,'olive').cyl(0,0,-9.6,1.75,4,'olive').cyl(0,0,-11.4,1.2,2,'olive').cyl(0,0,-12.4,.6,1.2,'laiton').cyl(0,0,2.8,1.25,1.2,'noir').b(0,-.12,-.2,7,.24,3,'acier').b(-0,-3.5,-.2,.24,7,3,'acier').cyl(0,0,-8,1.79,.4,'bande')
g=G('vol_missile',simple=True); g.cyl(0,0,-9,1.45,14,'blanc').cyl(0,0,-10.6,1.15,1.8,'rouge').cyl(0,0,-11.7,.65,1.3,'verre').cyl(0,0,4.8,1.2,.9,'noir').b(0,-.12,1,8.4,.24,3.4,'polymere').b(0,-4.2,1,.24,8.4,3.4,'polymere').b(0,-.12,-6,5,.24,1.6,'polymere').b(0,-2.5,-6,.24,5,1.6,'polymere').cyl(0,0,-3,1.49,.6,'bande')
g=G('vol_40mm',simple=True); g.cyl(0,0,-1.4,1,2.2,'olive').cyl(0,0,-2.3,.7,1,'laiton').cyl(0,0,.7,1.05,.6,'bande')

# ================= modules =================
MODS={'pistolet':dict(opt=(2.95,.4),can=.62,las=(0,-.15,-5.6,'bas'),cha=(0,-6.15,1.45,1.35,1.5,1.9,-14)),
 'smg':dict(opt=(3.45,-1.8),can=.78,las=(-1.15,.7,-9.6,'g'),poi=(0,-1.65,-9.2),cha=(0,-9.2,-5.35,1.25,2.6,1.75,4)),
 'fusil_assaut':dict(opt=(3.15,-3.2),can=.72,las=(-1.15,.6,-12.2,'g'),poi=(0,.15,-11),cha=(0,-8.25,-9.2,1.4,2.7,2.5,34)),
 'mitrailleuse':dict(opt=(4.05,-3),can=.95,las=(1.45,1,-13.4,'d'),poi=(0,.2,-12.2),cha=(-2.7,-6.2,-5.1,2.8,2.5,4.8,0)),
 'pompe_auto':dict(opt=(3.75,-3.2),can=1.,las=(-1.2,1.2,-12.4,'g'),poi=(0,-.35,-12),cha=(0,-7,-6,3.4,1.4,3,0)),
 'sniper':dict(can=.95,las=(-1.2,.4,-13.2,'g'),cha=(0,-4.4,-5.1,1.3,2.1,2.8,0)),
 'minigun':dict(las=(2.3,1.2,-6.4,'d'),cha=(-3.7,-7.2,-4,3,2.9,6,0)),'lance_roquettes':{},'lance_missiles':{},'lance_grenades':dict(opt=(4.35,-3),las=(-1.5,.2,-13,'g')),
 'dmr':dict(can=.72,las=(-1.25,1.2,-13.6,'g'),poi=(0,-.05,-12.4),cha=(0,-7,-6.9,1.4,2.6,2.7,5)),'antimateriel':dict(cha=(0,-7.4,-7,1.9,2.6,4.4,0)),'lance_flammes':dict(cha=(0,-7.4,-1.8,4.6,2.2,2.6,0)),'antidrone':dict(opt=(3.45,-2.4),cha=(0,-7.4,-5.4,2.1,2.2,2.8,0)),'mortier':{}}
RAR=[None,'r1','r2','r3','r4']; STRIP={'pistolet':(.9,1.75,-3.8,2.4),'smg':(.92,1.75,-5.4,3.4),'fusil_assaut':(.95,.75,-6,3.4),'mitrailleuse':(1.36,2.2,-6.4,4.6),'pompe_auto':(1.11,.6,-6,4.4),'sniper':(.9,.7,-6,5),'minigun':(1.92,3.0,-5.4,6.4),'lance_roquettes':(1.6,1.6,-5.4,7),'lance_missiles':(2.1,2.3,-7.8,11),'lance_grenades':(1.02,1.6,-2.4,5),'dmr':(.95,.8,-6,4),'antimateriel':(1.25,1.2,-8,6),'lance_flammes':(1.25,1.5,-5.4,6),'antidrone':(1.2,.5,-5.6,5),'mortier':(1.8,2,-6.6,8)}
def add_modules():
    for n,m in MODS.items():
        g=W[n]; mx,my,mz=g.muzzle
        if 'opt' in m:
            y,z=m['opt']
            g.on('opt_1').b(0,y,z,1.5,.4,2.6,'noir').pair(.72,y+.3,z+.2,.16,1.75,1.5,'noir').b(0,y+1.95,z+.2,1.6,.2,1.5,'noir').b(0,y+.35,z+.2,1.3,.16,1.5,'noir').b(.86,y+.7,z+.6,.2,.5,.6,'clair'); g.on('feu_1').b(0,y+1.16,z+.4,.13,.13,.02,'lumi')
            g.on('opt_2').b(0,y,z-.6,1.7,.55,4,'polymere').pair(1.,y+.45,z-.2,.2,2.2,3,'polymere').b(0,y+2.55,z-.2,2.2,.2,3,'polymere').b(.95,y+.2,z+2.6,.3,.4,.5,'rouge'); g.on('feu_2').b(0,y+1.5-.5,z+.6,1,1,.02,'reticule')
            g.on('opt_3').cyl(0,y+1.55,z-2.6,.72,6.4,'noir').cyl(0,y+1.55,z-4,1.1,2.2,'noir').cyl(0,y+1.55,z+3.2,.95,1.6,'noir').cyl(0,y+1.55,z-4.06,.92,.1,'verre').cyl(0,y+1.55,z+4.75,.78,.1,'verre').cyl(0,y+2.1,z+.4,.4,.55,'clair','y').cyl(.55,y+1.55,z+.4,.4,.55,'clair','x').b(0,y,z-1.3,1.1,1,.8,'acier').b(0,y,z+1.7,1.1,1,.8,'acier')
            g.opt={1:y+1.225,2:y+1.5,3:y+1.55}
        if 'can' in m:
            q=m['can']; g.on('can_1').cyl(mx,my,mz-6.4,q*1.35,6.8,'noir').cyl(mx,my,mz-6.5,q*1.05,.3,'acier').cyl(mx,my,mz-.6,q*1.42,.9,'cannele').cyl(mx,my,mz-5.9,q*1.39,.3,'acier')
            g.on('can_2').cyl(mx,my,mz-2.2,q*1.2,2.6,'acier').b(mx,my-.2,mz-1.9,q*3,.4,.4,'noir').b(mx,my-.2,mz-1.1,q*3,.4,.4,'noir').b(mx,my+q*.9,mz-1.7,.5,.35,1.2,'noir')
            g.on('can_3').cyl(mx,my,mz-5,q*.82,5.4,'canon').cyl(mx,my,mz-5.8,q*1.12,1.6,'acier').cyl(mx,my,mz-2.4,q*1.05,.5,'clair')
        if 'poi' in m: x,y,z=m['poi']; g.on('acc_1').b(x,y-.35,z-.4,1.5,.5,2.4,'rail').b(x,y-3.6,z+.2,1.25,3.4,1.4,'grip',(-10,0,0)).b(x,y-3.9,z+.45,1.4,.5,1.6,'noir',(-10,0,0))
        if 'las' in m:
            x,y,z,c=m['las']; g.on('acc_2').b(x,y-.5,z-1,.95,.95,2.6,'polymere').b(x,y-.35,z-1.12,.5,.5,.15,'clair').b(x,y+.42,z-.2,.5,.12,.7,'cyan'); g.on('feu_3').b(x,y-.15,z-46,.07,.07,44.9,'lumi')
        if 'cha' in m: x,y,z,a,b_,c,ro=m['cha']; g.on('cha_1').b(x,y,z,a,b_,c,'chargeur',(ro,0,0)).b(x,y-.25,z+(.35 if ro>20 else 0),a*1.1,.45,c*1.05,'bande',(ro,0,0))
        x,y,z,l=STRIP[n]
        for i in range(1,5): g.on(f'rar_{i}').pair(x,y,z,.07,.32,l,'rar%d'%i)
        g.on('corps')
add_modules()
MODBONES=('opt_','can_','acc_','cha_','feu_','rar_')
def canister(n,m,band):
    g=G(n,simple=True); g.cyl(0,-.8,0,1.3,4.6,m,'y').cyl(0,-.95,0,1.36,.4,'noir','y').cyl(0,.7,0,1.34,.9,band,'y').cyl(0,2.6,0,1.34,.35,band,'y').cyl(0,3.8,0,1.1,.4,'acier','y').cyl(0,4.2,0,.5,.7,'clair','y').b(0,4.7,.35,.65,.4,1.5,'acier').b(0,1.8,1.55,.6,3,.22,'acier',(-5,0,0))
    for i in range(4): a=np.pi/2*i+.78; g.b(np.cos(a)*1.0,4.0,np.sin(a)*1.0-.15,.3,.25,.3,'noir')
    g.b(.9,4.3,-.1,1.1,.12,.12,'laiton').b(1.55,3.85,-.05,.12,1.1,.12,'laiton').b(2.3,3.85,-.05,.12,1.1,.12,'laiton').b(1.92,3.8,-.05,.86,.12,.12,'laiton').b(1.92,4.9,-.05,.86,.12,.12,'laiton')
canister('grenade_lacrymo','clair','cyan'); canister('grenade_toxique','olive','bande')
g=G('jumelles',simple=True)
for sx in (1.35,-1.35): g.cyl(sx,1.2,-3.6,1.25,3.2,'polymere').cyl(sx,1.2,-.6,.95,2.8,'noir').cyl(sx,1.2,2,.85,1,'caoutchouc').cyl(sx,1.2,-3.72,1.05,.15,'verre').cyl(sx,1.2,2.95,.6,.1,'verre').cyl(sx,1.2,-3.65,1.32,.5,'olive')
g.b(0,.7,-1.6,1.6,.9,2.6,'polymere').cyl(0,1.75,-1.2,.45,1.4,'clair').b(0,.2,-.6,1.2,.5,1.4,'noir')
# portés sur le corps (coordonnées du joueur, avant = -z)
g=G('port_gilet',simple=True)
g.b(0,13.2,-3.05,8.3,9.6,.75,'kevlar').b(0,13.2,2.3,8.3,9.6,.75,'kevlar').pair(4.2,13.4,-2.4,.5,6.6,4.8,'kevlar').pair(2.9,22.4,-3,1.9,.75,6,'kevlar').pair(2.9,22.9,-2.9,1.5,.7,5.8,'velcro').b(0,18.9,-3.3,5.4,1.5,.3,'velcro').b(-2.4,19.1,-3.42,2.2,1.1,.15,'rar2').b(0,15.2,-3.3,7.6,.4,.25,'velcro').b(0,17,-3.3,7.6,.4,.25,'velcro').pair(2.3,13.5,-3.9,2.5,3,.9,'kevlar').pair(2.3,15.9,-4,2.6,.8,1.05,'velcro').b(0,19.4,3.05,5.2,1.6,.2,'velcro')
g=G('port_gilet_lourd',simple=True)
g.b(0,12.6,-3.5,8.7,10.6,1.2,'olive').b(0,12.6,2.3,8.7,10.6,1.2,'olive').b(0,16.6,-4.1,6.6,5.8,.7,'plaque').b(0,14.6,3.4,6.6,7.4,.6,'plaque').pair(4.35,12.8,-2.6,.8,7.4,5.2,'olive').pair(4.8,14.2,-1.9,.35,4.6,3.8,'plaque').pair(2.95,22.4,-3.5,2.3,1.1,7,'olive').pair(3.1,23.2,-2.6,2,.9,5.2,'plaque')
for x in(-2.7,0,2.7): g.b(x,12.7,-4.9,2.2,3.6,1.5,'olive').b(x,15.6,-5,2.3,.9,1.65,'velcro').b(x,16,-4.6,1.5,1.1,.9,'chargeur')
g.b(0,9.4,-3.4,5.6,3.4,.8,'olive').b(0,9.9,-3.65,4.4,2.4,.35,'plaque').b(3.3,18.2,-4.7,1.4,2.8,.9,'polymere').b(3.75,20.9,-4.4,.25,3.4,.25,'noir').b(-2.6,20.9,-4.35,2.4,.9,.3,'velcro').b(-2.6,21,-4.45,1.9,.7,.15,'rar4').b(0,23.4,2.4,6.2,1.7,1,'olive')
g=G('port_masque',simple=True)
g.b(0,24.3,-5,6.2,6.6,1,'caoutchouc').b(0,24.1,-5.7,4.4,3,1.1,'caoutchouc').pair(1.65,27.3,-5.55,2.6,2.5,.6,'noir').pair(1.65,27.65,-5.72,1.9,1.8,.25,'verre').b(0,28,-5.4,.6,1.4,.5,'caoutchouc').cyl(0,25.3,-7.5,1.25,2,'olive').cyl(0,25.3,-7.7,1.0,.3,'noir').cyl(0,25.3,-7.1,1.32,.45,'bande').cyl(2.5,25.2,-6.4,.85,1.3,'polymere').cyl(-2.5,25.2,-6.4,.85,1.3,'polymere')
g.pair(4.35,28.1,-4.6,.35,1,9.2,'velcro').pair(4.35,25.4,-4.6,.35,.8,9.2,'velcro').b(0,28.1,4.3,9,1,.35,'velcro').b(0,25.4,4.3,9,.8,.35,'velcro').b(0,32.2,-4.6,1.2,.35,9.2,'velcro').b(0,28,4.3,1.2,4.4,.35,'velcro').b(0,30.4,-4.7,1.2,2,.4,'velcro')
def arms(g):
    """bras gantés de la vue à la première personne"""
    def limb(a,b):
        a,b=np.array(a,float),np.array(b,float); z=b-a; L=np.linalg.norm(z); z/=L; x=np.cross([0,1,0],z); x/=np.linalg.norm(x); return np.column_stack([x,np.cross(z,x),z]),a,L
    s_={'c4':((1.2,-2.5,1.5),(5,-12,14)),'detonateur':((.2,-2.2,1.7),(4,-12,14))}.get(getattr(g,'nom',''),((.8,-1.2,2.5),(5,-11,14)))
    L=[('bras_d',limb((0,-2,.9),(5.5,-11,13)))] if not g.simple else [('bras_d',limb(s_[0],s_[1]))]
    if g.guard is not None: a=np.array(g.guard); L.append(('bras_g',limb((a[0]-.2,a[1]-.3,a[2]),(a[0]-9.5,a[1]-10.5,a[2]+13))))
    out=[]
    for n,(M,a,l) in L:
        q=Gun(); q.b(0,-1.35,-1.3,2.7,2.7,3.6,'gant').b(0,1.1,-1.9,2.5,.85,2.6,'gant').b(0,-.7,-2.1,2.4,2,1.2,'doigts').b(0,-1.5,2.2,3,3,1.1,'velcro').b(0,-1.6,3.2,3.2,3.2,l+3,'manche')
        out.append((n,M,a,q.p))
    return out

# ================= textures =================
PX=6; CAM={}; MAIN=set()
MAT={'acier':(66,70,78),'noir':(33,34,39),'canon':(44,46,52),'clair':(136,142,152),'polymere':(46,48,52),'caoutchouc':(28,28,31),'bois':(146,86,42),'olive':(92,100,62),'laiton':(206,160,62),
 'chargeur':(54,57,64),'rail':(42,44,50),'stries':(62,66,74),'event':(50,53,60),'cannele':(40,42,47),'grip':(38,39,43),'bande':(222,178,46),'verre':(38,92,150),'ecran':(24,66,48),'blanc':(178,183,190),'rouge':(176,42,34),
 'lumi':(255,70,50),'gant':(46,48,53),'doigts':(38,40,44),'velcro':(30,31,35),'manche':(86,92,64),'grenade':(78,92,52),'c4':(206,186,142),'cyan':(40,170,200),'kevlar':(58,66,74),'plaque':(84,92,74),'troue':(96,102,112),'reticule':(255,60,40),'rar1':(96,214,84),'rar2':(64,156,255),'rar3':(186,92,255),'rar4':(255,176,40),'etabli':(58,64,74),'sable':(168,146,104),'cuir':(112,74,44),'plateau':(150,98,54),'panneau':(74,82,94)}
METAL={'acier','noir','canon','clair','chargeur','rail','stries','event','troue','etabli','panneau'}
METAL|={'plaque'}
def noise(h,w,cell,rng):
    a=rng.random((int(h/cell)+3,int(w/cell)+3)); y,x=np.mgrid[0:h,0:w]/cell; yi,xi=y.astype(int),x.astype(int); fy,fx=y-yi,x-xi; fy=fy*fy*(3-2*fy); fx=fx*fx*(3-2*fx)
    return (a[yi,xi]*(1-fx)+a[yi,xi+1]*fx)*(1-fy)+(a[yi+1,xi]*(1-fx)+a[yi+1,xi+1]*fx)*fy-.5
def paint(m,w,h,face,rng,cyl=False):
    """w = longueur (px), h = hauteur (px) ; pour les faces latérales, w suit l'axe du canon"""
    c=np.ones((h,w,3))*np.array(MAT[m],float); y,x=np.mgrid[0:h,0:w].astype(float); L=np.zeros((h,w))
    L+=noise(h,w,7,rng)*13+rng.normal(0,2.2,(h,w))
    long=x if w>=h else y; short=y if w>=h else x; sl=max(w,h); ss=min(w,h)
    if m in METAL: L+=noise(h,w,2,rng)*7; L+=(rng.normal(0,1,sl)[(short if 0 else short).astype(int)%sl])*2.2
    if m=='bois':
        warp=noise(h,w,9,rng)*5; gr=np.sin((short+warp)*1.9+np.sin(long*.07)*1.4); L+=gr*13+noise(h,w,3,rng)*12; c*=1+.12*np.sin((short+warp)*.7)[...,None]
    if m in('olive','grenade','manche'): 
        n=noise(h,w,6,rng)+.6*noise(h,w,3,rng)
        if m=='manche': c[n>.17]=(62,70,46); c[n<-.2]=(118,114,80); c[(noise(h,w,5,rng)>.3)]=(44,46,34); L+=((x+y)%2)*5
    if m in CAM and m in MAT:   # camouflage : grandes taches à trois tons
        n=noise(h,w,15,rng)+.45*noise(h,w,6,rng); a_,b_=CAM[m]; c[n>.13]=a_; c[n<-.2]=b_
    if m=='cellules': L+=np.where((x%4<1)|(y%4<1),-26,10)
    if m=='rail': k=(long%5); L+=np.where(k<2,-20,12)
    if m=='stries': L+=np.where(x%3<1,-26,9)
    if m=='event':
        a,b=(x%11-5.5)/3.6,(y-h/2)/(max(h*.2,1.2)); hole=(a*a+b*b)<1
        if min(w,h)>8: L+=np.where(hole,-34,0); ring=((a*a+(b-.25)**2)<1.35)&~hole; L+=np.where(ring,15,0)
    if m=='troue' and w>4:
        hole=((x%5-2)**2+(y%5-2)**2)<2.6; L+=np.where(hole,-62,8)
    if m=='kevlar': L+=np.where(((x//2)+(y//2))%2<1,-7,5)
    if m=='panneau': hole=((x%6-2.5)**2+(y%6-2.5)**2)<1.6; L+=np.where(hole,-40,0)
    if m=='plateau':
        gr=np.sin((y+noise(h,w,9,rng)*5)*1.7); L+=gr*9+noise(h,w,3,rng)*12+np.where(y%12<1,-34,0)
    if m=='cannele': L+=np.where(x%4<1.5,-16,8)
    if m in('grip','doigts'): L+=np.where((x+y)%4<1,-14,0)+np.where((x-y)%4<1,-14,4)
    if m=='polymere': L+=rng.choice([0,0,0,7,-6],(h,w))
    if m=='chargeur' and h>12: L+=np.where((x%6)<1,-18,0)+np.where((x%6).astype(int)==1,12,0)
    if m=='bande' : c=np.where((((x+y)//5)%2>0)[...,None],c,np.array([34,33,32.])); L*=.6
    if m=='verre': 
        d=np.hypot(x-w*.35,y-h*.3)/max(w,h); c=np.array([30,60,110])+np.clip(1-d*1.6,0,1)[...,None]*np.array([90,150,130]); L*=.2
    if m=='ecran':
        c[:]=(12,34,26); L*=.3
        if w>5 and h>4: c[::2]*=1.25; c[h//2,1:-1]=(70,220,130); c[h//4,1:max(2,w//2)]=(70,220,130)
    if m in('lumi_v','lumi_a'): L=np.zeros((h,w))
    if m=='lumi': c[:]=(255,64,44); L=np.zeros((h,w))+np.clip(1-np.hypot(x-w/2,y-h/2)/max(w,h),0,1)*60-10
    if m=='gant': L+=np.where((x%9)<1,-12,0); 
    if m=='velcro': L+=np.where((x+y)%2<1,-6,6)
    if m=='c4': L+=noise(h,w,4,rng)*14
    if m=='grenade' and h>8: L+=np.where(y%6<1.2,-30,0)+np.where(x%5<1,-22,0)+np.where((y%6).astype(int)==2,10,0)
    # lumière cuite : dégradé + arêtes
    if face in('n','s','e','w') and not cyl: L+=(.5-y/max(1,h-1))*15
    if face=='u': L+=9
    if face=='d': L-=13
    if not m.startswith('lumi') and m not in('verre','ecran') and min(w,h)>3 and not cyl:
        hi=16 if m in METAL else 9; L[0]+=hi; L[:,0]+=hi*.5; L[-1]-=hi; L[:,-1]-=hi*.6
        if m in METAL|{'olive','bande'}:       # usure des arêtes
            for e in range(int((w+h)*.22)):
                if rng.random()<.6: L[0 if rng.random()<.75 else h-1,rng.integers(w)]+=rng.uniform(14,38)
                else: L[rng.integers(h),0 if rng.random()<.5 else w-1]+=rng.uniform(10,30)
    if m in METAL|{'olive'} and w>16 and h>5:   # rayures fines
        for _ in range(w//22): 
            i,j,k=rng.integers(h),rng.integers(w-6),rng.integers(3,7); L[i,j:j+k]+=rng.uniform(8,20)
    if m in('acier','olive','polymere') and w>=30 and h>=9 and not cyl and face in 'ew': # vis + ligne de joint
        for j in (3,w-5): L[h//2:h//2+2,j:j+2]-=26; L[h//2-1,j:j+2]+=18
        L[:,int(w*.62)]-=12
    if cyl and min(w,h)>3 and m!='verre': L[...]+=(np.where(short==0,-5,0)+np.where(short==ss-1,-5,0))
    if m.startswith(('rar','lumi')):
        a=np.clip(c+np.clip(1-np.hypot((x-w/2)/w,(y-h/2)/h),0,1)[...,None]*40,0,255); return np.dstack([a,np.full((h,w),36.)]).astype(np.uint8)
    if m=='reticule':
        im=np.zeros((h,w,4),np.uint8); q=np.hypot(x-w/2+.5,y-h/2+.5)/(w/2); on=((q>.74)&(q<1.))|(q<.16)|((np.abs(x-w/2+.5)<w*.04)&(q>.6)); im[on]=(255,70,46,36); return im
    a=np.clip(c+L[...,None],0,255); return np.dstack([a,np.full((h,w),255.)]).astype(np.uint8)
# ---------- matières réalistes (engins, batteries, projectiles et objets tenus) ----------
REEL=[False]
TON={'olive':(88,92,66),'tube':(80,84,62),'tubes':(76,80,60),'blinde':(88,92,68),'blinde2':(72,76,58),'coque':(150,152,150),'gris':(124,130,136),'gris2':(92,98,104),'dessous':(148,152,156),'etabli':(66,69,72),'acier':(96,99,102),'clair':(150,153,156),'noir':(36,37,39),'polymere':(44,45,48),'rouge':(132,44,36),'bande':(176,140,46),'laiton':(168,132,62),'blanc':(188,190,188),'caoutchouc':(30,30,31),'cable':(28,28,30),'toile_k':(104,98,72),'bois':(122,84,50)}
PEINTES={'olive','tube','tubes','blinde','blinde2','coque','gris','gris2','dessous','blanc','etabli'}
def paint_reel(m,w,h,face,rng,cyl=False):
    c0=np.array(TEINTE.get(m,TON.get(m,MAT.get(m,(120,120,120)))),float); y,x=np.mgrid[0:h,0:w].astype(float); c=np.ones((h,w,3))*c0; L=noise(h,w,34,rng)*9+rng.normal(0,1.3,(h,w)); side=face in 'nsew'; big=min(w,h); q=np.minimum(np.minimum(x,w-1-x),np.minimum(y,h-1-y))
    if m in PEINTES:
        L+=noise(h,w,11,rng)*5
        if side: L+=(.42-y/max(1,h-1))*10; bas=np.clip((y/max(1,h-1)-.62)/.38,0,1)*np.clip(.55+noise(h,w,7,rng)*1.6,0,1); c=c*(1-bas[...,None]*.30)+np.array((92,80,60.))*bas[...,None]*.30   # poussière du bas
        if face=='u': L+=7
        if big>=9 and not cyl:                              # tôle : bord éclairé, joint, rivets, coulures
            L[0]+=13; L[:,0]+=6; L[-1]-=13; L[:,-1]-=8
            if w>=44:
                for k in range(1,max(2,round(w/38))): j=int(w*k/max(2,round(w/38))); L[1:-1,j]-=17; L[1:-1,min(w-1,j+1)]+=7
            if w>=22 and h>=12:
                for i in(2,h-4):
                    for j in range(4,w-3,9): L[i,j]-=20; L[i-1,j]+=9
            if side:
                for _ in range(w//13): j=rng.integers(1,w-1); l=rng.integers(3,max(4,h//2)); i=rng.integers(0,max(1,h//3)); L[i:i+l,j]-=np.linspace(10,1,len(L[i:i+l,j]))
        ec=(q<1.1)&(noise(h,w,9,rng)>.17)&(rng.random((h,w))<.42)   # éclats de peinture sur les arêtes, métal nu
        if big>4 and not cyl: c[ec]=c[ec]*.45+np.array((96,90,80.))*.55; L[ec]*=.5
        if big>=14 and w>=34 and side and rng.random()<.6 and not cyl:                         # petit marquage au pochoir
            i,j=h//4,w-15; c[i:i+1,j:j+9:1]=c[i:i+1,j:j+9:1]*.35+np.array((214,210,196))*.65; c[i+2:i+3,j:j+6]=c[i+2:i+3,j:j+6]*.45+np.array((214,210,196))*.55
    elif m in('acier','clair','noir','rail','canon'):
        L+=rng.normal(0,1,h)[:,None]*3.2+noise(h,w,4,rng)*6
        if big>4 and not cyl: L[0]+=15; L[-1]-=13; L[:,0]+=6; L[:,-1]-=7
        if m!='noir': r=noise(h,w,6,rng); c[r>.3]=c[r>.3]*.72+np.array((104,72,48.))*.28
    elif m=='bande':
        st=(((x+y)//4.2)%2>0); c[~st]=(40,39,37); wear=noise(h,w,4,rng)+.5*noise(h,w,2.2,rng); c[wear>.2]=np.array((74,73,68.)); L*=.8
    elif m=='rouge': L+=noise(h,w,6,rng)*12; L+=np.where(q<1,-22,0)+np.where((q>=1)&(q<2),8,0)
    elif m=='event': st=(y%4<1.6); L+=np.where(st,-26,8); L[q<1]+=10
    elif m=='troue': L+=np.where(((x%4<2)&(y%4<2)),-40,6)
    elif m=='toile_k': L+=noise(h,w,6,rng)*16+np.where((x+y)%2<1,-4,3)+np.where(y%9<1,-14,0)
    elif m=='verre': d=np.hypot(x-w*.3,y-h*.2)/max(w,h); c[:]=(26,38,46); L=np.clip(1-d*2.2,0,1)*92+np.where(((x-y)%max(6,w)<max(1,w*.12)),12,0); L[q<1]-=8
    elif m=='cable': L+=(.5-y/max(1,h-1))*14
    elif m=='cellules': c[:]=(52,56,60); L+=np.where((x%4<1)|(y%4<1),-22,8)
    elif m=='caoutchouc': L+=np.where(x%4<1,-9,2)
    else: L+=noise(h,w,6,rng)*8; L[0]+=6; L[-1]-=8
    a=np.clip(c+L[...,None],0,255); return np.dstack([a,np.full((h,w),255.)]).astype(np.uint8)
TEINTE={}
_paint=paint
def paint(m,w,h,face,rng,cyl=False):
    if REEL[0] and not m.startswith(('lumi','rar')) and m not in('ecran','reticule','flash'): return paint_reel(m,w,h,face,rng,cyl)
    return _paint(m,w,h,face,rng,cyl)
def shape(pt,f):
    sx,sy,sz=pt['s']; return {'n':(sx,sy),'s':(sx,sy),'e':(sz,sy),'w':(sz,sy),'u':(sx,sz),'d':(sx,sz)}[f]
def flash_tex(rng,n=48):
    y,x=np.mgrid[0:n,0:n]; dx,dy=(x-n/2+.5)/(n/2),(y-n/2+.5)/(n/2); r=np.hypot(dx,dy); a=np.arctan2(dy,dx)
    sp=.42+.5*np.abs(np.cos(a*2.5+.4))**5+.12*np.cos(a*7); v=np.clip(1-r/sp,0,1); col=np.zeros((n,n,4),np.uint8)
    for t,cc in ((.02,(255,120,30)),(.16,(255,176,56)),(.34,(255,226,120)),(.55,(255,252,226))): col[v>t]=(*cc,40)
    return col
def scope_tex(n=256):
    y,x=np.mgrid[0:n,0:n]; r=np.hypot(x-n/2+.5,y-n/2+.5)/(n/2); im=np.zeros((n,n,4),np.uint8); im[r>.93]=(4,4,6,255); im[(r>.915)&(r<=.93)]=(24,26,30,255)
    q=np.abs(np.arange(n)-n/2+.5); l=(q>7)
    for s in (n//2-1,n//2): im[s,l&(q<n*.46)]=(8,8,10,255); im[l&(q<n*.46),s]=(8,8,10,255)
    for s in (-2,-1,0,1): im[n//2+s,(q>n*.24)&(q<n*.46)]=(8,8,10,255); im[(q>n*.24)&(q<n*.46),n//2+s]=(8,8,10,255)
    for k in range(1,6): im[n//2+k*10,n//2-4:n//2+4]=(8,8,10,255)
    return im
class Atlas:
    def __init__(s,size): s.n=size; s.im=np.zeros((size,size,4),np.uint8); s.items=[]
    def add(s,a): s.items.append(a); return len(s.items)-1
    def pack(s):
        s.uv=[None]*len(s.items); x=y=rowh=0
        for i in sorted(range(len(s.items)),key=lambda i:-s.items[i].shape[0]):
            h,w=s.items[i].shape[:2]
            if x+w>s.n: x=0; y+=rowh; rowh=0
            assert y+h<=s.n,'atlas plein'
            s.im[y:y+h,x:x+w]=s.items[i]; s.uv[i]=(x,y,w,h); x+=w; rowh=max(rowh,h)
FACE={'n':'north','s':'south','e':'east','w':'west','u':'up','d':'down'}
def bake(n):
    REEL[0]=n.startswith('vol_') and not n.startswith('vol_ic_mun') or n in MAIN
    try: return bake_(n)
    finally: REEL[0]=False
def bake_(n):
    """peint toutes les faces ; renvoie parties + atlas"""
    g=W[n]; rng=np.random.default_rng(abs(hash_(n)))
    parts=[dict(p) for p in g.p]; groups=[('arme',np.eye(3),np.zeros(3),parts)]
    if not n.startswith(('vol_','port_')): groups+=[(a,M,o,[dict(q) for q in ps]) for a,M,o,ps in arms(g)]
    for size in (128,256,512,1024):
        at=Atlas(size); rng=np.random.default_rng(hash_(n))
        try:
            for _,_,_,ps in groups:
                for p in ps:
                    p['f']={}
                    for f in 'nsewud':
                        if f in p['hide']: continue
                        a,b=shape(p,f); k=40 if p['m']=='reticule' else 2.3 if n in('vol_organe','vol_satellite') else 2.6 if n in('vol_canon','vol_marteau') else 3.4 if n in('vol_borne','vol_barriere','vol_voile','vol_guidage') else 5. if n.startswith(('vol_rampe','vol_tourelle','vol_antenne','vol_ciws','vol_lrm','vol_centre','vol_silo','vol_camion','vol_dague','vol_zircon','vol_noisetier','vol_porteur','vol_mat','vol_table','vol_reacteur','vol_relais','vol_largage','vol_sonde','vol_cammat','vol_operateur')) else (1.4 if n.startswith('vol_trappe') else PX); w,h=max(1,round(a*k)),max(1,round(b*k)); w,h=min(w,150),min(h,150); p['f'][f]=at.add(paint(p['m'],h,w,f,rng,p.get('cyl',0)).transpose(1,0,2) if f in 'ud' else paint(p['m'],w,h,f,rng,p.get('cyl',0)))
            extra={}
            if not g.simple: extra['flash']=at.add(flash_tex(rng))
            pass
            at.pack(); break
        except AssertionError: continue
    else: raise SystemExit('atlas '+n)
    return groups,at,extra
def hash_(n): 
    import zlib; return zlib.crc32(n.encode())
# ================= établi =================
g=W['etabli']=Gun(simple=True); g.nom='etabli'
g.b(0,0,-6.5,21,.8,13,'noir').pair(9.6,.8,-6,1.6,11.6,1.6,'etabli').pair(9.6,.8,4.4,1.6,11.6,1.6,'etabli').b(-5.4,1.6,-5.2,6.6,10.4,10.4,'etabli').b(5.8,1.6,-5,5.8,3.6,10,'olive').b(5.8,3.1,-5.1,3,.6,.2,'bande')
for i in range(3): g.b(-5.4,2.2+i*3.3,-5.55,5.9,2.9,.4,'polymere').b(-5.4,3.4+i*3.3,-5.95,2.4,.35,.4,'clair').b(-7.6,3.9+i*3.3,-5.7,.8,.5,.2,['rar2','rar3','rar4'][i])
g.b(5.8,5.3,-3.4,4.4,3,6.8,'olive').b(5.8,8.3,-3.5,4.5,.35,7,'olive').b(5.8,6.4,-3.55,1.2,.9,.2,'laiton')
g.b(0,12.4,-7,22,1.7,14,'plateau').b(0,12.2,-7.15,22.3,.5,14.3,'etabli').b(1.2,14.1,-5.6,12.4,.18,8.4,'ecran').b(1.2,14.05,-5.8,12.9,.16,8.8,'caoutchouc')
g.b(0,14,6,22,14,.9,'panneau').pair(10.7,14,5.8,.8,14.4,1.3,'etabli').b(0,27.8,5.8,22,.6,1.4,'etabli').b(0,27.6,1.4,15,.9,3,'noir').pair(6,27.6,3.6,.6,.7,2.6,'etabli').b(0,27.35,1.8,14,.3,2.2,'blanc')
g.b(-8.3,14.1,-5.6,3.2,1.3,4.2,'acier').b(-8.3,15.4,-5.4,2.8,2.2,1.3,'acier').b(-8.3,15.4,-3,2.8,2.2,1.3,'acier').cyl(-8.3,16.3,-7.6,.4,3.2,'clair').b(-8.3,16.1,-7.9,2.6,.3,.3,'clair')
g.b(-7.6,17.5,5.5,.7,7,.5,'acier').b(-7.6,24,5.5,2.4,1.1,.6,'acier').b(-5.4,18.5,5.5,.8,3.6,.6,'rouge').b(-5.4,22.1,5.5,.35,3,.4,'clair').b(-3.6,18.5,5.5,.8,3.6,.6,'bande').b(-3.6,22.1,5.5,.35,3,.4,'clair').b(-1.4,18,5.5,.7,4,.5,'caoutchouc').b(-.5,18,5.5,.7,4,.5,'caoutchouc').b(-.95,22,5.5,1.3,2.2,.5,'acier')
g.b(3.2,20,5.3,4.4,1.5,.7,'bois').b(3.6,21.4,5.4,6.2,.8,.5,'acier').b(1.6,18.4,5.4,1,2,.5,'bois2' if 'bois2' in MAT else 'bois').b(8.2,19,4.7,3.4,4.6,1.4,'polymere').b(8.2,19.5,4.55,2.8,3.4,.2,'ecran')
g.b(5.6,16.2,3.4,9,.4,2.6,'etabli')
for i in range(4): g.cyl(3+i*1.6,16.6,4.6,.5,1.6+.3*(i%2),'laiton','y')
g.cyl(9.2,14.1,-3,1.1,2.4,'olive','y').b(8.9,16.4,-3.2,.35,2.6,.35,'rouge',(0,0,12)).b(9.5,16.4,-2.8,.35,2.2,.35,'clair',(6,0,-10))

# ================= missiles, batteries =================
NOSE=[None,'olive','feu','poison','bande','noir','cyan','rouge','blanc','titane','laiton']; BAND=[None,'bande','rouge','olive','noir','clair','blanc','noir','rouge','cyan','rouge']
MAT.update({'feu':(226,104,34),'poison':(112,168,52),'coque':(158,163,168),'titane':(70,84,104),'tubes':(70,78,60)}); METAL|={'coque','tubes'}
def rocket(g,v,y0,ax='y',s=1.,bone='corps'):
    """fusée le long de +y"""
    g.on(bone); r=2.35*s; g.cyl(0,y0+1.4*s,0,r,14.6*s,'coque','y').cyl(0,y0,0,r*.72,1.6*s,'noir','y').cyl(0,y0+6*s,0,r*1.02,.4*s,'acier','y')
    g.b(0,y0+.6*s,-4.9*s,.4*s,5*s,9.8*s,'acier').b(0,y0+.6*s,-.2*s,9.8*s,5*s,.4*s,'acier').b(0,y0+13*s,-3.6*s,.3*s,2*s,7.2*s,'acier').b(0,y0+13*s,-.15*s,7.2*s,2*s,.3*s,'acier')
def nose(g,v,y0,s,bone):
    if v==9:
        g.on(bone); r=2.35*s; g.cyl(0,y0+9*s,0,r*1.03,1.3*s,BAND[v],'y').cyl(0,y0+16*s,0,r,1.*s,'noir','y').b(0,y0+17*s,-1.5*s,4.4*s,3*s,3*s,'titane').b(0,y0+20*s,-1.1*s,3*s,2.6*s,2.2*s,'titane').b(0,y0+22.6*s,-.7*s,1.6*s,2*s,1.4*s,'noir').pair(2.8*s,y0+17*s,-.2*s,2.4*s,2.6*s,.4*s,'noir'); return
    if v==10:
        g.on(bone); r=2.35*s; g.cyl(0,y0+9*s,0,r*1.03,1.3*s,BAND[v],'y').cyl(0,y0+16*s,0,r*1.12,1.2*s,'acier','y')
        for q_ in range(5): a_=np.radians(72*q_); X,Z_=np.cos(a_)*1.35*s,np.sin(a_)*1.35*s; g.cyl(X,y0+17.2*s,Z_,.85*s,2.2*s,'laiton','y').cyl(X,y0+19.4*s,Z_,.5*s,1.5*s,'noir','y').cyl(X,y0+20.9*s,Z_,.22*s,.8*s,'rouge','y')
        return
    g.on(bone); r=2.35*s; g.cyl(0,y0+9*s,0,r*1.03,1.3*s,BAND[v],'y').cyl(0,y0+16*s,0,r,1.8*s,NOSE[v],'y').cyl(0,y0+17.8*s,0,r*.78,1.7*s,NOSE[v],'y').cyl(0,y0+19.5*s,0,r*.5,1.4*s,NOSE[v],'y').cyl(0,y0+20.9*s,0,r*.22,.9*s,'acier','y')
for v in range(1,11):
    g=G(f'vol_ic_m{v}',simple=True); rocket(g,v,0); nose(g,v,0,1,'corps')
g=W['bloc_lanceur']=Gun(simple=True); g.nom='bloc_lanceur'
g.b(0,0,-11,22,2.2,22,'etabli').b(0,2.2,-9.5,19,1,19,'bande').b(0,2.6,-8.6,17.2,.8,17.2,'noir').pair(9.4,0,-10.6,2.6,3.2,2.6,'acier').pair(9.4,0,8,2.6,3.2,2.6,'acier').cyl(0,3.2,0,3.4,1.2,'acier','y').cyl(0,4.2,0,2.6,.5,'noir','y')
g=G('vol_rampe',simple=True); g.dy=0; g.on('mat')
g.pair(4.9,3.2,4.2,1.3,18.6,1.6,'olive').b(0,20.6,4.2,11,1.1,1.6,'olive').b(0,12.4,4.2,11,.9,1.4,'olive').b(0,3.4,6.4,4.6,13,1,'olive',(-14,0,0)).pair(3.3,12.3,1.4,1,1,3.4,'acier').pair(3.3,19.6,1.4,1,1,3.4,'acier').cyl(-6,3.6,5,.9,12,'acier','x').pair(3.4,6,6.8,.8,6,.8,'clair',(-14,0,0))
g=W['bloc_lanceur']
g.pair(7.2,3.2,3.6,1.6,1.8,3,'acier').b(-7.4,3.4,-8.2,4.4,5.4,3.2,'olive').b(-7.4,6,-8.55,3.6,2.3,.4,'ecran').b(-7.4,4.4,-8.5,3,1,.3,'clair').b(-5.7,9,-6.6,.3,5,.3,'noir').b(7.6,3.4,-8,3.6,3.4,5.4,'olive').b(7.6,5,-8.2,1.6,.7,.3,'rouge').b(7.6,6.8,-6.6,1.2,.9,1.2,'rouge')
g=W['vol_rampe']; rocket(g,1,4.4,bone='fusee')
for v in range(1,11): nose(g,v,4.4,1,f'n{v}')
for b_ in ('mat','fusee',*[f'n{v}' for v in range(1,11)]): g.piv[b_]=(0,3.6,5)
g=W['bloc_dca']=Gun(simple=True); g.nom='bloc_dca'
g.b(0,0,-10,20,2.4,20,'etabli').b(0,2.2,-9.2,18,.5,18.4,'bande').b(0,2.35,-8.3,16.6,.5,16.6,'noir').pair(9,0,-9.6,2.4,3.2,2.4,'acier').pair(9,0,7.2,2.4,3.2,2.4,'acier').cyl(0,2.4,0,6,1.5,'olive','y').cyl(0,3.8,0,5.2,.5,'noir','y').b(-7.6,2.6,5,2.6,3,3.4,'olive').b(-7.6,4.2,4.8,1.6,.9,.3,'ecran')
g=G('vol_tourelle',simple=True); g.dy=0; g.on('socle').cyl(0,4.1,0,4.8,1.6,'acier','y').b(0,5.6,-3.4,5,7.4,7,'olive').b(0,7,-3.8,3,2,.5,'ecran').b(0,10.2,-3.7,3.4,.8,.4,'bande').pair(2.7,9.2,-1.8,.6,4,3.8,'acier').b(0,12.9,1,1.2,3.6,1.2,'acier')
g.on('veille').b(0,16.4,-.4,8.4,3.8,.7,'coque',(12,0,0)).b(0,17.6,-1.6,.9,.9,1.4,'noir').b(0,20,.1,.5,1.6,.5,'lumi'); g.piv['veille']=(0,16.4,1.6); g.piv['tubes']=(0,11.2,0)
g.on('tubes').cyl(-3.4,11.2,0,1.2,6.8,'clair','x'); k_=0
for sx in(1,-1):
    for dy in(-2.05,2.05):
        for dx in(-1.85,1.85):
            k_+=1; X,Y=sx*5.6+dx,11.2+dy
            g.on('tubes').b(X,Y-1.85,-9.4,3.5,3.7,17.5,'tubes').b(X,Y-1.3,8,2.6,2.6,.6,'noir').b(X,Y-1.95,-7.6,3.65,3.9,.7,'acier').b(X,Y-1.95,3.4,3.65,3.9,.7,'acier')
            g.on(f't{k_}').b(X,Y-1.2,-9.9,2.4,2.4,1.1,'rouge'); g.piv[f't{k_}']=(0,11.2,0)
g=G('vol_balistique',simple=True)   # le nez vers -z
def lay(g):
    for p in g.p: p['c']=np.array([p['c'][0],p['c'][2],-p['c'][1]]); p['s']=p['s'][[0,2,1]] if not p.get('cyl') else np.array([p['s'][0],p['s'][2],p['s'][1]]); p['rot']=(0,0,p['rot'][1]) if p.get('cyl') else p['rot']; p['hide']='we' if p.get('cyl') else ''
rocket(g,1,-10)
for v in range(1,11): nose(g,v,-10,1,f'n{v}')
lay(g)
g=G('designateur',simple=True); g.b(0,-3.4,.3,1.5,4.2,2,'polymere',(-10,0,0)).b(0,.4,-3.4,2.6,2.6,6.6,'olive').b(0,.8,-3.7,1.7,1.7,.4,'verre').b(0,3,-2.4,1.3,1,3.6,'noir').b(0,1,3.2,1.9,1.5,.25,'ecran').b(1.4,1.5,-1,.3,.8,1.4,'rouge')

# ================= radar et aviation =================
MAT.update({'gris':(122,130,140),'gris2':(92,99,109),'dessous':(144,150,158)}); METAL|={'gris','gris2','dessous'}
g=W['bloc_radar']=Gun(simple=True); g.nom='bloc_radar'
g.b(0,0,-10,20,2.2,20,'etabli').b(0,2.2,-9,17.5,.8,17.5,'bande').pair(8.8,0,-9.7,2.4,3,2.4,'acier').pair(8.8,0,7.3,2.4,3,2.4,'acier').b(0,3,-3.4,10,8,9,'olive').b(0,11,-2.8,8.6,1.2,7.8,'acier').b(0,3.6,-7.4,12.5,3.2,4.2,'olive').b(0,6.6,-7.2,11.5,.6,3.4,'noir',(22,0,0)).b(0,7.4,-3.7,8,3.2,.5,'ecran').b(-3.8,7,-6.2,2.6,.5,1.6,'clair',(22,0,0)).b(2.6,7,-6.2,1,.6,1,'rouge',(22,0,0)).b(4.4,7,-6.2,1,.6,1,'lumi',(22,0,0))
g.pair(5.1,4.4,-2,.4,4.4,6,'event').b(0,4.4,5.5,7,5,.5,'event').cyl(0,12.2,1,2.2,5.6,'acier','y').cyl(0,17.6,1,3,1.4,'olive','y').cyl(0,19,1,1.7,2,'noir','y').b(6.6,3,4.6,2.6,6.4,3.4,'olive').b(7.4,9.4,6,.35,11,.35,'noir').b(-6.6,3,4.4,2.4,3,3.6,'noir')
g=G('vol_antenne',simple=True)
g.cyl(0,-1.6,0,1.5,1.8,'noir','y').b(0,0,-1,4.4,2,2.4,'olive').b(0,1.2,-.2,1.2,3.4,1.2,'acier')
for n_,x,z,r_ in(('corps',0,-1.6,0),('aile_d',4.6,-2.3,16),('aile_g',-4.6,-2.3,-16),('aile_d',9,-4.3,30),('aile_g',-9,-4.3,-30)): g.on(n_).b(x,.8,z,4.9,7.4-abs(x)*.22,.7,'coque',(0,r_,0)).b(x,2.4,z+.5,4.4,.5,.6,'gris2',(0,r_,0)).b(x,5.4-abs(x)*.12,z+.5,4.4,.5,.6,'gris2',(0,r_,0))
g.piv['aile_d']=(2.4,0,-1.3); g.piv['aile_g']=(-2.4,0,-1.3)
g.on('corps').b(0,8.4,-1.4,.7,.9,.7,'lumi').on('cornet').b(0,.6,-8.6,.6,.6,7.4,'acier').b(0,.6,-9.8,1.8,2.6,1.4,'noir'); g.piv['cornet']=(0,.9,-1.2)
def cy2(g,x,*a): g.cyl(x,*a).cyl(-x,*a)
g=G('vol_avion',simple=True)   # biréacteur d'appui à ailes droites
g.cyl(0,0,-13,1.75,23,'gris').cyl(0,-.1,-15.6,1.3,2.8,'gris2').cyl(0,-.7,-17.6,.5,3,'noir').cyl(0,.2,9.6,1.15,4.4,'gris').b(0,1.2,-10.4,1.9,1.3,5,'verre').b(0,1.1,-5.6,1.7,1,5,'gris').b(0,-.7,-3.4,33,.7,5.6,'gris').pair(16,-.6,-3,3.4,.6,4.4,'gris2',(0,0,0)).b(0,-.55,2,30,.35,1.2,'gris2')
cy2(g,4,-1.4,-4.6,.9,7,'gris2'); cy2(g,3.1,2.5,3.4,1.75,6.4,'gris2'); cy2(g,3.1,2.5,3.1,1.45,.4,'noir'); cy2(g,3.1,2.5,9.6,1.2,1,'noir'); g.pair(1.7,1.2,4.6,1.2,1.4,3.4,'gris').b(0,.4,10.6,13.4,.5,3.2,'gris').pair(6.6,-.6,10.4,.5,5.4,3.6,'gris').pair(6.6,3.4,10.4,.6,1.4,3.6,'rouge')
for x in(7,9.6,12.2): cy2(g,x,-1.6,-4,.45,5,'blanc')
g=G('vol_bombardier',simple=True)   # quadriturbopropulseur à ailes en flèche et hélices contrarotatives (Tu-95)
g.cyl(0,0,-21,1.95,40,'dessous').cyl(0,-.1,-22.8,1.6,1.9,'dessous').cyl(0,-.3,-24.2,1.1,1.5,'verre').cyl(0,-.3,-25,.6,.9,'dessous').b(0,1.35,-20.6,2.3,1,2.4,'verre').b(0,1.3,-18.2,2.1,.8,3,'dessous').cyl(0,.35,18.6,1.45,3.6,'dessous').cyl(0,.35,22,1.05,1.6,'verre').pair(.35,.2,23.4,.2,.2,2,'noir').cyl(0,-1.7,-15,1.2,3.2,'gris2')
g.b(0,-1.93,-6,3,.5,11.4,'noir')
for s_ in(1,-1):
    g.b(s_*11,.5,-1.2,25,.75,6,'dessous',(0,-s_*35,0)).b(s_*11.6,.42,2.2,22.6,.5,1.7,'gris',(0,-s_*35,0)).b(s_*21.4,.55,6.4,1.5,.65,5.6,'rouge',(0,-s_*35,0)).b(s_*4.9,.9,16.2,10.4,.5,3.5,'dessous',(0,-s_*38,0))
    for x,z in((6.3,-10.4),(12.9,-5.9)):
        g.cyl(s_*x,.1,z,1.12,8.4,'dessous').cyl(s_*x,.1,z-.35,.95,.4,'noir').cyl(s_*x,-.9,z+1.1,.5,5.6,'noir').cyl(s_*x,.1,z-2.5,.5,2.2,'clair').cyl(s_*x,.1,z-3.1,.28,.7,'clair')
    g.cyl(s_*6.3,-.55,-2,1.3,10,'dessous').cyl(s_*6.3,-.55,7.8,.8,1.5,'dessous')
g.b(0,1.4,11.4,.7,9.2,5.6,'dessous',(26,0,0)).b(0,9.6,14.5,.8,1.2,5,'rouge',(26,0,0)).b(0,.9,6.8,.6,2.2,6,'dessous',(-14,0,0))
k_=0
for s_ in(1,-1):
    for x,z in((6.3,-10.4),(12.9,-5.9)):
        for dz,a in((-1.1,0),(-2.,45)):
            k_+=1; n_=f'h{k_}'; g.on(n_).b(s_*x,.1-3.7,z+dz,.62,7.4,.16,'noir',(0,0,a)).b(s_*x,.1-3.7,z+dz,.62,7.4,.16,'noir',(0,0,a+90))
            for q_ in(0,90,180,270): r_=np.radians(a+q_); g.b(s_*x+np.sin(r_)*3.45,.1+np.cos(r_)*3.45-.3,z+dz-.01,.64,.6,.18,'bande',(0,0,-a-q_))
            g.piv[n_]=(s_*x,.1,z+dz)
for s_,n_ in((1,'porte_d'),(-1,'porte_g')): g.on(n_).b(s_*.76,-2.12,-6,1.52,.22,11.4,'dessous'); g.piv[n_]=(s_*1.52,-2,0)
g=G('vol_bombe_lourde',simple=True)
g.cyl(0,0,-7,2.6,11,'olive').cyl(0,0,4,2.1,2,'olive').cyl(0,0,6,1.5,2.4,'olive').cyl(0,0,2.6,2.66,.5,'acier').cyl(0,0,-5.4,2.66,.5,'acier').b(0,-.15,5.2,8,.3,4.4,'acier').b(0,-4,5.2,.3,8,4.4,'acier').pair(3.9,-3.9,6.4,.3,7.8,3.2,'olive').b(0,3.7,6.4,7.8,.3,3.2,'olive').b(0,-4,6.4,7.8,.3,3.2,'olive').b(0,2.5,-3,.6,.8,1,'noir').b(0,2.5,1,.6,.8,1,'noir')
for v in range(1,9): g.on(f'n{v}').cyl(0,0,-9,2.15,2,NOSE[v]).cyl(0,0,-10.4,1.45,1.4,NOSE[v]).cyl(0,0,-11.3,.7,.9,'acier').cyl(0,0,-2.2,2.68,.9,BAND[v])
g=G('vol_drone',simple=True)   # aile delta à hélice propulsive
g.cyl(0,0,-9,1.3,14,'gris').cyl(0,0,-10.6,.85,1.8,'rouge').cyl(0,0,5,1,2,'noir')
for s in(1,-1): g.b(s*4.6,-.25,-3.6,9.6,.5,6.4,'gris',(0,-s*34,0)).b(s*8.4,-1.2,1.6,.4,3.4,3,'gris2')
g.on('helice').b(0,-3.4,7.1,.7,6.8,.25,'noir').cyl(0,0,6.8,.5,.9,'clair')
g=G('vol_reco',simple=True)   # drone d'observation à grandes ailes
g.cyl(0,0,-9,1.2,16,'dessous').cyl(0,.5,-11,1.55,4.6,'dessous').cyl(0,-1.5,-9.2,.9,1.6,'noir').cyl(0,-1.5,-9.5,.6,.4,'verre').b(0,.5,-2.6,38,.45,2.8,'dessous').cyl(0,.2,7,.9,1.4,'noir')
for s in(1,-1): g.b(s*2.6,.8,5.2,.4,5.6,2.4,'gris',(0,0,-s*38))
g.on('helice').b(0,-2.6,8.7,.6,5.6,.25,'noir')
g=G('vol_bombe',simple=True); g.cyl(0,0,-4,1.6,7,'olive').cyl(0,0,-5.4,1.1,1.6,'olive').cyl(0,0,-6.2,.6,.9,'clair').cyl(0,0,-3,1.64,.6,'bande').cyl(0,0,3,1,2.4,'olive').b(0,-.12,3,5,.25,3,'acier').b(0,-2.5,3,.25,5,3,'acier')
g=G('tablette',simple=True); g.b(0,-1.6,-.2,9.6,7.2,1.1,'polymere',(-12,0,0)).b(0,-.7,-.5,7.6,5.4,.4,'ecran',(-12,0,0)).pair(4.9,-1.8,-.5,.9,7.6,1.6,'caoutchouc',(-12,0,0)).b(0,-1.35,-.55,1.4,.4,.4,'rouge',(-12,0,0)).b(3.6,5.6,.6,.5,3,.5,'noir')

g=G('vol_c4',simple=True); g.dy=0; g.p=[dict(p) for p in W['c4'].p]
g=G('leurres',simple=True); g.b(0,-3,-3,7,6,6,'olive')
for x in(-2.1,0,2.1):
    for z in(-1.7,.4): g.b(x,3,z-.7,1.6,.7,1.6,'rouge' if (x+z)>0 else 'laiton')
g.b(0,-1.4,-3.3,5,2.2,.4,'bande')
g=G('brouilleur',simple=True); g.cyl(0,0,-7,2,12,'gris').cyl(0,0,-8.6,1.5,1.7,'cyan').cyl(0,0,-9.4,.8,.9,'noir').cyl(0,0,5,1.5,1.8,'gris2').b(0,1.8,-2.6,1.2,1.2,5,'acier').cyl(0,0,-3.6,2.05,.6,'bande').b(0,-3.4,-1,.4,1.8,2.6,'noir').b(3,-.2,1,2.4,.3,3,'gris2').b(-3,-.2,1,2.4,.3,3,'gris2')

# ================= batteries entières (socle compris), affichées en grand =================
def fond(dst,src,k=1.,h=0,bone='fixe',only=None): W[dst].p+=[{**p,'c':p['c']*k+np.array([0,h,0]),'s':p['s']*k,'bone':bone} for p in W[src].p]
fond('vol_rampe','bloc_lanceur'); g=W['vol_rampe']; g.par={}; g.vide={}
g.on('fixe').b(9.2,2.6,8.4,1.6,5,1.6,'acier').b(-9.2,2.6,8.4,1.6,5,1.6,'acier').cyl(3.6,3.4,-8.6,.5,6,'noir').cyl(-3,3.4,-8.6,.5,6,'noir')
g.on('gyro').b(7.6,7.7,-6.7,1.5,1.3,.5,'lumi').b(7.6,7.7,-6.2,1.5,1.3,.5,'noir'); g.piv['gyro']=(7.6,8,-6.2)
W['vol_tourelle'].p=[{**p,'bone':'corps' if p['bone']=='socle' else p['bone']} for p in W['vol_tourelle'].p]
fond('vol_tourelle','bloc_dca'); g=W['vol_tourelle']; g.vide={'tour':(0,0,0)}; g.par={b_:'tour' for b_ in ('corps','veille','tubes',*[f't{k}' for k in range(1,9)])}
g.on('fixe').b(7.4,2.6,5.4,2.8,2.4,3.2,'olive').cyl(5.4,3.3,6.6,.4,2,'noir','x')
a_=W['vol_antenne']; pv_={k:tuple(np.array(v)*1.25+np.array([0,21.6,0])) for k,v in a_.piv.items()}
a_.p=[{**p,'c':p['c']*1.25+np.array([0,21.6,0]),'s':p['s']*1.25} for p in a_.p]; a_.piv=pv_; a_.dy=0; a_.vide={'tour':(0,21.6,0)}; a_.par={b_:'tour' for b_ in('corps','aile_d','aile_g','cornet')}
fond('vol_antenne','bloc_radar')
W['bloc_socle']=Gun(simple=True); W['bloc_socle'].nom='bloc_socle'; W['bloc_socle'].b(0,0,-7,14,2,14,'etabli').b(0,2,-5,10,1,10,'noir')
g=G('nuee_drones',simple=True)
for x_,y_,z_ in((0,2.4,-4),(-5.4,-.6,2.4),(5.4,-.6,2.4)): g.p+=[{**p,'c':p['c']*.62+np.array([x_,y_,z_]),'s':p['s']*.62,'bone':'corps'} for p in W['vol_drone'].p]

# ================= débris =================
MAT.update({'brule':(40,38,37),'suie':(64,60,58)}); METAL|={'brule','suie'}
g=G('vol_debris',simple=True); g.dy=0
g.on('d1').b(0,-.4,-3,13,.8,6,'gris').b(7.6,-.3,-2.2,2.4,.6,4.4,'brule',(0,18,0)).b(-5,-.55,1.8,4,.5,1.4,'gris2').b(4,.3,-1.4,2.6,.3,2,'suie',(0,30,0)).b(8.8,-.2,-.4,1.8,.2,.4,'clair',(0,-24,12))
g.on('d2').cyl(0,0,-4.5,2.6,8,'gris').cyl(0,0,3.4,2.4,.6,'brule').cyl(0,0,-5,2.3,.7,'brule').b(1.6,1.2,-3,1.6,.5,3,'suie',(0,0,-40)).b(-1.2,-1,4,.4,.4,2.6,'clair',(10,16,0)).b(1,.4,4,.3,.3,3.2,'noir',(-12,-20,0))
g.on('d3').cyl(0,0,-4,1.7,7.4,'gris2').cyl(0,0,-4.4,1.4,.6,'noir').cyl(0,0,3.2,1.2,1.4,'brule').b(0,-3.4,-5,.8,6.8,.2,'noir',(0,0,24)).b(2.2,-.2,-5,4,.7,.2,'noir',(0,20,-30)).b(0,1.4,-1,1.4,1,3,'suie')
g.on('d4').b(0,-.3,-3,8.4,.6,5.2,'gris').b(4.9,-.35,-2.6,1.6,.7,4.6,'rouge').b(-4.8,-.25,-1.6,2,.5,2.8,'brule',(0,26,0))
g.on('d5').b(0,-.2,-2.4,4.6,.35,4.6,'gris2',(8,14,0)).b(2.2,.5,-1.2,2.6,.3,3,'suie',(0,10,38)).b(-2,.2,1,1.8,.3,2,'brule',(-22,0,0))
g.on('d6').b(0,-.25,-3,8,.5,5.6,'gris',(0,24,0)).b(4,-.9,.6,.4,2.6,2.4,'gris2').b(-3.6,-.2,-2,1.8,.5,2.4,'brule',(0,-12,0))
g.on('d7').cyl(0,0,-4,2.2,7,'coque').cyl(0,0,-1,2.26,.9,'bande').cyl(0,0,2.8,2,.8,'brule').b(0,1.8,.4,.35,2.8,3,'acier').b(2.6,-.2,.4,2.6,.35,3,'acier').b(-1,1.4,-4,1.6,.4,1.8,'suie',(0,0,30))
g.on('d8').b(0,-1,-1.6,3.2,2,3.2,'brule',(12,30,8)).b(1.6,-.2,.6,2,1.2,1.8,'suie',(0,50,20)).b(-1.4,.2,-.4,1.6,1,2.2,'gris2',(20,-16,0)).b(.4,.8,0,.3,2.6,.3,'noir',(18,0,24))

# ================= v15 : objets, engins et batteries =================
MAT.update({'tube':(74,82,62),'fum1':(214,214,220),'therm':(186,60,44),'croix':(40,150,84),'toile':(196,190,170)}); METAL|={'tube'}
canister('grenade_fumigene','polymere','blanc'); canister('grenade_incendiaire','therm','laiton')
def rond(g): g.cyl(0,0,0,5.2,1.6,'olive','y').cyl(0,1.5,0,4.4,.5,'noir','y').cyl(0,1.9,0,2.2,.8,'acier','y').cyl(0,2.6,0,1.1,.3,'rouge','y').cyl(0,.5,0,5.28,.35,'acier','y').b(4.6,.5,-.7,1.6,.6,1.4,'acier'); return g
rond(G('mine',simple=True)); g=G('vol_mine',simple=True); g.dy=0; rond(g)
g=G('trousse',simple=True); g.b(0,-2.6,-3,8.4,6,4,'toile').b(0,-2.7,-3.1,8.7,.6,4.2,'velcro').b(0,1.1,-3.12,8.7,.5,4.3,'velcro').b(0,-.9,-3.2,3.4,1.1,.25,'croix').b(0,-2.05,-3.2,1.1,3.4,.25,'croix').b(0,3.4,-1.6,3.4,.6,1,'velcro').pair(1.5,2.9,-1.6,.6,1.,1.,'velcro')
g=G('enregistreur',simple=True); g.b(0,-3.4,-.6,8.4,7.6,3.4,'polymere').b(0,-1.6,-1.3,6.6,4.2,1.9,'olive').b(-.9,-.7,-1.5,4.2,2.9,.4,'ecran').pair(4.3,-3.6,-.5,1,8,3.8,'caoutchouc').b(2.4,.9,-1.55,.7,.7,.4,'rouge').b(2.4,-.6,-1.55,.7,.7,.4,'laiton').b(0,4.2,.4,5.2,.9,1.1,'noir').b(3.2,4.4,1.2,.4,4.2,.4,'noir')
g=G('manuel',simple=True); g.b(0,-3.6,-1,6.6,8.8,1.7,'olive').b(.35,-3.3,-.75,6.3,8.2,1.2,'toile').b(0,-3.6,-1.1,6.7,8.9,.25,'olive').b(0,1.5,-1.25,4.2,1.8,.2,'bande').b(0,-1.6,-1.25,3.4,.5,.2,'laiton').b(-3.2,-3.6,-1.1,.5,8.9,1.95,'noir')
def quadri(g):   # quadricoptère FPV : châssis carbone, 4 moteurs, charge creuse dessous
    g.b(0,0,-3.6,2.4,.5,7.2,'noir').b(0,.5,-2.6,2.2,1.3,4.6,'polymere').b(0,1.8,-1.8,1.7,1.2,3.2,'olive').b(0,1.1,-3.9,1.3,1.1,1.2,'gris2').b(0,1.35,-4.05,.8,.8,.2,'verre').b(0,2.9,1.2,.2,2.6,.2,'noir').b(0,5.3,1.1,.6,.4,.6,'rouge')
    for s_ in(1,-1):
        for z_ in(-3.6,3.6): g.b(s_*2.5,.1,z_*.5-.45,6,.45,.9,'noir',(0,s_*(38 if z_<0 else -38),0)).cyl(s_*4.4,.3,z_,.75,1.1,'clair','y')
    g.cyl(0,-1.5,-4.6,1.25,6.6,'laiton').cyl(0,-1.5,-6.2,.85,1.7,'acier').cyl(0,-1.5,2,.7,1.4,'olive'); return g
quadri(G('drone_fpv',simple=True)); g=quadri(G('vol_fpv',simple=True)); k_=0
for s_ in(1,-1):
    for z_ in(-3.6,3.6): k_+=1; g.on(f'h{k_}').b(s_*4.4,1.5,z_-.3,5.4,.14,.6,'gris2').b(s_*4.4,1.5,z_-2.7,.6,.14,5.4,'gris2'); g.piv[f'h{k_}']=(s_*4.4,1.5,z_)
g.on('bobine').cyl(-1.4,.9,2.6,1.3,2.8,'blanc','x').cyl(-1.6,.9,2.6,1.5,.3,'noir','x').cyl(1.3,.9,2.6,1.5,.3,'noir','x')
g=G('port_vision',simple=True)   # lunettes thermiques relevées sur un bandeau
g.pair(4.35,28.2,-4.6,.4,1.3,9.2,'velcro').b(0,28.2,4.3,9,1.3,.4,'velcro').b(0,32.2,-4.6,1.4,.4,9.2,'velcro').b(0,28,-5.1,8.8,1.6,.7,'polymere').b(0,29.6,-5.5,2.2,2,1,'acier').b(0,26.3,-6.4,1.1,2.4,1.6,'polymere')
for x_ in(1.75,-1.75): g.cyl(x_,27.2,-8.4,1.25,3.6,'polymere').cyl(x_,27.2,-8.7,1.42,.7,'noir').cyl(x_,27.2,-8.75,1.05,.1,'verre').cyl(x_,27.2,-5.6,1.1,.9,'caoutchouc')
g=G('vol_ic_roq',simple=True); rocket(g,1,0,s=.8); g.cyl(0,12.6,0,1.9,2,'bande','y').cyl(0,14.6,0,1.4,1.6,'olive','y').cyl(0,16.2,0,.7,1.2,'laiton','y')
g=G('vol_roquette_sol',simple=True); g.cyl(0,0,-7,1.3,13,'tube').cyl(0,0,-8.6,1.05,1.7,'olive').cyl(0,0,-9.9,.7,1.4,'olive').cyl(0,0,-10.6,.35,.8,'laiton').cyl(0,0,-6.4,1.34,.6,'bande').cyl(0,0,6,1.05,.8,'noir').b(0,-.12,2.6,6,.24,3.2,'acier').b(0,-3,2.6,.24,6,3.2,'acier')
# --- tourelle gatling de défense rapprochée ---
g=G('vol_ciws',simple=True); g.dy=0; fond('vol_ciws','bloc_dca')
g.on('corps').cyl(0,4.1,0,5,1.8,'acier','y').b(0,5.8,-3.6,7,3.4,7.8,'olive').b(0,7,-3.8,4,1,.4,'bande').pair(4.2,6.6,-2.6,1.3,8.6,5.4,'olive').pair(4.95,8.4,-1.6,.3,4.4,3.2,'event').b(5.6,7,.4,1.4,4,3.6,'noir').cyl(-5.9,8,-.8,2.1,1.6,'tube','x').b(0,6.2,3.8,5,5,2.6,'tube').b(0,8,6.3,3.2,1.6,.25,'ecran')
g.on('tubes').cyl(-3.4,12,0,1.2,6.8,'clair','x').b(0,9.8,-4.4,4.8,4.6,9.4,'gris').b(0,10.4,4.8,3.8,3.4,2,'noir').cyl(0,17.6,-.8,2.5,3.2,'blanc').cyl(0,17.6,-1.5,2.1,.9,'blanc').b(0,14.2,-.4,2.6,2,3.6,'gris2').b(2.7,11,-5.4,1.1,1.4,1.6,'polymere').b(2.7,11.3,-5.55,.7,.8,.2,'verre').cyl(-3,10.2,-5,.8,6,'laiton')
g.on('barillet').cyl(0,12,-6.6,1.75,2.4,'acier').cyl(0,12,-12.4,1.7,.7,'acier').cyl(0,12,-18.6,1.65,.8,'clair').cyl(0,12,-19.4,.5,14,'acier')
for i_ in range(6): a_=np.radians(60*i_); g.cyl(np.cos(a_)*1.12,12+np.sin(a_)*1.12,-20.4,.4,15.4,'canon')
for b_ in('tubes','barillet'): g.piv[b_]=(0,12,0)
g.vide={'tour':(0,0,0)}; g.par={'corps':'tour','tubes':'tour','barillet':'tubes'}
g.on('fixe').b(-7.4,2.6,-7.4,3,4,3.4,'olive').b(-7.4,4.6,-7.6,2,1.2,.3,'laiton')
# --- lance-roquettes multiple ---
g=G('vol_lrm',simple=True); g.dy=0; fond('vol_lrm','bloc_lanceur')
g.p=[p for p in g.p if not(abs(p['c'][0])<3.6 and abs(p['c'][2])<3.6 and p['c'][1]>3)]
g.on('corps').cyl(0,3.2,0,5,1.8,'acier','y').b(0,5,-4,8.4,2.4,8,'olive').pair(4.6,6.6,-2.4,1.4,6.4,4.8,'olive').b(0,7,2.2,5,2.6,2.4,'noir').cyl(0,7,-3.6,.7,4.6,'clair')
g.on('tubes').cyl(-4.6,11,0,1.1,9.2,'clair','x').b(0,8.2,-1.2,9.2,1.,8,'acier').b(0,8.9,7.6,11,8.4,.8,'tube').b(0,8.9,-9.4,11.4,8.6,.8,'olive').b(0,8.9,-1,11.4,8.6,.8,'olive').b(0,17.4,-9,1.,.8,17,'acier').pair(5.5,8.9,-9,.5,8.4,17,'tube')
k_=0
for j_ in range(3):
    for i_ in range(4):
        k_+=1; X,Y=(i_-1.5)*2.6,10.4+j_*2.7; g.on('tubes').cyl(X,Y,-10.6,1.22,18.8,'tube').cyl(X,Y,-10.66,1.,.1,'noir'); g.on(f't{k_}').cyl(X,Y,-11,.95,1.4,'olive').cyl(X,Y,-11.6,.5,.7,'laiton'); g.piv[f't{k_}']=(0,11,0)
g.piv['tubes']=(0,11,0); g.vide={'tour':(0,0,0)}; g.par={b_:'tour' for b_ in('corps','tubes',*[f't{k}' for k in range(1,13)])}

# ================= v16 : seconde génération de batteries, livrées et voyants =================
MAT.update({'blinde':(92,100,62),'blinde2':(74,80,56),'cellules':(58,64,72),'lumi_v':(70,255,110),'lumi_a':(255,176,40)}); METAL|={'blinde2','cellules'}
LIVREES=['olive','desert','arctique','nuit']
TEINTES={'olive':{},
 'desert':{'olive':(158,138,102),'tube':(148,128,94),'tubes':(150,130,96),'blinde':(158,138,102),'blinde2':(136,118,88),'coque':(174,160,130),'gris':(158,142,112),'gris2':(126,112,86),'etabli':(104,94,78),'toile_k':(132,116,84)},
 'arctique':{'olive':(174,180,182),'tube':(162,168,171),'tubes':(164,170,173),'blinde':(174,180,182),'blinde2':(146,153,157),'coque':(190,194,195),'gris':(166,172,176),'gris2':(132,139,144),'etabli':(94,100,106),'toile_k':(142,146,142)},
 'nuit':{'olive':(56,59,62),'tube':(50,53,56),'tubes':(51,54,57),'blinde':(56,59,62),'blinde2':(46,48,51),'coque':(84,88,92),'gris':(70,74,78),'gris2':(54,57,61),'etabli':(42,44,47),'toile_k':(52,53,50)}}
def bake_livree(n,l):
    TEINTE.clear(); TEINTE.update(TEINTES[l])
    try: return bake(n)
    finally: TEINTE.clear()
def voyant(g,x,y,z):
    g.on('fixe').b(x,y,z,.45,3.4,.45,'noir').b(x,y+3.2,z-.35,1.2,.4,1.15,'acier').b(x,y+5.2,z-.35,1.2,.35,1.15,'noir')
    for b_,m_ in(('lampe_v','lumi_v'),('lampe_a','lumi_a'),('lampe_r','lumi')): g.on(b_).b(x,y+3.6,z-.25,.95,1.6,.95,m_)
def chassis(n):   # plateforme basse à pans coupés, quatre vérins stabilisateurs qui se déploient
    g=G(n,simple=True); g.dy=0; g.on('fixe').b(0,.4,-10.5,15,2.4,21,'blinde2').b(0,.4,-7,21,2.4,14,'blinde2').pair(9.1,.45,-9.1,5,2.3,5,'blinde2',(0,45,0)).pair(9.1,.45,4.1,5,2.3,5,'blinde2',(0,45,0)).b(0,2.8,-8.6,14.5,.35,17.2,'noir').b(0,2.75,-10.55,9,.3,.8,'bande').b(0,2.75,9.7,9,.3,.8,'bande').pair(10.1,2.75,-4.5,.8,.3,9,'bande')
    g.b(0,1,-10.9,4,1.2,.5,'ecran').pair(5.6,1,-10.8,2.2,1.1,.4,'event')
    for s_,b_ in((1,'pied_d'),(-1,'pied_g')):
        for z_ in(-7.4,5.4): g.on(b_).b(s_*11.8,1.1,z_,7.4,1.1,2,'acier').b(s_*14.8,-.1,z_+.35,1.3,3.4,1.3,'clair').cyl(s_*14.8,-.1,z_+1,1.9,.5,'noir','y').cyl(s_*14.8,3.1,z_+1,.95,.7,'rouge','y')
    return g
# --- rampe : conteneur blindé à deux coquilles, qui s'ouvre avant le tir ---
g=chassis('vol_rampe2'); voyant(g,-9.2,2.8,7.2)
g.on('fixe').b(0,3,-4.6,8.6,.9,9.4,'troue').b(-7.9,3,-8.6,4.4,5.2,4.6,'blinde').b(-7.9,5.2,-9.05,3.4,2.2,.5,'ecran').b(-7.9,3.8,-9,3.2,.8,.4,'clair').b(7.9,3,-8.4,4,3.4,5,'blinde').b(7.9,4.4,-8.7,1.8,.8,.3,'rouge').pair(7.6,3,3.8,2.2,5.2,4.4,'blinde').pair(5.2,3.4,6.6,1.2,1.2,3,'clair').cyl(-6.6,3.6,5,1.1,13.2,'acier','x')
g.on('mat').b(0,3.4,5.1,12.6,18.4,1.5,'blinde').pair(5.1,3.4,6.4,1.1,17.6,1.2,'blinde2').b(0,6.4,6.5,4.2,9.6,.9,'event').b(0,20.6,3.4,12.8,1.3,3.4,'blinde2').pair(2.9,18.6,1.2,.9,.9,4.4,'acier').pair(2.9,9.4,1.2,.9,.9,4.4,'acier').pair(3.6,4.2,7.4,1.,7.5,1.,'clair',(-13,0,0))
for s_,b_ in((1,'porte_d'),(-1,'porte_g')):
    g.on(b_).b(s_*5.75,3.9,-5,.75,15.6,10,'blinde').b(s_*2.95,3.9,-5.7,6.3,15.6,.75,'blinde').b(s_*6.2,6,-4,.3,10.6,7.6,'blinde2').b(s_*6.35,9.4,-2.6,.2,3,4.6,'event').b(s_*2.95,19.3,-5.8,6.4,.5,.95,'bande').b(s_*2.95,4.2,-5.95,5.6,.7,.35,'bande').b(s_*.75,8.6,-5.95,.8,3.4,.4,'clair').b(s_*3.4,15,-5.95,3.4,2.2,.25,'blinde2')
    g.piv[b_]=(s_*5.9,0,4.9)
rocket(g,1,4.4,bone='fusee')
for v in range(1,11): nose(g,v,4.4,1,f'n{v}')
for b_ in('mat','fusee',*[f'n{v}' for v in range(1,11)]): g.piv[b_]=(0,3.6,5)
g.par={'porte_d':'mat','porte_g':'mat'}
# --- DCA : bloc unique de huit cellules, radar à panneau ---
g=chassis('vol_tourelle2'); voyant(g,9.2,2.8,7.6); g.on('fixe').b(-8.4,3,5.4,3.2,3,3.6,'blinde').b(-8.4,4.2,5.1,2.2,1,.4,'ecran')
g.on('corps').cyl(0,2.9,0,6.4,1.3,'acier','y').b(0,4.1,-4.4,8.2,2.6,8.8,'blinde2').pair(3.4,5.6,-3.2,1.8,7.4,6.4,'blinde').pair(4.4,7,-2,.4,4,4,'event').b(0,5.6,2.4,5,4.4,2.6,'blinde').b(0,6.8,4.9,3,1.6,.3,'ecran')
g.on('tubes').cyl(-3.8,11.2,0,1.5,7.6,'clair','x').b(0,12.,-9.2,16.4,9,18,'blinde').b(0,11.4,-9.6,17,.9,18.8,'blinde2').b(0,20.6,-9.6,17,.9,18.8,'blinde2').b(0,16,-9.65,17,.8,18.9,'blinde2').pair(8.35,12.6,-6.4,.35,7.6,3,'event').pair(8.35,12.6,1.6,.35,7.6,3,'event').b(0,12.4,8.7,15.4,8.4,.6,'noir').b(0,10,-4.6,6,2.4,9,'blinde2').pair(6,21.4,-7,1.2,.8,12,'acier')
k_=0
for i_ in range(4):
    for j_ in range(2):
        k_+=1; X,Y=(i_-1.5)*3.9,12.45+j_*4.4; g.on('tubes').b(X,Y,-9.95,3.3,3.5,.5,'acier').b(X,Y+.35,8.95,2.6,2.8,.6,'troue'); g.on(f't{k_}').b(X,Y+.2,-10.5,2.9,3.1,.65,'rouge').b(X,Y+.2,-10.6,.35,3.1,.3,'noir').b(X,Y+1.6,-10.6,2.9,.35,.3,'noir'); g.piv[f't{k_}']=(0,11.2,0)
g.piv['tubes']=(0,11.2,0)
g.on('mat_radar').b(0,8,6,1.6,17.4,1.6,'blinde2'); g.on('veille').b(0,25,4.4,7.8,5.4,1.1,'blinde',(10,0,0)).b(0,25.4,3.9,6.8,4.5,.5,'cellules',(10,0,0)).b(0,25.6,7.6,3.4,3.4,1,'noir').b(0,30.6,6.2,.5,1.5,.5,'rouge'); g.piv['veille']=(0,25,6.8)
g.vide={'tour':(0,0,0)}; g.par={b_:'tour' for b_ in('corps','veille','tubes','mat_radar',*[f't{k}' for k in range(1,9)])}
# --- radar : antenne plate à trois panneaux ---
g=chassis('vol_antenne2'); voyant(g,9.2,2.8,7.2)
g.on('fixe').b(0,3,-4.4,11,8.4,10,'blinde').b(0,11.4,-3.8,9.4,1,8.8,'blinde2').b(0,3.4,-8.4,12.6,3.4,4.2,'blinde').b(0,6.6,-8.1,11.6,.6,3.5,'noir',(22,0,0)).b(0,7.4,-4.75,8.4,3.2,.5,'ecran').b(-3.6,7.1,-7.2,2.8,.5,1.6,'clair',(22,0,0)).b(2.8,7.1,-7.2,1,.6,1,'rouge',(22,0,0)).b(4.4,7.1,-7.2,1,.6,1,'clair',(22,0,0)).pair(5.6,4.4,-2.6,.4,5,6.4,'event').b(0,4.4,5.5,7.4,5.4,.5,'event').cyl(0,12.4,.6,2.6,4.4,'blinde2','y').cyl(0,16.6,.6,3.6,1.2,'acier','y')
g.on('corps').cyl(0,17.7,.6,2.4,2.4,'noir','y').b(0,19.6,-.8,6,2.4,3.6,'blinde2').b(0,21.4,-1.6,11.4,13.4,1.7,'blinde',(-8,0,0)).b(0,22.2,-2.5,10,11.8,.6,'cellules',(-8,0,0)).b(0,22.6,1,7,9,1.6,'event',(-8,0,0)).pair(4.6,20,.6,.9,10,1.2,'acier',(-8,0,0))
for s_,b_ in((1,'aile_d'),(-1,'aile_g')): g.on(b_).b(s_*9.1,22.6,-1.2,6.6,11,1.1,'blinde',(-8,s_*14,0)).b(s_*9.05,23.2,-1.9,5.6,9.6,.5,'cellules',(-8,s_*14,0)); g.piv[b_]=(s_*5.8,0,-.4)
g.on('cornet').b(0,35.2,.6,12,1.3,1.4,'blinde2').b(0,35.4,-.2,11,.9,.9,'clair').b(0,36.4,1,.4,3.4,.4,'noir'); g.piv['cornet']=(0,35.4,1.4)
g.vide={'tour':(0,21.6,0)}; g.par={b_:'tour' for b_ in('corps','aile_d','aile_g','cornet')}
# --- Gatling : tourelle fermée à pans inclinés ---
g=chassis('vol_ciws2'); voyant(g,-9.2,2.8,7.2)
g.on('corps').cyl(0,2.9,0,6.6,1.4,'acier','y').b(0,4.2,-4.6,9.4,3.8,10,'blinde').b(0,7.6,1.4,8.4,6.4,4,'blinde').pair(4.6,7.6,-3.6,1.5,8,6.4,'blinde').pair(5.3,8,-3.2,.5,6.6,5.6,'blinde2',(0,0,0)).b(0,5,-5.6,8.6,3.2,2,'blinde',(-28,0,0)).b(0,9,5.2,5,3,.3,'event').cyl(-6.9,8.4,2.8,2.5,2.2,'tube','x').b(6.3,7,.6,1.6,4.4,4,'noir')
g.on('tubes').cyl(-3.8,12,0,1.4,7.6,'clair','x').b(0,9.4,-5,6,5.4,10,'blinde').b(0,13.6,-6.4,5.4,2.2,5,'blinde',(24,0,0)).b(0,9.2,-6.8,5,3,2.6,'blinde2').b(0,15,-1,5.4,4.4,5.4,'blinde').b(0,15.6,-1.6,4.6,3.4,.8,'cellules').pair(2.75,15.6,.2,.4,3.2,3.4,'cellules').b(2.4,10.2,-7.4,1.5,1.7,1.2,'polymere').b(2.4,10.6,-7.55,1,1,.3,'verre').cyl(0,12,-9.6,2.3,3.2,'blinde2').b(0,19.4,1.2,.4,3,.4,'noir')
g.on('barillet').cyl(0,12,-12.6,1.75,1.2,'acier').cyl(0,12,-20.4,1.65,.9,'clair').cyl(0,12,-21,.5,15,'acier')
for i_ in range(6): a_=np.radians(60*i_); g.cyl(np.cos(a_)*1.12,12+np.sin(a_)*1.12,-22.4,.4,15.4,'canon')
for b_ in('tubes','barillet'): g.piv[b_]=(0,12,0)
g.vide={'tour':(0,0,0)}; g.par={'corps':'tour','tubes':'tour','barillet':'tubes'}
# --- lance-roquettes : deux paniers de six sur berceau ---
g=chassis('vol_lrm2'); voyant(g,-9.4,2.8,7.4); g.on('fixe').b(8.6,3,5.2,3,3.6,3.8,'blinde').b(8.6,4.6,4.9,2,1.2,.4,'ecran')
g.on('corps').cyl(0,2.9,0,6.4,1.5,'acier','y').b(0,4.3,-4.4,9,2.6,9,'blinde2').pair(5,5.8,-2.6,1.6,7.6,5.2,'blinde').b(0,6,2,6,3.6,3.4,'blinde').cyl(0,6.4,-4,.8,5.4,'clair').pair(5.9,7.4,-1.4,.35,3.6,2.8,'event')
g.on('tubes').cyl(-5.4,11,0,1.2,10.8,'clair','x').b(0,7.8,-1.6,12,1.2,9,'blinde2').b(0,8.4,-10,1.4,10.4,19,'blinde2')
for s_ in(1,-1): g.b(s_*4.2,8.9,-10.2,7,10,19.6,'blinde').b(s_*4.2,8.6,-10.6,7.5,10.6,1,'blinde2').b(s_*4.2,8.6,8.6,7.5,10.6,1,'blinde2').b(s_*4.2,8.7,-1.2,7.3,10.4,1.2,'blinde2').b(s_*7.75,11,-7.6,.3,5,4.4,'event').b(s_*7.75,11,2.4,.3,5,4.4,'event').b(s_*4.2,18.9,-4,3,.9,1,'acier').b(s_*4.2,18.9,3,3,.9,1,'acier')
k_=0
for j_ in range(3):
    for i_ in range(4):
        k_+=1; X=[-5.9,-2.5,2.5,5.9][i_]; Y=10.7+j_*3.15; g.on('tubes').cyl(X,Y,-10.9,1.42,.8,'acier').cyl(X,Y,-11,1.15,.2,'noir').cyl(X,Y,9.2,1.2,.6,'noir'); g.on(f't{k_}').cyl(X,Y,-11.3,1.08,1.2,'rouge').cyl(X,Y,-11.7,.55,.5,'laiton'); g.piv[f't{k_}']=(0,11,0)
g.piv['tubes']=(0,11,0); g.vide={'tour':(0,0,0)}; g.par={b_:'tour' for b_ in('corps','tubes',*[f't{k}' for k in range(1,13)])}
# voyants sur les anciens modèles aussi
for n_,x_,z_ in(('vol_rampe',9.2,-9.6),('vol_tourelle',8.6,-8.6),('vol_antenne',9,-9),('vol_ciws',8.6,-8.6),('vol_lrm',9.2,-9.6)): voyant(W[n_],x_,3,z_)

# ================= v17 : modèles d'origine, détails mécaniques =================
def tuyau(g,pts,r=.28,m='cable'):   # câble ou durite en segments droits
    for a_,b_ in zip(pts,pts[1:]):
        a_,b_=np.array(a_,float),np.array(b_,float); d_=b_-a_; L=np.linalg.norm(d_); ry=np.degrees(np.arctan2(d_[0],d_[2])); rx=-np.degrees(np.arcsin(d_[1]/L)); mid=(a_+b_)/2
        g.p.append(dict(c=mid,s=np.array([2*r,2*r,L+r]),m=m,rot=(rx,ry,0),bone=g.bone,hide=''))
def socle_reel(n):
    g=W[n]; g.on('fixe')
    for sx in(1,-1):
        g.b(sx*10.6,.5,-5.6,.9,1.3,4.4,'acier').b(sx*10.6,.5,2.4,.9,1.3,3.,'olive').b(sx*10.75,.9,2.9,.75,.35,2,'clair')
        for z_ in(-9.2,9.2): g.b(sx*9.4,-.1,z_-.6,2.8,.5,2.8,'acier').cyl(sx*9.4,2.9,z_,.42,1.5,'clair','y').b(sx*9.4,4.1,z_-.15,1.9,.3,.3,'clair')
        g.b(sx*4.6,.7,-10.75,1.2,.9,.5,'clair').b(sx*4.6,.7,10.5,1.2,.9,.5,'clair')
    return g
for n_ in('vol_rampe','vol_tourelle','vol_antenne','vol_ciws','vol_lrm'): socle_reel(n_)
g=W['vol_rampe']
g.on('fixe').b(0,3.05,-3.6,7.6,.45,8.6,'troue').b(-7.4,8.8,-8.1,4.6,.35,3.4,'noir').b(-7.4,3.6,-4.8,3.4,3,2.2,'toile_k').b(7.6,3.3,-1.6,3,2.2,4.6,'olive').b(7.6,5.5,-1.7,3.2,.3,4.8,'noir').pair(5.6,3.4,2.6,.5,3.4,.5,'acier')
tuyau(g,[(-6,4,-5),(-4.6,3.2,-1.5),(-3.2,3.2,3),(-3.2,5,5)]); tuyau(g,[(6.4,4,1),(4.8,3.2,2.6),(3.4,3.4,4.4)],.36); tuyau(g,[(5.8,3.9,-6),(3.6,3.1,-4.8),(2.2,3.1,-1.8)],.22,'laiton')
g.on('mat')
for k_ in range(4): g.b(0,5+k_*4.1,4.7,10.4,.4,.5,'acier',(0,0,24 if k_%2 else -24))
g.pair(4.9,4,5.95,.5,17.4,.45,'acier').pair(2.2,18.9,2.3,.7,1.9,1.,'clair').pair(2.2,11.6,2.3,.7,1.9,1.,'clair').b(4.9,21.6,4.4,1.4,1.1,1.1,'noir').b(-4.9,21.6,4.4,.35,2.6,.35,'noir').cyl(5.9,6,5.2,.34,10,'clair','y').cyl(-5.9,6,5.2,.34,10,'clair','y')
for k_ in range(6): g.b(0,4.6+k_*2.6,6.7,2.6,.3,.3,'clair')
tuyau(g,[(1.6,4,5.4),(1.9,9,4.6),(1.7,13,3.4),(1.2,14,2.6)],.3); tuyau(g,[(-1.6,4,5.4),(-2,8,4.4),(-1.6,10,3.2)],.24)
g=W['vol_tourelle']
g.on('corps').pair(3.,13.2,-1.4,.5,1.2,3,'clair').b(0,5.7,3.7,4.2,4.6,1.4,'event').b(0,12.4,-.6,3.6,.6,4.6,'acier').b(2.2,16.2,1.2,.35,3.4,.35,'noir').b(-1.9,13,-3.6,1.6,1.7,2.4,'noir').b(-1.9,13.3,-3.75,1.1,1.1,.2,'verre')
for sx in(1,-1): tuyau(g,[(sx*1.6,9.6,3.8),(sx*2.4,9.2,5),(sx*3.6,10.4,4.6),(sx*4,11.2,2.6)],.34)
g.on('tubes')
for sx in(1,-1):
    X=sx*5.6; g.b(X,15.3,-7,.6,.7,1.6,'acier').b(X,15.3,3,.6,.7,1.6,'acier').b(X,11,-3.2,7.6,.35,7,'acier').b(X+sx*3.75,9.4,-5.4,.3,3.4,1.1,'acier').b(X+sx*3.75,9.4,1.2,.3,3.4,1.1,'acier').b(X,7.1,-8.8,7.2,.35,.8,'clair').b(X,15.1,-8.8,7.2,.35,.8,'clair').b(X,7.1,7.4,7.2,.35,.8,'clair').b(X+sx*3.7,8.2,-3.6,.25,1.3,3.8,'blanc')
g=W['vol_antenne']
g.on('fixe').b(0,2.96,-8.1,15.8,.2,16.1,'noir').b(-6.6,6.2,4.4,2,.3,3.2,'noir').b(6.6,9.4,4.6,2.8,.3,3.6,'noir').b(0,12.2,-2.6,6.8,.35,.5,'clair').b(0,3.2,-9.7,3,2.4,.9,'toile_k').pair(5.6,9.6,-2.4,.3,.3,6.4,'clair')
tuyau(g,[(-6.4,6,6),(-4.6,8,6.2),(-3,12,4.4),(-2.2,15,2.6),(-2,18,1.8)],.32); tuyau(g,[(6.2,8,5),(4.2,10.5,5.4),(2.4,13,4),(1.9,17,2.4)],.24)
g.on('corps')
for x_ in(-3,0,3): g.b(x_,23.4,-.7,.45,7,.7,'acier')
g.b(0,22.9,-.1,7,.45,.6,'acier').b(0,28.4,-.1,6.4,.45,.6,'acier').b(0,24.2,.4,2.6,3,1.8,'gris2').cyl(0,20.4,0,2.4,.8,'noir','y'); tuyau(g,[(0,24,1.6),(1.2,22.6,2),(1,21,1.2)],.3)
for s_,b_ in((1,'aile_d'),(-1,'aile_g')): g.on(b_).b(s_*6.2,24,-1.6,.4,6.2,.6,'acier',(0,s_*16,0)).b(s_*11,24,-3.8,.4,5.2,.6,'acier',(0,s_*30,0)).b(s_*8.6,26.2,-2.6,8.4,.35,.5,'acier',(0,s_*23,0))
g=W['vol_ciws']
g.on('corps').pair(4.95,14.4,-1.8,.5,.8,3.6,'acier').b(0,6.2,6.35,3.4,.9,.2,'blanc').b(-4.3,15.2,-1,.9,.4,3,'clair').b(5.6,11,.6,1.2,.4,3.2,'clair').pair(2.7,9.2,-3.9,.6,.6,.4,'clair')
tuyau(g,[(5.2,9.6,2.2),(4.4,11.6,4.4),(2.6,12.4,4.8),(1.4,12,4.2)],.46,'laiton'); tuyau(g,[(-5,9.4,0),(-4.6,12.6,1.2),(-2.6,14.4,2.6)],.3)
g.on('tubes').pair(2.45,10.2,-3.8,.25,3.4,7.6,'gris2').b(0,14.4,-4,3.8,.4,5,'acier').b(-2.8,12.6,-5.2,1.1,1.1,2.4,'noir').b(-2.8,12.8,-5.35,.7,.7,.2,'verre').cyl(0,12,-7.2,2.05,.8,'noir').b(0,15.9,1.9,1.6,1.2,1.4,'noir')
g=W['vol_lrm']
g.on('corps').pair(4.6,12.6,-1.6,.6,.8,3.4,'acier').b(0,5.2,4.6,4.4,1.6,.4,'event').b(-5.7,7.6,-1.6,.8,2.4,2.6,'noir').cyl(-6.1,8.4,-.4,1.3,.4,'clair','x')
tuyau(g,[(2.4,7.4,4),(3.4,8.2,6),(3,10,7.4),(2.2,11.2,7.8)],.34); tuyau(g,[(-2.4,7.4,4),(-3.2,8,5.8),(-2.4,9.8,7.6)],.28)
g.on('tubes')
for z_ in(-6.4,-3.2,2.6,5.4): g.b(0,17.55,z_,11.5,.4,.6,'acier').pair(5.85,9,z_,.35,8.4,.6,'acier')
g.cyl(0,18.6,-4,.95,8,'toile_k').b(0,17.7,-2,2.6,.3,.5,'noir').b(0,17.7,2,2.6,.3,.5,'noir').pair(4.7,17.6,-8.6,.8,1.,.9,'clair').b(3.2,8.4,-9.3,1.6,.35,.4,'clair')
for n_ in('vol_rampe','vol_rampe2'): g=W[n_]; g.on('fusee').b(0,9.6,-2.42,1.6,2.6,.12,'noir').b(0,14.4,-2.42,.9,.9,.12,'rouge')
# appareils et engins : antennes, trappes, entrées d'air
W['vol_avion'].on('corps').b(0,2.4,-6.4,.25,1.1,.9,'noir').pair(1.72,-.4,-9,.1,.9,2.6,'noir').pair(9,-.36,-2.6,.35,.12,4.2,'gris2').b(0,-1.95,-6,1.5,.25,3.4,'gris2').pair(12.4,-.36,-2.6,.35,.12,4.2,'gris2').b(0,1.75,1,.9,.4,5,'gris2')
W['vol_drone'].on('corps').b(0,1.2,-3,.9,.5,4.4,'gris2').b(0,-1.55,-7.4,1.1,.4,1.6,'noir').b(0,1.4,-.4,.18,1.6,.7,'noir').b(0,-1.4,-1,1.3,.3,3,'gris2')
W['vol_reco'].on('corps').b(0,1.7,-6.4,.2,1.2,.6,'noir').b(0,1.1,-3,1.3,.4,3.4,'gris').pair(12,.95,-2.2,.3,.12,2.2,'gris2').pair(1.15,.2,-6,.12,.7,1.8,'noir')
# ---------- munitions (modèles d'icônes) ----------
def ammo(n,f): W['vol_ic_'+n]=Gun(simple=True); f(W['vol_ic_'+n])
def row(k,dx,fn):
    def f(g):
        for i in range(k): fn(g,(i-(k-1)/2)*dx*1.25,(i-(k-1)/2)*dx*.35)
    return f
def brass(g,x,z,r,h,tip,tm,neck=0):
    g.cyl(x,0,z,r,h,'laiton','y').cyl(x,0,z,r*1.08,.35,'laiton','y')
    if neck: g.cyl(x,h,z,r*.8,.7,'laiton','y'); h+=.7
    g.cyl(x,h,z,r*.72,tip*.55,tm,'y').cyl(x,h+tip*.55,z,r*.42,tip*.45,tm,'y')
ammo('balle_9mm',row(3,2.6,lambda g,x,z:brass(g,x,z,1.05,3.6,2.2,'bois'))); ammo('balle_556',row(4,1.9,lambda g,x,z:brass(g,x,z,.8,6.4,2.8,'bois',1)))
ammo('balle_lourde',row(3,2.8,lambda g,x,z:brass(g,x,z,1.15,7.6,3.4,'noir',1))); ammo('balle_sniper',row(2,3.2,lambda g,x,z:brass(g,x,z,1.25,9.4,4,'acier',1))); ammo('balle_127',row(2,3.6,lambda g,x,z:brass(g,x,z,1.55,10.5,5,'acier',1)))
ammo('cartouche',row(3,3,lambda g,x,z:g.cyl(x,0,z,1.25,1.5,'laiton','y').cyl(x,1.5,z,1.2,5,'rouge','y').cyl(x,6.5,z,1.05,.3,'noir','y')))
ammo('grenade_40mm',row(2,4.6,lambda g,x,z:g.cyl(x,0,z,2,3.4,'clair','y').cyl(x,3.4,z,2.05,.6,'bande','y').cyl(x,4,z,1.9,2,'olive','y').cyl(x,6,z,1.2,1,'laiton','y')))
ammo('carburant',lambda g:g.b(0,0,-1.6,6.4,8,3.2,'rouge').b(0,2.4,-1.75,4.6,2.6,.3,'bande').cyl(-1.8,8,0,.8,1.2,'noir','y').b(1.2,8,-.5,3,.7,1,'acier'))
ammo('obus_mortier',lambda g:g.cyl(0,3,0,1.7,4.4,'olive','y').cyl(0,7.4,0,1.3,1.8,'olive','y').cyl(0,9.2,0,.7,1.2,'laiton','y').cyl(0,1.2,0,.8,2,'acier','y').cyl(0,3.6,0,1.76,.5,'bande','y').b(0,0,-1.9,.3,2,3.8,'acier').b(0,0,-.15,3.8,2,.3,'acier'))
ammo('piece',lambda g:g.cyl(0,0,0,2.6,1.1,'acier','y').cyl(0,.1,0,1.2,1.3,'noir','y').b(0,.1,-3.3,1.1,.9,6.6,'acier').b(0,.1,-3.3,1.1,.9,6.6,'acier',(0,60,0)).b(0,.1,-3.3,1.1,.9,6.6,'acier',(0,120,0)).cyl(3.4,0,-3,.8,3,'laiton','y').b(-3.4,0,2.6,3.4,.7,1.2,'clair',(0,35,0)))
# ---------- objets tenus : de vrais modèles, à la taille d'une main ----------
def en_main(n,src,taille,centre,os=None,hors=(),rot=None):
    ps=[p for p in W[src].p if (os is None or p['bone'] in os) and p['bone'] not in hors]; M_=R(*rot) if rot else np.eye(3); out=[]
    for p in ps:
        q=dict(p); q['bone']='corps'
        if rot: A=M_@R(*p['rot']); q['c']=M_@p['c']; q['rot']=(float(np.degrees(np.arctan2(A[2,1],A[2,2]))),float(np.degrees(np.arcsin(np.clip(-A[2,0],-1,1)))),float(np.degrees(np.arctan2(A[1,0],A[0,0]))))
        out.append(q)
    lo=np.min([p['c']-p['s']/2 for p in out],0); hi=np.max([p['c']+p['s']/2 for p in out],0); k=taille/max(hi-lo); mid=(lo+hi)/2
    g=W[n]=Gun(simple=True); g.nom=n; g.p=[{**p,'c':(p['c']-mid)*k+np.array(centre,float),'s':p['s']*k} for p in out]; MAIN.add(n)
LV=('lampe_a','lampe_r')
for n_,s_,t_ in(('avion_attaque','vol_avion',15),('avion_bombardier','vol_bombardier',17),('drone_kamikaze','vol_drone',11),('drone_recon','vol_reco',15)): en_main(n_,s_,t_,(0,1.6,-3))
for n_,s_ in(('lanceur','vol_rampe'),('dca','vol_tourelle'),('radar','vol_antenne'),('ciws','vol_ciws'),('lrm','vol_lrm')): en_main(n_,s_,10.5,(0,2.6,-2),hors=(*LV,*[f'n{v}' for v in range(2,11)]))
for v_,n_ in enumerate(('explosif','incendiaire','gaz','fragment','bunker','iem','lourd','nucleaire','hypersonique','multiple'),1): en_main('m_'+n_,f'vol_ic_m{v_}',15,(0,2.4,0))
en_main('roquette_sol','vol_ic_roq',13,(0,2.2,0)); en_main('intercepteur','vol_missile',15,(0,1,-3)); en_main('missile','vol_missile',15,(0,1,-3)); en_main('roquette','vol_roquette',15,(0,1,-3))
for n_,t_ in(('balle_9mm',4.4),('balle_556',5),('balle_lourde',5.6),('balle_sniper',6.4),('balle_127',7.6),('cartouche',5),('grenade_40mm',5.4),('carburant',8),('obus_mortier',8.5),('piece',6.4)): en_main(n_,'vol_ic_'+n_,t_,(0,1,0))
for n_,s_,t_ in(('chargeur_pistolet','pistolet',6),('chargeur_smg','smg',7.4),('chargeur_assaut','fusil_assaut',8),('caisson_mitrailleuse','mitrailleuse',7),('caisson_minigun','minigun',8),('chargeur_pompe','pompe_auto',7),('chargeur_sniper','sniper',5.4),('chargeur_dmr','dmr',6),('chargeur_antimateriel','antimateriel',7),('reservoir','lance_flammes',8),('batterie','antidrone',6.4)): en_main(n_,s_,t_,(0,1.4,0),os=('chargeur',))
en_main('nuee_drones','nuee_drones',13,(0,1.6,-3))
# v48 : des chargeurs qu'on voit chargés : lèvres d'alimentation, deux cartouches en haut, nervures et trous témoins
import math
def garnir(n_,ogive_,court=False):
    g=W[n_]; H=max(g.p,key=lambda p:p['c'][1]); a=math.radians(H['rot'][0]); w,h,d=H['s']; ici=lambda x,dy,dz:np.array([H['c'][0]+x,H['c'][1]+dy*math.cos(a)-dz*math.sin(a),H['c'][2]+dz*math.cos(a)+dy*math.sin(a)]); R=tuple(H['rot']); base=dict(bone=H['bone'],hide='')
    pose=lambda x,dy,dz,sx,sy,sz,m:g.p.append(dict(c=ici(x,dy,dz),s=np.array([sx,sy,sz],float),m=m,rot=R,**base))
    r=min(w*.36,d*.2); L=d*(.9 if not court else .86)
    for k,(x,y) in enumerate(((w*.1,h/2+r*.55),(-w*.12,h/2-r*.55))): # la première dépasse, la suivante attend dessous
        pose(x,y,L*.17,2*r,1.75*r,L*.62,'laiton'); pose(x,y,L*.17,1.55*r,2.1*r,L*.615,'laiton'); pose(x,y,-L*.2,1.35*r,1.35*r,L*.14,'laiton'); pose(x,y,-L*.34,1.2*r,1.2*r,L*.2,ogive_); pose(x,y,-L*.46,.6*r,.6*r,L*.1,ogive_)
    for s_ in(-1,1): pose(s_*(w/2-.06),h/2+r*.35,d*.12,.14,r*1.1,d*.62,'acier')
    pose(0,h/2+.02,-d/2+.08,w*.8,r*.9,.16,'acier')
    for q in(-.24,.0,.24): pose(0,-h*.05,q*d,w+.1,h*.72,d*.07,'noir')
    for y in(-.28,-.08,.12): pose(0,y*h,d*.36,w+.12,.22,.3,'laiton')
for n_,o_,c_ in(('chargeur_pistolet','cuivre',True),('chargeur_smg','cuivre',True),('chargeur_assaut','cuivre',False),('chargeur_dmr','cuivre',False),('chargeur_sniper','cuivre',False),('chargeur_antimateriel','cuivre',False)): garnir(n_,o_,c_)


# ================= v22 : centre de commande, câbles, modules =================
MAT.update({'lumi_c':(70,220,255),'gaine':(30,31,34)})
def centre_(n,mur,mur2):
    g=G(n,simple=True); g.dy=0; g.on('fixe')
    # plateforme octogonale à trois niveaux
    g.b(0,0,-16,20,2.6,32,mur2).b(0,0,-10,32,2.6,20,mur2).pair(11.4,.02,-13.4,8.6,2.5,8.6,mur2,(0,45,0)).pair(11.4,.02,4.8,8.6,2.5,8.6,mur2,(0,45,0))
    g.b(0,2.6,-15,18.6,.35,30,'noir').b(0,2.55,-9.4,30.4,.35,18.8,'noir').b(0,2.7,-16.1,12,.35,1,'bande').pair(15.6,2.7,-6,1,.35,12,'bande').b(0,.5,-16.4,7,1.6,.6,'event').b(0,0,-18.4,8,1.3,2.6,'acier')
    # cabine : corps à pans coupés, bandeau vitré, écrans, casquette
    g.b(0,3,-4,14,14,18,mur).b(0,3,-1,20,14,12,mur).pair(8.05,3.02,-2.75,4.4,13.9,4.4,mur,(0,45,0)).pair(8.05,3.02,8.4,4.4,13.9,4.4,mur,(0,45,0))
    g.b(0,4.4,-4.35,11.4,6.2,.5,'ecran').b(0,11.8,-4.4,12.4,3,.5,'verre').pair(10.05,11.8,.4,.4,3,9.4,'verre').pair(10.1,4.6,1.2,.4,5.4,3.6,'ecran').pair(10.1,4.8,6.6,.4,4.6,2.6,'event').b(0,4.4,13.9,8,8,.4,'troue')
    for x_ in(-5.9,0,5.9): g.b(x_,3.4,-4.7,.6,12.6,.7,'acier')
    g.b(0,17,-5.6,17,1.3,21.4,mur2).b(0,17,-2.4,23,1.3,15,mur2).pair(9.4,17.02,-4.1,5.2,1.25,5.2,mur2,(0,45,0)).pair(9.4,17.02,10.2,5.2,1.25,5.2,mur2,(0,45,0)).b(0,16.4,-5.75,16,.5,.5,'bande')
    # toit : local radar, climatisation, mâts, parabole
    g.cyl(0,18.3,3,5.4,4.2,mur,'y').cyl(0,19.4,3,5.6,1.5,'verre','y').cyl(0,22.5,3,5.9,.8,mur2,'y').cyl(0,23.3,3,1.7,2.4,'noir','y').b(-7.6,18.3,6.4,4.4,2.8,5,'acier').b(-7.6,21.1,6.8,3.6,.3,4.2,'event').b(7.4,18.3,7,3.6,2,4,'olive')
    for x_,z_,h_ in((-9.4,-3.4,17),(9.4,-3.4,14),(9.6,9.6,11)): g.b(x_,18.3,z_,1.1,1.2,1.1,'acier').b(x_,19.5,z_+.35,.38,h_,.38,'noir').b(x_,19.5+h_*.62,z_+.4,2.6,.25,.25,'clair').b(x_,19.5+h_*.8,z_+.4,1.8,.25,.25,'clair')
    g.b(7.4,20.3,8.4,.9,3,.9,'acier').b(7.4,22,6.2,5,5,.6,'coque',(-28,0,0)).b(7.4,24,4.4,.4,.4,2.2,'noir',(-28,0,0))
    # tourets, groupe électrogène, coffrets de raccordement
    for s_ in(1,-1):
        g.cyl(s_*13.2-1.3,5.4,-9.4,2.7,2.6,'gaine','x').cyl(s_*13.2-1.7,5.4,-9.4,3.2,.45,'bande','x').cyl(s_*13.2+1.3,5.4,-9.4,3.2,.45,'bande','x').b(s_*13.2,2.8,-10,1,2.6,1.2,'acier')
        g.b(s_*13.6,2.9,3.6,3.4,5.6,5.2,'olive').b(s_*13.6,8.5,3.9,3.6,.35,4.6,'noir').b(s_*15.4,4,4.4,.3,2.8,3.6,'event')
        tuyau(g,[(s_*13.4,3.3,-6.4),(s_*12.6,3.2,-1),(s_*12.4,3.4,2.6)],.42); tuyau(g,[(s_*12,6.6,6),(s_*11,8.6,6.4),(s_*10.3,10,6.4)],.36)
        g.b(s_*6.4,2.9,-14.6,3.6,2.4,2.4,'acier').b(s_*6.4,3.4,-14.85,2.6,1.3,.3,'noir')
    # table tactique et projection holographique
    g.cyl(0,2.9,-10.4,3.9,1.6,'acier','y').cyl(0,4.5,-10.4,3.4,.7,'noir','y')
    g.on('lampe_h').cyl(0,5.15,-10.4,2.9,.12,'lumi_c','y')
    for a_ in(0,60,120): g.b(0,6.4,-10.45,5.6,.16,.16,'lumi_c',(0,a_,0)).b(0,9.2,-10.45,7.4,.16,.16,'lumi_c',(0,a_,0)).b(0,12,-10.45,5.6,.16,.16,'lumi_c',(0,a_,0)).b(-3.2 if a_==0 else 3.2 if a_==60 else 0,6.4,-10.45 if a_<120 else -7.3,.16,5.8,.16,'lumi_c')
    for x_,z_,h_ in((-1.6,-11.4,1.9),(.8,-9.4,3.1),(1.9,-11.6,1.3),(-.5,-12.2,2.4)): g.b(x_,5.3,z_,.9,h_,.9,'lumi_c')
    g.piv['lampe_h']=(0,5,-10.4)
    for s_ in(1,-1): g.b(s_*6.4,3.7,-14.95,1.7,.35,.25,'lumi_c')
    # antenne tournante du toit
    g.on('tour').cyl(0,25.6,3,2.2,1.2,'acier','y').b(0,26.8,1.6,19,3.8,1.5,'coque').b(0,27.4,3.1,17,.5,.7,'gris2').b(0,29.4,3.1,17,.5,.7,'gris2').b(0,26.6,3,3,2.6,2.6,'olive').b(0,30.6,2.1,.7,1.1,.7,'rouge'); g.piv['tour']=(0,25,3)
    voyant(g,-6.6,18.3,-3.4); return g
centre_('vol_centre','olive','blinde2'); centre_('vol_centre2','blinde','blinde2')
g=G('cable',simple=True); g.cyl(0,-2.4,-1.4,3.4,2.8,'gaine').cyl(0,-2.4,-1.9,4.1,.6,'bande').cyl(0,-2.4,1.4,4.1,.6,'bande').cyl(0,-2.4,-2.2,1.2,4.6,'acier').b(3.2,-5.4,-.4,.9,3.2,.9,'gaine',(0,0,24)).b(4.6,-6.6,-.5,1.3,1.6,1.1,'laiton',(0,0,24))
def module_(n,m,c):   # valise de base : conteneur blindé, poignées, écran, bouton
    g=G(n,simple=True); g.b(0,-4.6,-3.4,11,7.6,6.8,m).b(0,-4.9,-3.7,11.4,1.1,7.4,'noir').b(0,2.4,-3.7,11.4,1.1,7.4,'noir').pair(5.4,-4.9,-3.75,1,8.4,7.5,'acier').b(0,3.5,-.6,5,.7,.7,'noir').pair(2.4,3.2,-.6,.6,1,.7,'noir').b(-1.8,-2.6,-3.75,5,3.6,.4,'ecran').b(3,-2.4,-3.9,2.4,2.4,.6,c).b(0,-3.9,-3.8,9.4,.5,.3,'bande').b(3,-3.4,-3.7,2.8,.5,.3,'clair'); return g
for n_,m_,c_ in(('module_defense','olive','lumi_v'),('module_attaque','olive','rouge'),('module_mixte','blinde2','lumi_a'),('module_ultime','titane','lumi_c')): module_(n_,m_,c_)
en_main('centre','vol_centre',10.5,(0,2.8,-2),hors=LV)
for n_,g_ in W.items():   # gyrophare : tourne sur lui-même
    if n_.startswith('vol_'):
        c_=[p_['c'] for p_ in g_.p if p_['bone']=='lampe_r']
        if c_: g_.piv={**g_.piv,'lampe_r':tuple(float(x) for x in np.mean(c_,0))}

# ================= v22 : missiles hypersoniques, lanceurs, base souterraine =================
MAT.update({'thermique':(48,46,46),'ivoire':(196,194,184),'cuivre':(150,92,58),'chaud':(255,150,70),'vert_f':(70,80,54),'pneu':(30,30,32)}); METAL|={'thermique','ivoire','cuivre'}
def cone(g,z0,z1,r0,r1,m,n=6,y=0,x=0,p=1.):   # ogive en anneaux : r0 au nez (z0) vers r1 (z1)
    for i in range(n):
        a,b=i/n,(i+1)/n; r=r0+(r1-r0)*((a+b)/2)**p; g.cyl(x,y,z0+(z1-z0)*a,r,(z1-z0)/n+.02,m[i*len(m)//n] if isinstance(m,(list,tuple)) else m)
def ail4(g,z,l,h,ep,m,r,y=0,bord='noir'):   # quatre ailerons en croix, bord d'attaque sombre
    g.pair(r+h/2-.1,y-ep/2,z,h,ep,l,m).b(0,y+r-.1,z,ep,h,l,m).b(0,y-r-h+.1,z,ep,h,l,m)
    g.pair(r+h*.42,y-ep/2-.05,z-.5,h*.8,ep+.1,.7,bord).b(0,y+r-.1,z-.5,ep+.1,h*.8,.7,bord).b(0,y-r-h*.8+.1,z-.5,ep+.1,h*.8,.7,bord)
# ---- 1. la Dague : aérobalistique, larguée d'un intercepteur
g=G('vol_dague',simple=True)
cone(g,-17,-7,.22,1.9,['thermique','thermique','noir','noir','sable','ivoire','ivoire'],7,p=.72)
g.cyl(0,0,-7,1.95,3.4,'ivoire').cyl(0,0,-3.6,2.02,.5,'noir').cyl(0,0,-3.1,1.95,8.6,'ivoire').cyl(0,0,-1,2.0,.35,'rouge').cyl(0,0,5.5,2.04,.6,'acier').cyl(0,0,6.1,1.95,4.6,'gris').cyl(0,0,10.7,1.7,1.,'acier').cyl(0,0,11.7,1.35,1.1,'thermique').cyl(0,0,12.5,1.0,.4,'cuivre')
ail4(g,6.6,3.6,2.5,.32,'gris2',1.9); g.b(0,1.8,-6,.7,.5,11,'gris2').pair(1.86,.5,-2.4,.2,.5,3,'gris2').b(0,2.2,-2.6,.5,.6,.8,'acier').b(0,2.2,2.2,.5,.6,.8,'acier')
for a in(-1,1): g.b(a*1.4,1.25,4.2,.25,.25,1.2,'rouge')
# ---- 2. le Zircon : croisière à statoréacteur + accélérateur largable
g=G('vol_zircon',simple=True); g.on('corps')
cone(g,-15.5,-9,.12,1.15,['thermique','thermique','noir','noir'],5,.15)
g.cyl(0,.15,-9,1.22,9,'gris2').cyl(0,.15,0,1.28,.4,'noir').cyl(0,.15,.4,1.22,5.4,'gris').b(0,1.1,-10.5,1.5,.45,13.5,'thermique').b(0,-1.75,-7.6,2.1,1.2,9.6,'gris2').b(0,-1.62,-8.1,1.8,.9,.7,'noir').b(0,-1.95,-8.6,2.1,.3,2,'thermique').b(0,-1.7,2,1.7,1.0,3.6,'gris2',(5,0,0))
g.pair(2.3,-.1,-2.6,2.6,.22,5,'gris2',(0,0,0)).pair(1.8,-.12,-5.2,1.6,.2,3,'gris2'); ail4(g,3.4,2.4,1.7,.22,'gris2',1.2,.15); g.cyl(0,.15,5.8,1.05,.7,'thermique').cyl(0,.15,6.4,.85,.3,'cuivre').b(0,1.5,-3,.4,.12,1.2,'rouge')
g.on('accel').cyl(0,.05,6.9,1.35,.5,'noir').cyl(0,.05,7.4,1.5,7.2,'olive').cyl(0,.05,9,1.56,.4,'bande').cyl(0,.05,14.6,1.3,.8,'acier').cyl(0,.05,15.4,1.1,1.,'thermique').cyl(0,.05,16.2,.8,.3,'cuivre'); ail4(g,12.2,2.2,1.4,.25,'acier',1.45,.05)
# ---- 3. le Noisetier : balistique à deux étages, bus à six groupes d'ogives
g=G('vol_noisetier',simple=True)
g.on('coiffe'); cone(g,-27,-19,.6,2.55,['noir','vert_f','vert_f','vert_f'],8,p=.55); g.cyl(0,0,-19,2.6,4,'vert_f').cyl(0,0,-15.4,2.66,.4,'acier')
g.on('etage2').cyl(0,0,-15,2.6,1,'noir').cyl(0,0,-14,2.6,9.4,'olive').cyl(0,0,-11.5,2.66,.5,'ivoire').cyl(0,0,-4.6,2.45,.9,'thermique').cyl(0,0,-3.7,1.5,1.3,'cuivre').b(0,2.4,-13.5,.8,.6,8.4,'vert_f').b(0,-3,-13.5,.8,.6,8.4,'vert_f')
g.on('etage1').cyl(0,0,-3.7,2.75,1.6,'noir').cyl(0,0,-2.1,2.8,18,'olive').cyl(0,0,0,2.86,.6,'ivoire').cyl(0,0,1.4,2.86,.3,'ivoire').cyl(0,0,9,2.87,.4,'acier').cyl(0,0,15.9,2.95,1.6,'vert_f').cyl(0,0,17.5,2.1,1.6,'thermique').cyl(0,0,19,1.7,.4,'cuivre').b(0,2.6,-1.6,.9,.7,17,'vert_f').b(0,-3.3,-1.6,.9,.7,17,'vert_f').pair(2.8,-.7,3,.3,1.4,2.2,'ivoire')
for s_ in(-1,1): g.b(s_*3.3,-.25,14.6,1.3,.5,2.6,'noir').b(0,s_*3.3-.65,14.6,.5,1.3,2.6,'noir')
# le bus ouvert et l'ogive seule
g=G('vol_bus',simple=True); g.cyl(0,0,0,2.4,2.2,'acier').cyl(0,0,2.2,2.1,1.4,'olive').cyl(0,0,3.6,1.2,1,'thermique').cyl(0,0,-.3,2.2,.3,'bande')
for k in range(6):
    a=k*np.pi/3; cone(g,-6.2,-.3,.15,.85,['thermique','noir','sable'],5,np.sin(a)*1.5,np.cos(a)*1.5)
g=G('vol_ogive',simple=True); cone(g,-6.5,3,.1,1.25,['chaud','chaud','thermique','thermique','thermique','thermique','noir','noir','noir','noir','noir','noir','noir'],13,p=.82); g.cyl(0,0,3,1.3,.5,'acier').cyl(0,0,3.5,.9,.3,'cuivre')
# ---- camion-lanceur huit essieux : tube relevable
def camion(n,tubes):
    g=G(n,simple=True); g.on('fixe')
    g.b(0,3.2,-22,5.4,1.4,48,'noir').b(0,4.4,-15,9.4,.8,41,'vert_f').pair(4.5,2.6,-15,.6,2.2,40,'olive')
    for i,z in enumerate((-19.5,-14.5,-7.5,-2.5,5,10,16,21)):
        g.pair(4.1,0,0,0,0,0,'pneu') if 0 else None
        for s_ in(-1,1): g.cyl(s_*4.6-.95,2,z,2,1.9,'pneu','x').cyl(s_*4.6-1.02,2,z,.95,2.04,'olive','x')
    # cabine basse à deux postes, blindée
    for s_ in(-1,1): g.b(s_*3.2,4.2,-26,3.4,5.2,7.6,'olive').b(s_*3.2,6.9,-26.15,2.9,1.7,.3,'verre').b(s_*4.95,6.6,-24.6,.12,2,3,'verre').b(s_*3.2,9.4,-25,2.8,.5,5.4,'vert_f').b(s_*3.6,4.6,-26.2,1.1,.8,.3,'lumi').b(s_*4.95,4.8,-20.4,.15,1.6,1.4,'noir')
    g.b(0,4.4,-26,3,2.6,6,'vert_f').b(0,3,-26.8,9.8,1.5,1.2,'noir').pair(3.4,3.2,-27,.6,.8,.3,'rouge').b(0,5.2,-17.4,8.8,4,3.4,'olive').pair(4.5,5.6,-17,.15,2.4,2.6,'event').b(2.6,9.2,-17,.3,6,.3,'noir')
    for z in(-11,2,17): g.pair(5.1,1.2,z,1,3.4,2.4,'acier').pair(5.4,.1,z,2,.4,2.4,'bande')
    g.pair(3.9,5.2,13,1,3.4,7,'olive').b(0,5.2,20.5,8.4,1.6,4,'olive').pair(3.2,5.4,24.4,.8,.8,.2,'lumi').b(0,5.2,-13.4,6,2.4,2,'acier').pair(2.4,5.2,-4,.9,1.2,12,'acier')
    voyant(g,-3.95,9.2,-15.6); g.on('tube'); g.piv['tube']=(0,7.2,21)
    if tubes==1:
        g.cyl(0,9.6,-24,3.35,47,'olive').cyl(0,9.6,-24.9,3.05,1,'noir').cyl(0,9.6,22.6,3.1,1.4,'noir')
        for z in(-22,-14,-6,2,10,18): g.cyl(0,9.6,z,3.5,.8,'vert_f')
        g.b(0,12.7,-22,1.2,.7,43,'vert_f').pair(2.4,6,16,1,3,6,'acier')
    else:
        for x in(-2.35,2.35):
            g.cyl(x,9.2,-13,2.15,35,'olive').cyl(x,9.2,-13.6,1.95,.8,'rouge').cyl(x,9.2,21.6,2,1,'noir')
            for z in(-11,-3,5,13): g.cyl(x,9.2,z,2.28,.7,'vert_f')
        g.b(0,8.6,-11,1.2,1.2,31,'acier').pair(2.4,6,16,1,3,6,'acier')
camion('vol_camion_lourd',1); camion('vol_camion_zircon',2)
# ---- intercepteur porteur : grandes entrées d'air, deux dérives, ailes hautes
g=G('vol_porteur',simple=True)
cone(g,-31,-22,.25,1.7,['noir','noir','gris'],6,.2); g.cyl(0,.2,-22,1.75,8,'gris').b(0,-1.2,-22,2.8,2.6,12,'gris').b(0,1.7,-20.5,1.7,1.35,3.4,'verre').b(0,1.7,-17.1,1.7,1.35,3.4,'verre').b(0,1.6,-13.7,2,1.3,12,'gris').b(0,-1.6,-14,5.6,3.2,30,'gris')
for s_ in(-1,1):
    g.b(s_*3.6,-1.9,-15.5,2.4,4,16,'gris').b(s_*3.6,-1.5,-15.8,2,3.2,.5,'noir').cyl(s_*2.3,0,12,2.05,5.5,'gris2').cyl(s_*2.3,0,17.3,1.75,1.2,'thermique').cyl(s_*2.3,0,18.3,1.3,.3,'chaud')
    g.b(s_*10,1.2,-4,13,.55,11,'gris',(0,-s_*34,0)).b(s_*13,1.1,1.6,9,.45,2.4,'gris2',(0,-s_*34,0)).b(s_*6.5,-.4,14.5,6.6,.45,5,'gris2',(0,-s_*38,0)).b(s_*3.3,2,8,.5,8.2,6.4,'gris',(0,0,-s_*8)).b(s_*3.95,8.2,10.6,.55,1.4,4.6,'rouge',(0,0,-s_*8)).b(s_*3,-4,11,.35,2.4,4.4,'gris2',(0,0,s_*12))
g.b(0,-2.3,-6,1.2,.8,12,'noir')

def debout(dst,src,y0,k=1.,bone=None,only=None):   # le même engin, dressé le nez en l'air ; y0 : hauteur de la tuyère
    zq=max(p['c'][2]+p['s'][2]/2 for p in W[src].p if only is None or p['bone'] in only)
    for p in W[src].p:
        if only is not None and p['bone'] not in only: continue
        c=p['c']; s=p['s']; r=p['rot']; W[dst].p.append({**p,'c':np.array([c[0],(zq-c[2]),c[1]])*k+np.array([0,y0,0]),'s':np.array([s[0],s[2],s[1]])*k,'rot':(0,r[2],0) if p.get('cyl') else (0,0,0) if any(r) else r,'bone':bone or p['bone']})
g=W['vol_rampe']; debout('vol_rampe','vol_dague',4.6,.92,'n11'); g.piv['n11']=(0,3.6,5); W['vol_rampe2'].piv['n11']=(0,3.6,5); debout('vol_rampe2','vol_dague',4.6,.92,'n11')
# silo : table de tir, rails de guidage, passerelle ; les engins sont debout dedans
g=G('vol_silo',simple=True); g.dy=0; g.on('fixe').cyl(0,0,0,9.4,1.2,'acier','y').cyl(0,1.2,0,7.6,.6,'bande','y').cyl(0,1.8,0,5.2,1.6,'thermique','y').b(0,1.8,-10.6,9,1,3,'troue')
for s_ in(-1,1):
    g.b(s_*8.4,1.2,-.7,1.2,50,1.4,'olive')
    for y_ in range(6,50,9): g.b(s_*7.6,y_,-1.4,1.6,.8,2.8,'acier')
for y_ in(16,34): g.pair(6.2,y_,-.5,3.2,.7,1,'clair')
g.b(-7.4,1.4,6.4,4,6,2.6,'olive').b(-7.4,4.4,6.1,3,1.8,.3,'ecran'); voyant(g,7.6,1.4,7)
rocket(g,1,3.6,bone='fusee')
for v in range(1,11): nose(g,v,3.6,1,f'n{v}')
debout('vol_silo','vol_dague',3.6,1.,'n11'); debout('vol_silo','vol_noisetier',3.4,1.,'n13')
# trappe camouflée : deux vantaux, cadre, vérin et plateau (16 unités = 1 bloc)
MAT.update({'camo_t':(92,100,62)}); g=G('vol_trappe',simple=True); g.dy=0
for s_,b_ in((1,'vantail_d'),(-1,'vantail_g')):
    g.on(b_).b(s_*12,12.6,-24,23.9,3.3,48,'olive').b(s_*12,12.2,-23.6,23,.5,47,'noir')
    for z_ in(-19,-1.5,16): g.b(s_*12,15.7,z_,20,.35,2.6,'vert_f')
    g.b(s_*1.4,15.75,-23,1.2,.3,46,'bande')
g.on('verin').cyl(0,-150,0,6,146,'clair','y').cyl(0,-10,0,8,6,'acier','y')
g.on('plateau').b(0,-3.4,-23.6,47.2,2.6,47.2,'etabli').b(0,-.9,-22.6,45.2,.4,45.2,'bande').b(0,-.7,-20.4,40.8,.4,40.8,'noir')
# mât brouilleur télescopique
g=G('vol_mat',simple=True); g.dy=0; g.on('bas').cyl(0,0,0,2.6,1.2,'acier','y').cyl(0,0,0,1.7,22,'olive','y').cyl(0,21,0,2,1,'acier','y'); g.on('haut').cyl(0,18,0,1.15,24,'clair','y').b(0,38,-1,9,1,2,'acier')
for a_ in(0,90,180,270): g.b(0,31.5,2.4,5,8,1.6,'gris2',(0,a_,0)) if 0 else None
for s_ in(-1,1): g.b(s_*4.2,30.4,-2.2,1.2,9,4.4,'gris2').b(s_*4.9,31,-1.8,.3,7.8,3.6,'noir').b(0,30.4,s_*4.2-.6,4.4,9,1.2,'gris2').b(0,31,s_*4.9-.15,3.6,7.8,.3,'noir')
g.cyl(0,42,0,.5,6,'noir','y').b(0,47.6,-.6,1.2,1.4,1.2,'lumi')
import copy as _cp
for n_ in('vol_camion_lourd','vol_camion_zircon','vol_silo','vol_trappe'): W[n_].dy=0; W[n_+'2']=_cp.deepcopy(W[n_]); W[n_+'2'].nom=n_+'2'
for n_ in('vol_camion_lourd','vol_camion_zircon'): W[n_].on('fixe'); 
# en main, icônes
for n_,s_,t_ in(('m_dague','vol_dague',16),('m_zircon','vol_zircon',17),('m_noisetier','vol_noisetier',17),('avion_porteur','vol_porteur',16)): en_main(n_,s_,t_,(0,1.6,-3))
for n_,s_ in(('camion_zircon','vol_camion_zircon'),('camion_lourd','vol_camion_lourd')): en_main(n_,s_,14,(0,2.2,-2),hors=LV)

exec(open('/opt/arsenal/fabrication/modeles23.py').read())
exec(open('/opt/arsenal/fabrication/modeles24.py').read())
