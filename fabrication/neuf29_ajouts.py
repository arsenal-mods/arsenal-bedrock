# ================================================================ v29 : CONSOLE D'OPÉRATEUR, PIRATAGE ET ANTIVIRUS
for d_ in(RP,BP):
    m_=lit(d_+'manifest.json'); m_['header']['version']=[29,0,0]; m_['header']['description']=m_['header']['description'].replace('v28','v29')
    for x_ in m_['modules']: x_['version']=[29,0,0]
    for x_ in m_.get('dependencies',[]):
        if x_.get('uuid'): x_['version']=[29,0,0]
    ecrit(d_+'manifest.json',m_)
TT=lit(RP+'textures/terrain_texture.json')
def virus_(d,cx,cy,r,S,C,fond):   # une boule hérissée, avec un regard mauvais
    for k in range(8):
        a=k*np.pi/4; x0,y0=cx+np.cos(a)*r*.8,cy+np.sin(a)*r*.8; x1,y1=cx+np.cos(a)*r*1.5,cy+np.sin(a)*r*1.5; d.line([x0,y0,x1,y1],fill=C,width=max(1,int(r*.16))); q=r*.17; d.ellipse([x1-q,y1-q,x1+q,y1+q],fill=C)
    d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=C)
    for sg in(-1,1): d.polygon([(cx+sg*r*.62,cy-r*.42),(cx+sg*r*.14,cy-r*.06),(cx+sg*r*.56,cy+r*.1)],fill=fond)
    d.polygon([(cx-r*.5,cy+r*.34),(cx-r*.25,cy+r*.56),(cx,cy+r*.36),(cx+r*.25,cy+r*.56),(cx+r*.5,cy+r*.34),(cx+r*.2,cy+r*.74),(cx-r*.2,cy+r*.74)],fill=fond)
def bouclier_(d,cx,cy,w,h,C,fond,S):   # un bouclier coché
    pts=[(cx,cy-h),(cx+w,cy-h*.68),(cx+w*.92,cy+h*.2),(cx,cy+h),(cx-w*.92,cy+h*.2),(cx-w,cy-h*.68)]; d.polygon(pts,fill=C); d.line([(cx-w*.45,cy-h*.02),(cx-w*.08,cy+h*.34),(cx+w*.5,cy-h*.36)],fill=fond,width=max(2,int(w*.24)),joint='curve')
def ecran29(i):
    C=((120,240,150),(205,120,255))[i]; S=4; F_=(5,11,13); im=Image.new('RGB',(64*S,40*S),F_); d=ImageDraw.Draw(im); D=tuple(int(v*.36) for v in C); d.rectangle([2*S,2*S,62*S,38*S],outline=D,width=S); cx,cy=20*S,20*S
    if i==0: bouclier_(d,cx,cy,11*S,14*S,C,F_,S)
    else: virus_(d,cx,cy,8.6*S,S,C,F_)
    for k,l in enumerate((22,16,19,12,17)): d.rectangle([38*S,(9+k*5)*S,(38+l)*S,(11+k*5)*S],fill=D if k%2 else tuple(int(v*.7) for v in C))
    return im.resize((64,40),Image.LANCZOS)
