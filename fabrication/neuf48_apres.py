# ================================================================ v48 : ogives qui tournent sur elles-mêmes, sons sans coupure nette
import subprocess
_f=RP+'animations/arsenal_e_ogive.json'; _j=lit(_f); _b=_j['animations']['animation.arsenal.entite.ogive']['bones']; _b['corps']={'rotation':['0.0','0.0',"(1.0-q.property('arsenal:chute'))*q.life_time*320.0"]}; ecrit(_f,_j)
_n=0
for _s,_d in (('helice_0',.05),('roquette_sol_arrive_0',.06),('roquette_sol_arrive_1',.06),('roquette_sol_arrive_2',.06),('etabli_erreur_0',.015),('art_roquette_loin_0',.12)):
    _p=RP+f'sounds/arsenal/{_s}.ogg'
    if not os.path.exists(_p): print('son absent',_s); continue
    _L=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',_p],capture_output=True,text=True).stdout); _t='/tmp/_f48.ogg'
    _r=subprocess.run(['ffmpeg','-v','error','-y','-i',_p,'-af',f'afade=t=out:st={max(0,_L-_d):.4f}:d={_d}','-c:a','libvorbis','-q:a','6',_t],capture_output=True,text=True); assert _r.returncode==0,_r.stderr[:200]; shutil.copy(_t,_p); _n+=1
print('v48 : fins de sons adoucies',_n)
# ---- des chargeurs qu'on voit chargés : lèvres d'alimentation, deux cartouches en haut, nervures, trous témoins
def _bande(h,w,col,rond=True,seed=1):
    g=np.random.default_rng(seed); v=(np.arange(h)+.5)/h; L=(.55+.75*np.exp(-((v-.32)/.2)**2)+.12*np.exp(-((v-.9)/.08)**2)) if rond else np.ones(h)*.95+.1*(v<.12)
    a=np.array(col,float)[None,None]*L[:,None,None]*(1+g.normal(0,.03,(h,w,1))); return np.dstack([np.clip(a,0,255),np.full((h,w),255.)]).astype(np.uint8)
_LAI,_CUI,_ACI,_NOI=(206,160,66),(188,108,64),(120,126,132),(24,26,30)
for _n in('pistolet','smg','assaut','dmr','sniper','antimateriel'):
    _f=RP+f'models/entity/chargeur_{_n}.geo.json'; _j=lit(_f); _g=_j['minecraft:geometry'][0]; _D=_g['description']; _pg=RP+f'textures/entity/arsenal/chargeur_{_n}.png'; _i=Image.open(_pg).convert('RGBA'); _k=_i.width/_D['texture_width']; H0=_i.height; hb=40
    A=np.zeros((H0+hb,_i.width,4),np.uint8); A[:H0]=np.asarray(_i); 
    for q,(c,r) in enumerate(((_LAI,1),(_CUI,1),(_ACI,1),(_NOI,0))): A[H0+2:H0+38,q*40+2:q*40+38]=_bande(36,36,c,bool(r),q)
    Image.fromarray(A,'RGBA').save(_pg); _D['texture_height']=(H0+hb)/_k
    _pm=_pg[:-4]+'_mer.png'
    if os.path.exists(_pm): # métal poli pour le laiton et le cuivre, à l'échelle de la carte existante
        _m=Image.open(_pm); _mo=_m.mode; _a=np.asarray(_m.convert('RGB')); e_=_a.shape[1]/_i.width; b_=np.zeros((round(hb*e_),_a.shape[1],3),np.uint8)
        for q,(me,ru) in enumerate(((235,70),(225,85),(210,95),(90,170))): b_[:,round(q*40*e_):round((q+1)*40*e_)]=(me,0,ru)
        assert abs(_a.shape[0]/e_-H0)<=2,(_n,_a.shape,H0); Image.fromarray(np.vstack([_a,b_]),'RGB').convert(_mo if _mo in('RGB','RGBA') else 'RGB').save(_pm)
    _B=next(b for b in _g['bones'] if b['name']=='corps'); T=max(_B['cubes'],key=lambda c:c['origin'][1]+c['size'][1]/2); (x0,y0,z0),(w,h,d)=T['origin'],T['size']; piv=T.get('pivot') or [x0+w/2,y0+h/2,z0+d/2]; cx,cz,top=x0+w/2,z0+d/2,y0+h
    def _pose(x,y,z,sx,sy,sz,m):   # centre x, bas y, centre z, dans le repère du chargeur ; même inclinaison que lui
        q={'origin':[cx+x-sx/2,top+y,cz+z-sz/2],'size':[sx,sy,sz],'uv':{}}
        if T.get('rotation'): q['rotation']=list(T['rotation']); q['pivot']=list(piv)
        u,v=(m*40+4)/_k,(H0+4)/_k; s=32/_k
        for fa in('north','south','east','west'): q['uv'][fa]={'uv':[u,v],'uv_size':[s,s]}
        q['uv']['up']={'uv':[u,v+s*.2],'uv_size':[s,s*.25]}; q['uv']['down']={'uv':[u,v+s*.7],'uv_size':[s,s*.25]}; _B['cubes'].append(q)
    r=min(w*.36,d*.2); L=d*.9; c_=r*.16
    for x,y in((w*.1,-r*.45),(-w*.12,-r*1.5)):
        _pose(x,y+c_,L*.17,2*r,2*r-2*c_,L*.62,0); _pose(x,y,L*.17,2*r-2*c_,2*r,L*.615,0); _pose(x,y+r*.3,-L*.2,1.4*r,1.4*r,L*.14,0); _pose(x,y+r*.42,-L*.33,1.15*r,1.15*r,L*.18,1); _pose(x,y+r*.72,-L*.45,.55*r,.55*r,L*.1,1)
    for s_ in(-1,1): _pose(s_*(w/2-.05),-.02,d*.12,.12,r*1.05,d*.62,2)
    _pose(0,-.02,-d/2+.07,w*.8,r*.85,.14,2)
    for q_ in(-.24,0.,.24): _pose(0,-h*.88,q_*d,w+.06,h*.72,d*.06,3)
    for y_ in(.24,.44,.64): _pose(0,-h*y_,d*.31,w+.08,.2,.26,0)
    ecrit(_f,_j)
# leurs icônes, prises de trois quarts
import guns as _gu, view as _vw; _vw.W=_gu.W
for _n in('pistolet','smg','assaut','dmr','sniper','antimateriel'):
    _gu.W['chargeur_'+_n].simple=True; a=np.asarray(_vw.item('chargeur_'+_n,vue=(-22,58))).astype(np.float32); m=(a[...,3]>128)&(a[...,:3].max(-1)>24); a[m,:3]=np.minimum(255,255*(a[m,:3]/255)**.8*1.08); Image.fromarray(a.astype(np.uint8),'RGBA').save(RP+f'textures/items/arsenal/chargeur_{_n}.png')
print('v48 : chargeurs garnis')
