"""Ay Pofuduğu arka planı. python gece.py 26 1280 → png/gece.png → www/assets/bg_night.webp (kalite 84)"""
import sys;ARG=sys.argv[1:];sys.argv=sys.argv[:1]+['-']
exec(open('props.py').read().split('# ---- tuzaklar ----')[0])
N=int(ARG[0]) if ARG else 48;WI=int(ARG[1]) if len(ARG)>1 else 1600
random.seed(4);reset(w=WI,h=WI*9//16,samples=N,transparent=False);world('#a99cff',.42);import clay3d;clay3d._m.clear()
camera((0,-40,0),(0,0,0),ortho=16)
light('AREA',(-8,-10,9),(0,0,0),1700,'#fff0dc',6);light('AREA',(9,-9,3),(1,0,-1),650,'#b9a6ff',7);light('AREA',(0,-9,-8),(0,0,-3),330,'#ff9fd8',7)
# gökyüzü: parmakla sıvanmış hamur
bpy.ops.mesh.primitive_grid_add(x_subdivisions=220,y_subdivisions=130,size=1,location=(0,3,0),rotation=(pi/2,0,0));o=bpy.context.object;o.scale=(18,11,1);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
finish(o,M('#3d2c9a',bump=.5,scale=.55,color2='#33238a',mixscale=.3,print_=.1),disp=.1,seed=3,freq=.5)
# parmak izi girdapları
def swirl(x,z,r,c,turn=2.2,w=.12,dr=1):
    tube([(x+r*(1-t/40)*cos(dr*t*turn*tau/40),2.55,z+r*.62*(1-t/40)*sin(dr*t*turn*tau/40)) for t in range(38)],w,M(c,bump=.5),taper=lambda u:.35+.65*sin(pi*min(1,u*1.05)))
for x,z,r,c,d in ((-1.2,2.5,1.25,'#4a37ad',1),(1.9,.75,1.0,'#4632a6',-1),(-6.3,-.4,1.05,'#4a37ad',-1),(6.6,-.5,1.0,'#4632a6',1),(-3.3,-.5,.7,'#4632a6',1),(3.6,3.3,.8,'#4a37ad',-1)):swirl(x,z,r,c,dr=d)
# ay
mx,mz=-4.7,1.55;A=[math.radians(52+t*(256/28)) for t in range(29)]
o=tube([(mx+.98*cos(a),1.2,mz+.98*sin(a)) for a in A],.66,M('#ffe9b0',bump=.45,scale=3),taper=lambda u:max(.06,sin(pi*u)**.8))
o.scale=(1,.55,1);o.location=(0,.5,0)
for x,z,r in ((-.98,.42,.16),(-.62,-.86,.12),(-1.2,-.3,.1)):ball((mx+x,.72,mz+z),r,M('#f3cf86'),scale=(1,.35,1))
tube([(mx-1.0+.2*cos(a),.62,mz+.02+.13*sin(a)) for a in [math.radians(200+i*14) for i in range(11)]],.035,M('#6b3a20'));ball((mx-.62,.66,mz-.32),.12,M('#ff9fb4'),scale=(1.2,.4,.8))
# halkalı gezegen
px,pz=5.2,1.75;ball((px,1,pz),.78,M('#ff8f6b',color2='#ffb27a',mixscale=1.1),scale=(1,.6,1));torus((px,.9,pz),1.18,.11,M('#ffd166'),rot=(math.radians(-24),math.radians(-20),0))
for x,z,r in ((-.25,.25,.13),(.2,-.3,.1)):ball((px+x,.5,pz+z),r,M('#e8704e'),scale=(1,.35,1))
# ipe asılı yıldızlar
def hang(x,z,r,c,rot=0):
    tube([(x,1.6,5),(x+.03,1.6,(z+5)/2),(x,1.6,z+r*.8)],.022,M('#c9b8ff',bump=0));star2(r,r*.52,r*.42,M(c,coat=.2),(x,1.5,z),rot=rot,bev=.07);torus((x,1.55,z+r*.98),.055,.022,M('#c9b8ff',bump=0),rot=(pi/2,0,0))
for x,z,r,c,ro in ((-7.2,2.2,.3,'#ffd166',.1),(-2.35,2.55,.36,'#ffc22e',-.12),(-.5,1.35,.22,'#fff3d9',.15),(1.35,2.75,.27,'#ffd166',.05),(3.15,1.75,.34,'#ffc22e',.14),(7.25,2.75,.32,'#fff3d9',-.1)):hang(x,z,r,c,ro)
# küçük yıldız topları
for i in range(46):
    x=random.uniform(-7.9,7.9);z=random.uniform(-1.9,4.3)
    if math.hypot(x-mx,z-mz)<1.9 or math.hypot(x-px,z-pz)<1.6:continue
    ball((x,2.3,z),random.choice((.03,.04,.055)),M(random.choice(('#fff3d9','#ffe08a','#cdbdff')),bump=0),disp=0,seg=16)
# kayan yıldız yok: bu haritanın tuzağıyla karışır
# bulutlar
def cloud(x,z,s,c,y=0,n=5,flat=.6):
    for i in range(n):
        u=i/(n-1)*2-1;r=s*(.62-.27*abs(u)+random.uniform(-.05,.05));ball((x+u*s*1.35,y+random.uniform(-.1,.1),z+r*.42),r,M(c,scale=2.2,print_=.07,bump=.45),scale=(1.08,flat,.95),disp=.09)
cloud(-6.55,-1.2,.72,'#8f7be0',.9);cloud(6.35,-1.15,.8,'#8f7be0',.9);cloud(2.3,-1.15,.42,'#6f5bc9',1.4)
def bank(z,c,s,y,amp,ph,n=15):
    for i in range(n):
        x=-8.8+17.6*i/(n-1);h=z+amp*cos(x*.42+ph)+random.uniform(-.12,.12);k=random.uniform(.62,1.3);ball((x+random.uniform(-.3,.3),y-.25*k,h+(1-k)*.45),s*k,M(c,scale=1.8,print_=.07,bump=.45),scale=(1.08,.5,.95),disp=.1)
    rbox((0,y+.3,z-2.6),(19,.6,4.4),M(c,print_=.07),bev=.2)
bank(-2.85,'#5a45bd',.98,1.5,.35,0,16);bank(-3.6,'#7a62d6',1.05,.3,.32,1.8,15);bank(-4.45,'#a78cf0',1.1,-1.0,.28,3.6,14)
render('png/gece.png');print('ok')
