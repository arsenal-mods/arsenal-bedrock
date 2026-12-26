from view import *
L=[('fusil_assaut',dict(opt=1,can=1,acc=1,cha=1,rar=4)),('fusil_assaut',dict(opt=2,can=2,acc=2,rar=3)),('fusil_assaut',dict(opt=3,can=3,rar=2)),('smg',dict(opt=1,can=1,cha=1,rar=4)),('pistolet',dict(opt=1,can=1,acc=2,cha=1,rar=3)),('mitrailleuse',dict(opt=2,can=2,acc=1,cha=1,rar=4)),('pompe_auto',dict(opt=1,can=3,acc=1,cha=1,rar=2)),('sniper',dict(can=1,acc=2,cha=1,rar=4)),('minigun',dict(acc=2,cha=1,rar=4))]
A=sheet([item(n,size=128,ss=3,mods=m).resize((256,256),0) for n,m in L],5); B=sheet([fp(n,a,size=(320,180),mods=m) for n,m in L[:3]+L[4:6] for a in (0,1)][:8],4)
s=Image.new('RGB',(1280,A.height+B.height)); s.paste(A,(0,0)); s.paste(B,(0,A.height)); s.save('t1.png')
