# ================================================================ v41 : blocs de la base redessinés en relief, écrans et ventilateurs animés
def _tmp(c,h,metal,rug,L=None,lu=None,dirt=.5):
    cuit('_t41',c,h,metal,rug,L,lu,dirt); a=[np.array(Image.open(DB+'_t41'+e+'.png')) for e in('','_mer')]; TT['texture_data'].pop('arsenal__t41'); return a
FB=lit(RP+'textures/flipbook_textures.json')
def film(nom,I,ticks,fondu=False):
    '''plusieurs images l'une sous l'autre : le bloc s'anime tout seul, sans entité'''
    Image.fromarray(np.vstack([i[0] for i in I]),'RGBA').save(DB+nom+'.png'); Image.fromarray(np.vstack([i[1] for i in I]),'RGB').save(DB+nom+'_mer.png'); h_=DB+nom+'_h.png'; os.path.exists(h_) and os.remove(h_)
    json.dump({'format_version':'1.16.100','minecraft:texture_set':{'color':nom,'metalness_emissive_roughness':nom+'_mer'}},open(DB+nom+'.texture_set.json','w'),indent=1); TT['texture_data']['arsenal_'+nom]={'textures':'textures/blocks/arsenal/'+nom}
    FB[:]=[x for x in FB if x['atlas_tile']!='arsenal_'+nom]; FB.append({'flipbook_texture':'textures/blocks/arsenal/'+nom,'atlas_tile':'arsenal_'+nom,'ticks_per_frame':ticks,'blend_frames':fondu})
