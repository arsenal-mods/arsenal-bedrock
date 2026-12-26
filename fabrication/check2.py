import json; from view import *
RP='out/Arsenal_RP/'; TF={'north':'n','south':'s','east':'e','west':'w','up':'u','down':'d'}; m=lambda v:np.array([-v[0],v[1],v[2]],float)
def load(path_,tex,rot=None,scale=1.,mods=None,tr=np.zeros(3)):
    g=json.load(open(RP+'models/'+path_))['minecraft:geometry'][0]; tx=np.array(Image.open(RP+tex).convert('RGBA')); B={b['name']:b for b in g['bones']}; out=[]
    for b in g['bones']:
        if mods is not None and not visible('x',b['name'],mods): continue
        for c in b.get('cubes',[]):
            o,s=np.array(c['origin']),np.array(c['size']); ctr=m(o+s/2)
            for f,u in c['uv'].items():
                q=np.array(FQ[TF[f]],float)*s/2+ctr
                if 'rotation' in c: pv=m(c['pivot']); q=(q-pv)@Rf(c['rotation']).T+pv
                k=b
                while k: pv=m(k['pivot']); q=(q-pv)@Rf(k.get('rotation',[0,0,0])).T+pv; k=B.get(k.get('parent'))
                if rot is not None: q=(q-[0,8,0])@R(*rot).T+[0,8,0]
                x,y=u['uv']; w,h=u['uv_size']; out.append((q*scale+tr,tx[int(y):int(np.ceil(y+h)),int(x):int(np.ceil(x+w))],SH[TF[f]]))
    return out
def cam(qs,yaw,pitch,size,look=(0,14,0),dist=60,f=1.5,bg=(126,168,210)):
    M=R(pitch,0,0)@R(0,yaw,0); L=np.array(look,float)
    return draw(qs,lambda p:(lambda v:(size[0]/2+v[0]/(v[2]+dist)*size[1]*f,size[1]/2-v[1]/(v[2]+dist)*size[1]*f,v[2]+dist))(M@(p-L)),size,bg)
if __name__=='__main__':
    et=load('blocks/etabli.geo.json','textures/blocks/arsenal/etabli.png'); arme=lambda n,mo,yaw=78:[((q@R(0,yaw-0,0).T)+[0,21,0],t,s) for q,t,s in load(f'entity/expo_{n}.geo.json',f'textures/entity/arsenal/{n}.png',scale=.62,mods=mo)]
    A=cam(et,-28,-18,(560,420)); B_=cam(et+arme('fusil_assaut',dict(opt=1,can=1,acc=1,cha=1,rar=4)),-20,-14,(560,420),(0,19,0),46)
    ROT=json.load(open('out/Arsenal_BP/blocks/c4_bloc.json'))['minecraft:block']['permutations']; ims=[]
    for p in ROT:
        q=load('blocks/c4_bloc.geo.json','textures/blocks/arsenal/c4_bloc.png',p['components']['minecraft:transformation']['rotation']); P=np.concatenate([a for a,_,_ in q]); face=p['condition'].split("'")[-2]; print(face,'x',P[:,0].min().round(1),P[:,0].max().round(1),'y',P[:,1].min().round(1),P[:,1].max().round(1),'z',P[:,2].min().round(1),P[:,2].max().round(1))
        if face in('up','north'): ims.append(cam(q,-30,-28,(280,210),(0,5,0),34))
    lu=[Image.alpha_composite(Image.new('RGBA',(1536,512),(150,190,220,255)),Image.open(RP+f'textures/ui/arsenal/lunette_{k}.png')).crop((313,0,1223,512)).resize((373,210)) for k in('sniper','x4')]
    s=Image.new('RGB',(1310,640),(30,32,38)); s.paste(A,(0,0)); s.paste(B_,(565,0)); x=0
    for i in ims+lu: s.paste(i.convert('RGB'),(x,425)); x+=i.width+2
    s.save('chk2.png')
