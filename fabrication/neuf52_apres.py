# ================================================================ v52 : le silo devient un objet, avec son image
import molang as _M52, rendu as _R52; importlib.reload(_R52); _M52.RP=RP.rstrip('/'); _M52.BP=BP.rstrip('/'); _R52.RP=RP.rstrip('/')
def _icone52(n,ent,p,d,r=0.,t=64):
    I=[]
    for fond in((0,0,0),(255,255,255)):
        S=_R52.Scene(); S.lumiere(set(),{}); S.lu=lambda k:1.12; _R52.GEO.clear(); _R52.joue(S,ent,(0,0,0),p,6.,0); P=np.array(S.Q)[:,:12].astype(float).reshape(-1,3); a,b=P.min(0),P.max(0); c=(a+b)/2; R=np.linalg.norm(b-a)/2; v=np.array(d,float); v/=np.linalg.norm(v); S.photo(tuple(c+v*R*4.2),tuple(c),'/tmp/ic52.png',size=(224,224),fov=28,ss=2,fond=fond); I.append(np.array(Image.open('/tmp/ic52.png').convert('RGB')).astype(float))
    al=np.clip(1-(I[1]-I[0]).mean(-1)/255,0,1); c=np.where(al[...,None]>.02,I[0]/np.maximum(al[...,None],.02),0); im=Image.fromarray(np.dstack([np.clip(c,0,255),al*255]).astype(np.uint8),'RGBA').rotate(r,expand=True,resample=Image.BICUBIC); im=im.crop(im.getbbox()); s=max(im.size); q=Image.new('RGBA',(s,s),(0,0,0,0)); q.paste(im,((s-im.width)//2,(s-im.height)//2)); q.resize((t,t),Image.LANCZOS).save(RP+f'textures/items/arsenal/{n}.png')
_icone52('silo','silo',{'etat':0.,'missile':17.},(1.,.45,1.25))
print('v52 : image du silo')

def _objet52():
    ecrit(BP+'items/silo.json',json.loads(json.dumps(lit(BP+'items/camion_lourd.json')).replace('camion_lourd','silo')))
    f=RP+'textures/item_texture.json'; j=lit(f); j['texture_data']['arsenal_silo']={'textures':'textures/items/arsenal/silo'}; ecrit(f,j)
    f=BP+'item_catalog/crafting_item_catalog.json'; j=lit(f); n=0
    for c in j['minecraft:crafting_items_catalog']['categories']:
        for g in c['groups']:
            if 'arsenal:camion_lourd' in g['items']: g['items'].insert(g['items'].index('arsenal:camion_lourd')+1,'arsenal:silo'); n+=1
    ecrit(f,j)
    for l,x in(('fr_FR','Silo de lancement'),('en_US','Launch Silo')):
        f=RP+f'texts/{l}.lang'; s=open(f,encoding='utf-8').read(); s=re.sub(r'(item\.arsenal:camion_lourd=[^\n]*\n)',lambda m:m[1]+f'item.arsenal:silo={x}\n',s,count=1); assert 'item.arsenal:silo=' in s; open(f,'w',encoding='utf-8').write(s)
    print('v52 : silo rangé dans',n,'groupe du menu créatif')
_objet52()