Zr=lambda: np.zeros((N4,N4))
# marquage au sol : peinture jaune et noire sur le béton, usée par les roues
h=Zr(); boite4(h,1,1,63,63,1.2,2); h+=gr(1.2,.10); a=coul((158,160,154)); k=((X4+Y4)%32)<16; us=(gr(1.3)+gr(5)*.8)>1.75; a=np.where((k&~us)[...,None],np.array((214,164,44.)),np.where((~k&~us)[...,None],np.array((38,39,41.)),a)); bo=np.minimum((X4+Y4)%16,15-(X4+Y4)%16)<1; h[~us]+=.35; h[bo&~us]-=.3; cuit('marquage',a,joint(h,2.),.05,.5,dirt=.9)
# caniveau technique au pied des murs : plaques d'acier larmées, posées sur un cadre
h=Zr(); a=coul((86,92,99)); boite4(h,1,1,63,63,1.6,2); boite4(h,5,5,59,59,.4,1); u,v_=(X4+Y4)%12,(X4-Y4)%12; k=((X4//6+Y4//6)%2==0); m=(X4>8)&(X4<56)&(Y4>8)&(Y4<56)&(np.where(k,abs((X4+Y4)%12-5.5),abs((X4-Y4)%12-5.5))<1.6)&(abs(X4%6-2.5)<2.4); h[m]=2.2; a[m]*=1.16
for x0,y0 in((27,9),(27,52)): boite4(h,x0,y0,x0+10,y0+3,-3.,1); a[y0:y0+3,x0:x0+10]*=.3
vis4(h,((6,6),(57,6),(6,57),(57,57))); cuit('caniveau',a,joint(h,2.8),.6,.42,dirt=.9)
# caisse de munitions : coque nervurée, coins d'acier, deux grenouillères
h=Zr(); a=coul((96,104,72)); boite4(h,1,1,63,63,1.8,3); boite4(h,7,13,57,57,-.8,2)
for x in(12,24,36,48): boite4(h,x-2,16,x+3,54,2.,2)
h[9:12]=-2.2; a[9:12]*=.5
for x0,y0 in((1,1),(52,1),(1,52),(52,52)): boite4(h,x0,y0,x0+11,y0+11,3.,2); a[y0:y0+11,x0:x0+11]=(118,122,124); vis4(h,((x0+5,y0+5),))
for x in(17,41): boite4(h,x,5,x+7,20,3.6,2); a[5:20,x:x+7]=(136,140,142); boite4(h,x+1,14,x+6,18,1.,1)
boite4(h,18,28,46,44,2.8,1); a[28:44,18:46]=(204,170,60); a=pochoir(a,'MUN',20,29,12,(28,28,26),1.); cuit('caisse',a,h,.15,.55,dirt=1)
# casier : deux portes embouties
h=Zr(); a=coul((128,140,150)); 
for x0 in(1,33):
    boite4(h,x0,1,x0+30,63,1.8,2); boite4(h,x0+4,20,x0+26,58,-.6,2)
    for y in range(7,17,4): h[y:y+2,x0+6:x0+24]=-2.6; a[y:y+2,x0+6:x0+24]*=.4; h[y+2,x0+6:x0+24]=2.6
    xp=x0+(23 if x0<30 else 4); boite4(h,xp,32,xp+4,44,3.4,1); a[32:44,xp:xp+4]=(196,198,196); boite4(h,x0+9,22,x0+21,28,2.2,1); a[22:28,x0+9:x0+21]=(222,220,206); a[24:26,x0+11:x0+18]=(70,70,72)
h[:,31:33]=-3; cuit('casier',a,h,.35,.46,dirt=.8)
# flanc de baie : tôle perforée, poignée, fentes
h=Zr(); a=coul((50,55,62)); boite4(h,1,1,63,63,1.6,2); boite4(h,7,7,57,57,-.4,1); m=(np.hypot((X4+(Y4//5%2)*3)%6-2.5,Y4%5-2)<1.7)&(X4>10)&(X4<54)&(Y4>11)&(Y4<40); h[m]=-1.8; a[m]*=.5
for y in(45,49,53): h[y:y+2,12:52]=-2.6; a[y:y+2,12:52]*=.4
h[42:44,8:56]=2.; a[42:44,8:56]=(92,100,108); vis4(h,((4,4),(59,4),(4,59),(59,59))); cuit('baie_cote',a,joint(h,2.6),.55,.42,dirt=.6)
# tôles diverses
h=Zr(); a=coul((66,71,79)); a*=(1+.05*np.tile(r4.normal(0,1,(N4,1)),(1,N4)))[...,None]; boite4(h,0,0,64,64,1.,2); cuit('metal',a,h,.62,.40,dirt=.6)
h=Zr(); a=coul((150,155,160)); boite4(h,1,1,63,63,1.4,2); m=(np.hypot(X4%8-3.5,Y4%8-3.5)<2.1)&(X4>3)&(X4<60)&(Y4>3)&(Y4<60); h[m]=-3.4; a[m]*=.25; cuit('perfo',a,h,.5,.42,dirt=.6)
h=Zr(); a=coul((58,63,70)); boite4(h,1,1,63,63,2.,3)
h[8:56,8:56]=-3; a[8:56,8:56]*=.3
for y in range(9,55,8): h[y:y+4,8:56]=np.linspace(2.6,-1,4)[:,None]; a[y:y+4,8:56]=np.linspace(150,86,4)[:,None,None]*np.array((.96,1.,1.05))
vis4(h,((4,4),(59,4),(4,59),(59,59))); cuit('grille',a,h,.55,.42,dirt=.8)
h=Zr(); a=coul((172,176,170)); boite4(h,1,1,63,63,1.8,3); m=(X4%8>2)&(X4%8<6)&(Y4%8>2)&(Y4%8<6)&(X4>9)&(X4<55)&(Y4>9)&(Y4<55); h[m]=-2.2; a[m]*=.45; vis4(h,((5,5),(58,5),(5,58),(58,58))); cuit('bouche_cote',a,h,.3,.48)
# bouche d'air : l'hélice tourne derrière les lames
I=[]
for f in range(8):
    h=Zr(); a=coul((172,176,170)); boite4(h,1,1,63,63,1.8,3); dx,dy=X4-31.5,Y4-31.5; R=np.hypot(dx,dy); t=np.degrees(np.arctan2(dy,dx)); trou=R<25; h[trou]=-4; a[trou]=(24,27,30); pale=trou&(np.mod(t+f*90/8+R*1.4,90)<40)&(R>5); h[pale]=-2.2; a[pale]=np.array((104,112,118.))*(1+.25*np.sin(np.radians(np.mod(t+f*90/8+R*1.4,90)*4)))[pale][...,None]; mo=R<6; h[mo]=-.6; a[mo]=(150,60,44); an_=(R>=25)&(R<28); h[an_]=3; a[an_]=(134,140,142)
    for y in(16,24,32,40,48): m=(abs(Y4-y)<1)&trou; h[m]=1.6; a[m]=(146,152,154)
    m=(abs(X4-31.5)<1)&trou; h[m]=1.8; a[m]=(146,152,154); vis4(h,((6,6),(57,6),(6,57),(57,57))); r4=np.random.default_rng(77); I.append(_tmp(a,h,.4,.45))
film('bouche',I,1)
# baie de serveurs : les voyants vivent
I=[]; rb=np.random.default_rng(12); base_=rb.integers(0,4,(8,9)); fast=rb.random((8,9))
for f in range(10):
    h=Zr(); a=coul((34,38,44)); L=Zr(); boite4(h,1,1,63,63,1.2,2); G=np.zeros((N4,N4,3))
    for r_ in range(8):
        y=4+r_*7; boite4(h,5,y,59,y+6,1.6,1); a[y:y+6,5:59]=(56,62,70) if r_%3 else (72,78,86); h[y+2:y+4,8:26]=-2; a[y+2:y+4,8:26]*=.4
        for x in(28,34): boite4(h,x,y+1,x+5,y+5,2.4,1)
        for c_ in range(6):
            on=((f*(1+int(fast[r_,c_]*3))+base_[r_,c_]*3)%10)<(3+int(6*fast[r_,(c_+3)%9])); x=41+c_*3
            col=[(96,255,150),(90,200,255),(255,184,70),(96,255,150)][base_[r_,c_]]; a[y+2:y+4,x:x+2]=col if on else (30,40,40); L[y+2:y+4,x:x+2]=1. if on else 0
    keep=a.copy(); r4=np.random.default_rng(78); c,mr=_tmp(a,h,.5,.42,dirt=.3); z=L>0; c[z,:3]=np.minimum(255,keep[z]*1.0+20); mr[...,1]=(z*200).astype(np.uint8); I.append([c,mr])
film('baie_face',I,3)
# pupitres : l'image tient enfin dans son cadre, avec balayage, courbes et curseur
def _ecr(nom,ht,k):
    s=np.array(Image.open(DB+nom+'.png').convert('RGBA').crop((0,0,64,ht)).resize((128,ht*2),Image.LANCZOS)).astype(float); s[...,3]=255; I=[]; rk=np.random.default_rng(k+5); lig=[y for y in range(0,ht*2)]
    for f in range(4):
        c=np.zeros((128,128,4)); z=s.copy(); 
        if ht==40:
            v=z[...,:3].max(-1)
            bl=np.zeros((80,128),bool); bl[14:70,74:124]=1; txt=bl&(v>60); cut=np.full(80,124); 
            for y0 in range(14,70,10): cut[y0:y0+10]=124-int(26*abs(math.sin(f/4*math.pi+y0*.9+k)))
            z[...,:3]=np.where((txt&(np.arange(128)[None]>cut[:,None]))[...,None],z[...,:3]*.30,z[...,:3]); yb=int(f/4*80); z[max(0,yb-2):yb+3,4:124,:3]=np.minimum(255,z[max(0,yb-2):yb+3,4:124,:3]*1.35+np.array((10,22,26.))); z[::2,:,:3]*=.90
            if f%2<1: z[70:74,76:82,:3]=(210,230,226)
        else:
            for q in range(26):
                x,y=rk.integers(0,48)*2,rk.integers(0,28)*2; p=z[y:y+3,x:x+4,:3]; z[y:y+3,x:x+4,:3]=np.where((p.max(-1)>70)[...,None],p*(1.6 if (q+f)%3 else .5),p)
        z=np.clip(z,0,255); c[:ht*2]=z; c[ht*2:]=z[-1:]; mx=c[...,:3].max(-1)/255; E=np.clip((mx-.30)*1.9,0,1)*(.85 if ht==40 else .6); I.append([c.astype(np.uint8),(np.dstack([E*0+.1,E,E*0+.32])*255).astype(np.uint8)])
    film(nom,I,8); os.remove(DB+nom+'_mer.png'); json.dump({'format_version':'1.16.100','minecraft:texture_set':{'color':nom,'metalness_emissive_roughness':[0,190 if ht==40 else 120,90]}},open(DB+nom+'.texture_set.json','w'),indent=1)
for k in range(16): _ecr(f'poste_{k}',40,k)
for k in range(2): _ecr(f'poste_cyber_{k}',40,k+20)
_ecr('clavier',32,40)
# témoins de colonne : une impulsion les parcourt
I=[]
for f in range(8):
    a=coul((24,28,34)); L=Zr(); h=Zr(); boite4(h,0,0,64,64,.8,2); y0=26; p=np.clip(1-abs(((X4/64-f/8+.5)%1)-.5)*3.2,0,1); L[y0:y0+16]=(.25+.75*p)[y0:y0+16]; r4=np.random.default_rng(79); I.append(_tmp(a,h,.2,.4,L,(255,200,80),dirt=0))
film('res_voyant',I,2,True)
for e in('','_mer','_h'):
    if os.path.exists(DB+'_t41'+e+'.png'): os.remove(DB+'_t41'+e+'.png')
if os.path.exists(DB+'_t41.texture_set.json'): os.remove(DB+'_t41.texture_set.json')
ecrit(RP+'textures/flipbook_textures.json',FB); ecrit(RP+'textures/terrain_texture.json',TT)
for n_,l_,c_,s_ in(('marquage','Marquage au sol','#C89A30','stone'),('caniveau','Caniveau technique','#565C63','metal')):
    j=lit(BP+'blocks/grille.json'); b=j['minecraft:block']; b['description']['identifier']='arsenal:'+n_; b['components']['minecraft:material_instances']['*']['texture']='arsenal_'+n_; d_=lit(BP+'blocks/dalle.json')['minecraft:block']['components']
    b['components'].update({'minecraft:display_name':f'tile.arsenal:{n_}.name','minecraft:map_color':c_,'minecraft:destructible_by_mining':{'seconds_to_destroy':2.}}); b['components']['minecraft:destructible_by_explosion']=d_.get('minecraft:destructible_by_explosion',b['components']['minecraft:destructible_by_explosion']); ecrit(BP+f'blocks/{n_}.json',j)
    j=lit(RP+'blocks.json'); j['arsenal:'+n_]={'sound':s_}; ecrit(RP+'blocks.json',j); langue(f'tile.arsenal:{n_}.name={l_}')
print('blocs v41 :',len(FB),'textures animées')