for i in range(2): tex_(f'poste_cyber_{i}',ecran29(i))
j=lit(BP+'blocks/pupitre.json'); B_=j['minecraft:block']; B_['description']['identifier']='arsenal:pupitre_cyber'; B_['description']['states']={'arsenal:cote':[0,1]}; c_=B_['components']; del c_['arsenal:pupitre']; c_['arsenal:pupitre_cyber']={}; c_['minecraft:display_name']='tile.arsenal:pupitre_cyber.name'
mod_=next(p for p in B_['permutations'] if 'arsenal:poste' in p['condition']); B_['permutations']=[p for p in B_['permutations'] if 'arsenal:poste' not in p['condition']]; c_['minecraft:material_instances']['ecran']['texture']='arsenal_poste_cyber_0'
q=json.loads(json.dumps(mod_)); q['condition']="q.block_state('arsenal:cote') == 1"; q['components']['minecraft:material_instances']['ecran']['texture']='arsenal_poste_cyber_1'; B_['permutations'].insert(0,q); ecrit(BP+'blocks/pupitre_cyber.json',j)
BJ=lit(RP+'blocks.json'); BJ['arsenal:pupitre_cyber']={'sound':'metal'}; ecrit(RP+'blocks.json',BJ); ecrit(RP+'textures/terrain_texture.json',TT); langue('tile.arsenal:pupitre_cyber.name=Pupitre informatique')
IT=lit(RP+'textures/item_texture.json')
def cle_(corps,clair,motif):
    def f(d,S):
        P=lambda *l:[(x*S,y*S) for x,y in l]
        d.rounded_rectangle([20*S,18*S,44*S,60*S],5*S,fill=corps); d.rounded_rectangle([22*S,20*S,28*S,58*S],3*S,fill=clair); d.rectangle([25*S,5*S,39*S,18*S],fill=(176,182,188)); d.rectangle([25*S,5*S,39*S,8*S],fill=(214,219,224))
        for x in(28,34): d.rectangle([x*S,10*S,(x+3)*S,14*S],fill=(60,64,70))
        d.rounded_rectangle([23*S,26*S,41*S,46*S],2*S,fill=(10,16,18)); motif(d,S); d.ellipse([29*S,50*S,35*S,56*S],fill=(20,22,26)); d.ellipse([30*S,51*S,34*S,55*S],fill=clair)
    return f
def d_ope(d,S):   # une mallette ouverte : écran, manette, voyants
    R=lambda x0,y0,x1,y1,c,r=2: d.rounded_rectangle([x0*S,y0*S,x1*S,y1*S],r*S,fill=c)
    R(6,4,58,34,(46,50,56),4); R(9,7,55,31,(8,18,22),2); R(4,34,60,60,(62,67,74),4); R(6,36,58,40,(80,86,94),1)
    for k,(c,v) in enumerate((((80,150,255),15),((255,84,70),10),((110,230,130),13))): R(13,11+k*6,13+v,14+k*6,c,1); R(13+v,11+k*6,31,14+k*6,tuple(int(x*.28) for x in c),1)
    d.polygon([(41*S,10*S),(44*S,17*S),(51*S,17*S),(45.5*S,21*S),(48*S,28*S),(41*S,23.5*S),(34*S,28*S),(36.5*S,21*S),(31.5*S,17*S),(38*S,17*S)],fill=(255,202,80))
    for k,c in enumerate(((255,84,70),(255,190,70),(110,230,130))): d.ellipse([(11+k*8)*S,45*S,(17+k*8)*S,51*S],fill=c)
    R(11,54,32,57,(34,37,42),1); d.ellipse([39*S,43*S,54*S,58*S],fill=(34,37,42)); d.ellipse([43*S,45*S,50*S,52*S],fill=(214,60,48)); d.ellipse([44.5*S,46*S,47.5*S,48.5*S],fill=(255,150,130))
objet28('console_operateur',"Console d'opérateur",1,d_ope)
objet28('cle_virus','Clé piégée',8,cle_((66,44,84),(190,110,240),lambda d,S: virus_(d,32*S,36*S,5.6*S,S,(205,120,255),(10,16,18))))
objet28('cle_antivirus','Clé antivirus',8,cle_((38,84,60),(120,235,155),lambda d,S: bouclier_(d,32*S,36*S,6.6*S,8*S,(120,240,150),(10,16,18),S)))
ecrit(RP+'textures/item_texture.json',IT)
recette('cle_virus',1,[('minecraft:iron_ingot',2),('minecraft:redstone',4),('minecraft:spider_eye',1)]); recette('cle_antivirus',1,[('minecraft:iron_ingot',2),('minecraft:redstone',4),('minecraft:gold_ingot',1)])
f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f); g=next(g for c in j['minecraft:crafting_items_catalog']['categories'] for g in c['groups'] if any('outil' in str(i) for i in g['items'])); g['items']+=['arsenal:console_operateur','arsenal:cle_virus','arsenal:cle_antivirus']; ecrit(f,j)
