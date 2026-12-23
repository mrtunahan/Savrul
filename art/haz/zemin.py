"""Savrul platform şeritleri, destekler ve alt sınır dalgaları. python zemin.py ad1 ad2 …
Şerit: 1050 px geniş, 100 px = 1 birim, üst yüzey z=0. Oyun şeridi zeminin eğrisine göre kolon kolon giydirir."""
import sys;ARG=sys.argv[1:];sys.argv=sys.argv[:1]+['-']
exec(open('props.py').read().split('# ---- tuzaklar ----')[0]);P.clear()
R='#e8413c';Y='#ffc22e';B='#2f6fe0';G='#2fae66';V='#7b3fc9';W='#fff6e2';K='#ff7fae';T='#14b9b0';O='#ff8a2a'
def stage2(w,h,upx,cx=0,cz=0,tilt=0):
    s=reset(w=w,h=h,samples=36,transparent=True);world('#b4c0dc',.78);import clay3d;clay3d._m.clear()
    camera((cx,-30,cz+tilt),(cx,0,cz),ortho=max(w,h)/upx)
    light('SUN',(-5,-9,11),(0,0,0),2.5,'#fff0d6',angle=.18);light('SUN',(7,-8,2),(0,0,0),.75,'#cfe0ff',angle=.5);light('SUN',(2,7,9),(0,0,0),1.5,'#ffe2b0',angle=.3)
def act(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def app(o,kind,**k):
    act(o);m=o.modifiers.new('m',kind)
    for a,b in k.items():setattr(m,a,b)
    bpy.ops.object.modifier_apply(modifier='m')
def box(x0,x1,z0,z1,d=1.2,bev=.12,y=0,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,y,(z0+z1)/2),rotation=(0,rot,0));o=bpy.context.object;o.scale=(x1-x0,d,abs(z1-z0));bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    app(o,'BEVEL',width=min(bev,abs(z1-z0)*.48,(x1-x0)*.48),segments=5);return o
def blob(x,z,r,sx=1,sz=1,y=0,sy=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,radius=r,location=(x,y,z));o=bpy.context.object;o.scale=(sx,sy,sz);return o
def melt(os_,mat,vox=.075,disp=.05,freq=1.3,sm=4):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_:o.select_set(True)
    bpy.context.view_layer.objects.active=os_[0]
    if len(os_)>1:bpy.ops.object.join()
    o=bpy.context.object;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    app(o,'REMESH',mode='VOXEL',voxel_size=vox);app(o,'SMOOTH',factor=.5,iterations=sm);return finish(o,mat,disp=disp,seed=random.random()*50,freq=freq)
def slab(x0,x1,z0,z1,c,d=1.2,bev=.12,y=0,disp=.03,**k):return melt([box(x0,x1,z0,z1,d,bev,y)],M(c,**k),disp=disp)
def turf(c,drop=.5,n=15,r=.36,var=.14,x=5.2,z=0,y=0,**k):
    os_=[box(-x,x,z,z-drop,1.4,.22,y)]
    for i in range(n):
        u=-x+.36+(2*x-.72)*i/(n-1);q=r*random.uniform(.85,1.2);os_.append(blob(u,z-drop-random.uniform(-.02,var),q,1.15,1,y-.28,.9))
    return melt(os_,M(c,**k),disp=.045)
def peb(x,z,r,c,y=-.66,**k):return ball((x,y,z),r,M(c,**k),scale=(1.25,.5,.9),rot=(0,random.uniform(-.5,.5),0),disp=.05,seg=28)
def pebbles(cs,n,z0,z1,x=4.6,r=(.13,.26),y=-.66):
    for i in range(n):peb(-x+2*x*(i+.5)/n+random.uniform(-.15,.15),random.uniform(z0,z1),random.uniform(*r),cs[i%len(cs)],y)
S={}
def strip(h,w=1050,upx=100,cz=None,**k):
    def d(f):S[f.__name__]=(f,w,h,upx,-h/upx/2+.04 if cz is None else cz,k);return f
    return d
def flower(x,z,c,r=.12,y=-.86):
    for k in range(5):
        a=tau*k/5+.3;ball((x+r*cos(a),y,z+r*sin(a)),r*.62,M(c),scale=(1,.5,1),seg=16)
    ball((x,y-.05,z),r*.5,M(Y),seg=16)
# ---- şeritler ----
@strip(100)
def z_dock():
    slab(-4.95,4.95,-.3,-.82,'#8a4f2c',d=.9,bev=.16,color2='#75401f')
    for i in range(6):
        a=-5.2+i*10.4/6;slab(a+.02,a+10.4/6-.02,0,-.4,('#d99a58','#c98546')[i%2],d=1.3,bev=.13,color2=('#c98546','#b87238')[i%2])
        for u in (.22,10.4/6-.22):ball((a+u,-.68,-.2),.065,M(Y),seg=16)
    for x in (-3.5,0,3.5):
        for k in (-1,0,1):slab(x+k*.13-.065,x+k*.13+.065,-.36,-.9,W,d=1.12,bev=.06,disp=.01)
@strip(118)
def z_pier():
    n=15
    for i in range(n):
        x=-5.2+10.4*(i+.5)/n;bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.325,depth=1.1,location=(x,0,-.68),rotation=(pi/2,0,0));o=bpy.context.object;app(o,'BEVEL',width=.09,segments=4);finish(o,M(('#a8552f','#94482a')[i%2]),disp=.02,seed=i)
        ball((x,-.55,-.68),.24,M('#f0c089'),scale=(1,.12,1),seg=24);torus((x,-.58,-.68),.13,.022,M('#c98546'),rot=(pi/2,0,0))
    for i in range(5):
        a=-5.2+i*2.08;slab(a+.02,a+2.06,0,-.4,('#c9744a','#b9643c')[i%2],d=1.3,bev=.14,color2='#b05c36')
        for u in (.24,1.84):ball((a+u,-.68,-.2),.065,M(W),seg=16)
@strip(122)
def z_truss():
    n=16
    for i in range(n):
        x=-4.95+9.9*i/n;q=9.9/n;tube([(x,-.1,-.38),(x+q/2,-.1,-1.02)],.075,M('#ffab5e'));tube([(x+q/2,-.1,-1.02),(x+q,-.1,-.38)],.075,M('#ffab5e'))
    slab(-5.05,5.05,-.94,-1.16,'#c4493c',d=.5,bev=.1);slab(-5.12,5.12,-.2,-.5,'#dc5a48',d=1.0,bev=.12);slab(-5.2,5.2,0,-.26,'#ffe3ae',d=1.3,bev=.12)
    for i in range(9):ball((-4.6+9.2*i/8,-.54,-.38),.075,M(Y),seg=16)
def bridge(stone,coping,ring,n=4):
    body=box(-5.0,5.0,-.18,-1.62,1.1,.12);app(body,'REMESH',mode='VOXEL',voxel_size=.05)
    for i in range(n):
        x=-5+10*(i+.5)/n;bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=1,depth=4,location=(x,0,-1.72),rotation=(pi/2,0,0));c=bpy.context.object;c.scale=(10/n*.36,1.02,1);
        app(body,'BOOLEAN',object=c,operation='DIFFERENCE',solver='EXACT');bpy.data.objects.remove(c)
    app(body,'REMESH',mode='VOXEL',voxel_size=.05);app(body,'SMOOTH',factor=.5,iterations=5);finish(body,M(stone[0]),disp=.03,seed=3)
    for i in range(n):
        x=-5+10*(i+.5)/n;m=9
        for k in range(m):
            a=pi*(k+.5)/m;ball((x+(10/n*.36+.1)*cos(a),-.5,-1.72+(1.12)*sin(a)),.15,M(ring[k%2]),scale=(1.05,.55,.9),rot=(0,-a,0),seg=20)
    m=22
    for i in range(m):
        a=-5.1+10.2*i/m;slab(a+.015,a+10.2/m-.015,-.2,-.5,stone[1+i%2],d=1.24,bev=.08,disp=.02)
    slab(-5.22,5.22,0,-.24,coping,d=1.4,bev=.11)
@strip(168)
def z_bridge_l():
    random.seed(1);bridge(('#8f98a6','#a9b1bd','#98a1af'),'#e7e2d6',('#b9c0ca','#7f8896'),n=3)
@strip(168)
def z_bridge_p():bridge(('#c99a74','#e6bd92','#d9ab80'),'#fff0d8',('#f3d3aa','#b98660'))
@strip(168)
def z_bridge_v():bridge(('#b8604c','#d57c5e','#c66d52'),'#ffe9cf',('#ffe0bd','#a8503e'))
def cliff(cs,h=1.75,x=4.95,bev=.6,y=0):
    body=box(-x,x,-.2,-h,1.15,bev,y);return melt([body],M(cs[0],color2=cs[1],mixscale=.8,bump=.5),disp=.1,freq=1.1)
@strip(204)
def z_bank():
    cliff(('#7d8a86','#66746f'),1.96);pebbles(('#a9b7b0','#5a6863','#c2cfc4','#8fa39a'),13,-1.6,-.98);turf('#7fc14a',.46,n=16)
    for x in (-3.9,-.7,2.8):
        ball((x,-.8,-.52),.17,M('#4f9d3a'),scale=(1.4,.4,.7),rot=(0,.4,0),seg=20)
@strip(204)
def z_garden():
    cliff(('#8a5a3c','#744a30'),1.96);pebbles(('#caa27a','#5d3a28','#e0bd94','#9b6c49'),11,-1.62,-1.05);turf('#6fbf4c',.44,n=17)
    for x,z,c in ((-4.3,-.42,K),(-2.6,-.6,'#ffd0e1'),(-1.1,-.36,K),(.9,-.58,'#ffd0e1'),(2.4,-.4,K),(4.2,-.55,'#ffd0e1')):flower(x,z,c)
@strip(204)
def z_tropical():
    cliff(('#c98f56','#b57a44'),1.96);pebbles(('#ffd9a0','#9a6236','#ffb27a','#e8c08c'),12,-1.62,-1.05);turf('#35b26a',.5,n=13,r=.42,var=.2)
    for i in range(9):
        x=-4.5+9*i/8;tube([(x,-.7,-.2),(x+.22,-.95,-.5),(x+.3*(-1)**i,-1.0,-.95)],.085,M('#8ed84a'),taper=lambda u:1.25-u)
    for x,z,c in ((-3.4,-.42,O),(.2,-.38,R),(3.5,-.44,Y)):flower(x,z,c,.13,-1.05)
def layers(cs,top,h=1.95):
    n=len(cs);z=-.18
    for i,c in enumerate(cs):
        t=(h-.18)/n;w=5.12-.1*(i%2)-.16*max(0,i-1)**1.35;slab(-w,w,z+.05,z-t-.03,c,d=1.25-.08*(i%2),bev=.17,disp=.07);z-=t
    slab(-5.2,5.2,0,-.3,top,d=1.45,bev=.14,disp=.045)
@strip(204)
def z_mesa():
    layers(('#d8764a','#f2b680','#c4603c','#e79560','#a84e33'),'#ffcf9c');pebbles(('#ffd9ae','#8f3f2a'),8,-1.6,-.5,r=(.08,.15))
@strip(204)
def z_dune():
    layers(('#e2a045','#ffd98f','#cf8634','#f0bb62','#b16c2a'),'#ffe5a8');
    for i in range(7):
        x=-4.2+8.4*i/6;(star2(.17,.08,.1,M('#fff3cf'),(x,-.68,-1.02)) if i%2 else torus((x,-.66,-1.02),.13,.045,M('#fff3cf'),rot=(pi/2,0,0)))
@strip(124)
def z_temple():
    n=23
    for i in range(n):
        x=-4.95+9.9*i/(n-1);bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.2,depth=1.2,location=(x,-.05,-.42),rotation=(pi/2,0,0));o=bpy.context.object;app(o,'BEVEL',width=.06,segments=3);finish(o,M(('#6a3b58','#5a3049')[i%2]),disp=.01,seed=i);ball((x,-.66,-.42),.085,M(Y),scale=(1,.4,1),seg=16)
    slab(-4.9,4.9,-.6,-.96,'#c93a34',d=.9,bev=.13,color2='#b5312d');slab(-5.2,5.2,0,-.28,'#ee5a4c',d=1.4,bev=.12)
    for x in (-4.75,4.75):slab(x-.24,x+.24,-.56,-1.02,Y,d=1.05,bev=.1)
    for x in (-2.4,0,2.4):star2(.15,.07,.1,M(Y),(x,-.5,-.78))
@strip(124)
def z_balcony():
    n=19;slab(-4.7,4.7,-.3,-.9,'#b98660',d=.3,bev=.08,y=.35)
    for i in range(n):
        x=-4.75+9.5*i/(n-1);lathe([(0,-.86),(.13,-.86),(.09,-.74),(.17,-.6),(.09,-.4),(.13,-.28),(0,-.28)],M('#ffe9cb'),loc=(x,-.12,0),seg=24)
    slab(-5.1,5.1,-.84,-1.12,'#e9c49c',d=1.1,bev=.11);slab(-5.2,5.2,0,-.3,'#fff3dd',d=1.35,bev=.12)
    for x in (-3.2,3.2,0):
        for k in range(9):ball((x+random.uniform(-.55,.55),-.8,-.42+random.uniform(-.13,.12)),random.uniform(.11,.17),M('#4fae52'),seg=18)
        for k in range(5):ball((x-.44+.22*k,-.95,-.38+random.uniform(-.09,.09)),.1,M((R,K)[k%2]),seg=18)
@strip(150)
def z_roof():
    slab(-4.98,4.98,-.2,-1.44,'#a84634',d=1.0,bev=.12)
    for r in range(4):
        m=15
        for i in range(m+1):
            a=-5.02+10.04*(i-(r%2)*.5)/m;x0=max(-5.0,a+.02);x1=min(5.0,a+10.04/m-.02)
            if x1-x0>.12:slab(x0,x1,-.24-r*.3,-.24-r*.3-.27,('#cf5d46','#c25240','#d86a50')[(i*2+r)%3],d=1.12,bev=.07,disp=.015)
    for i in range(6):
        x=-4.1+8.2*i/5;slab(x-.32,x+.32,-.42,-1.12,'#33405f',d=1.24,bev=.08);slab(x-.24,x+.24,-.49,-1.05,'#ffd86b',d=1.32,bev=.06,disp=.01);slab(x-.03,x+.03,-.49,-1.05,'#33405f',d=1.38,bev=.02,disp=0);slab(x-.24,x+.24,-.74,-.8,'#33405f',d=1.38,bev=.02,disp=0)
    slab(-5.2,5.2,0,-.28,'#ffe6c4',d=1.4,bev=.12)
@strip(116)
def z_scaffold():
    n=12
    for i in range(n):
        x=-4.9+9.8*i/n;q=9.8/n;tube([(x,-.1,-.4),(x+q,-.1,-.98)],.06,M('#5f9ff0'));tube([(x,-.05,-.98),(x+q,-.05,-.4)],.06,M('#3f7fd8'))
    slab(-5.0,5.0,-.9,-1.1,'#2f62b8',d=.5,bev=.09)
    m=21
    for i in range(m):
        a=-5.18+10.36*i/m;slab(a+.005,a+10.36/m-.005,0,-.42,(Y,'#3a3550')[i%2],d=1.3,bev=.09,disp=.02)
@strip(212)
def z_ice():
    b=box(-4.95,4.95,-.2,-1.5,1.15,.4);ps=[b]
    for i in range(12):
        x=-4.5+9*i/11;h=random.uniform(.35,.75);bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=.36,radius2=.03,depth=h,location=(x,0,-1.4-h/2),rotation=(pi,0,0));ps.append(bpy.context.object)
    melt(ps,M('#7cc4f0',color2='#a6def9',mixscale=.9,rough=.25,coat=.7),disp=.09,freq=1.2)
    for i in range(9):
        x=-4.3+8.6*i/8;ball((x,-.62,-1.0+random.uniform(-.25,.2)),random.uniform(.16,.27),M(('#c9efff','#4c9fdc')[i%2],rough=.2,coat=.8),scale=(1,.4,1.25),rot=(0,random.uniform(-.6,.6),0),seg=20)
    turf('#ffffff',.38,n=14,r=.34,var=.26,rough=.75)
@strip(196)
def z_lime():
    cliff(('#eed8c2','#dfc4ab'),1.5,bev=.4)
    for i in range(25):
        x=-4.85+9.7*i/24;h=random.uniform(.75,1.5);tube([(x,-.62,-.3),(x+random.uniform(-.04,.04),-.7,-.3-h*.6),(x,-.62,-.3-h)],random.uniform(.13,.2),M(('#fffaf0','#fbeedd')[i%2]),taper=lambda u:1.1-.5*u)
    turf('#ffffff',.3,n=19,r=.27,var=.1,rough=.7)
@strip(142)
def z_city():
    slab(-4.98,4.98,-.2,-1.34,'#4a47a3',d=1.05,bev=.24,color2='#3d3a8c')
    for i in range(11):
        x=-4.4+8.8*i/10;c=('#7dffe6','#ff9be6','#ffe27a')[i%3];torus((x,-.56,-.86),.2,.05,M('#2b2968'),rot=(pi/2,0,0));ball((x,-.55,-.86),.17,M(c,rough=.3,coat=.4),scale=(1,.3,1),seg=22)
    slab(-5.05,5.05,-.44,-.56,'#7dffe6',d=1.16,bev=.05,disp=.01);turf('#3fc48a',.26,n=21,r=.2,var=.08)
    for i in range(6):flower(-4.2+8.4*i/5,-.3,(K,'#c98bff')[i%2],.1,-.92)
@strip(150)
def z_cloud():
    ps=[box(-4.9,4.9,-.1,-.8,1.1,.3)]
    for i in range(13):ps.append(blob(-4.55+9.1*i/12,-.86+random.uniform(-.1,.12),random.uniform(.38,.56),1,1,-.1))
    melt(ps,M('#c3a6ee',color2='#d9b9f2',mixscale=.8),disp=.04)
    turf('#fff1e6',.34,n=12,r=.36,var=.12)
    for i in range(6):star2(.15,.07,.09,M(Y),(-4+8*i/5,-.78,-.98+.1*(i%2)))
# ---- destekler ----
@strip(60,w=512,cz=0)
def d_kiris():
    slab(-2.5,2.5,.24,-.24,'#a8623a',d=.5,bev=.16,color2='#8f4f2c')
    for x in (-2.2,2.2):ball((x,-.27,0),.08,M(Y),seg=16)
def pillar(a,b,c):
    for i in range(6):
        z=1.3-i*.46;slab(-.36-.03*(i%2),.36+.03*(i%2),z,z-.44,(a,b)[i%2],d=.8,bev=.13)
    slab(-.5,.5,1.55,1.28,c,d=1,bev=.11);slab(-.56,.56,-1.2,-1.56,c,d=1.1,bev=.13)
@strip(320,w=120,cz=0)
def d_ayak_p():pillar('#d9ab80','#c99a74','#fff0d8')
@strip(320,w=120,cz=0)
def d_ayak_v():pillar('#d57c5e','#c66d52','#ffe9cf')
@strip(860,w=230,upx=200,cz=0)
def d_kule():
    for s in (-1,1):slab(s*.3-.1,s*.3+.1,2.05,-2.05,'#d8594a',d=.4,bev=.07,color2='#c44c40')
    for z in (1.98,1.45,.62,-.1,-.75,-1.35):slab(-.46,.46,z+.09,z-.09,'#ffab5e',d=.5,bev=.06)
    for z0,z1 in ((1.4,.7),(.55,-.03)):tube([(-.25,-.05,z0),(.25,-.05,z1)],.035,M('#ffd08a'));tube([(.25,-.05,z0),(-.25,-.05,z1)],.035,M('#ffd08a'))
    slab(-.53,.53,-1.86,-2.12,'#7a4a5c',d=.7,bev=.08)
    for s in (-1,1):ball((s*.3,0,2.1),.1,M(Y),seg=20)
@strip(400,w=512,cz=0)
def d_kaya():
    m=(M('#d8d8d8',color2='#c4c4c4'),M('#bdbdbd'),M('#ededed'));random.seed(5);it=[]
    for r in range(5):
        for i in range(4):it.append(((i+.5*(r%2))*1.28-2.56+random.uniform(-.1,.1),1.7-r*.86,random.uniform(.62,.78),random.choice(m),random.uniform(.8,1.0)))
    slab(-4,4,2.4,-2.4,'#9a9a9a',d=.4,bev=.1,y=.7)
    for x,z,r,mt,k in it:
        for dx in (-5.12,0,5.12):
            if abs(x+dx)<3.6:ball((x+dx,0,z),r,mt,scale=(1.12,.7,k*.82),disp=.09,seed=x*3+z,seg=36)
def facade(wall,frame,lit,extra=None):
    slab(-2.2,2.2,2.2,-2.2,wall,d=.4,bev=.02,y=.3,disp=.03)
    for i in range(-2,3):
        for j in range(-2,3):
            x=i*.64+.32;z=j*.64+.32;c=lit[(i*3+j*2+ (i*j))%len(lit)] if False else lit[((i%2)+2*(j%2))%len(lit)]
            slab(x-.17,x+.17,z+.22,z-.22,frame,d=.3,bev=.07,disp=.01);slab(x-.11,x+.11,z+.16,z-.16,c,d=.42,bev=.05,disp=.005)
@strip(256,w=256,upx=200,cz=0)
def d_cephe_k():facade('#8d3f42','#d85a48',('#ffcf7e','#ffe2a6','#ffc062','#ffcf7e'))
@strip(256,w=256,upx=200,cz=0)
def d_cephe_n():facade('#3a5488','#27355f',('#ffd86b','#4d6aa6','#4d6aa6','#ffe7a0'))
@strip(256,w=256,upx=200,cz=0)
def d_cephe_s():facade('#4b4a9e','#2f2d6e',('#7dffe6','#5f5cb8','#ff9be6','#7dffe6'))
@strip(190,cz=-.95)
def d_basamak():
    for r in range(3):
        x=4.3+.42*r;z=-.12-r*.56;n=8+r
        for i in range(n):
            u=-x+2*x*(i+.5)/n;q=x/n
            melt([box(u-q*.98,u+q*.98,z,z-.62,1.0,.22,-.35*r),blob(u,z-.1,q*.9,1,.35,-.35*r-.42)],M(('#fffaf0','#f6e8d6')[(i+r)%2]),disp=.03)
            ball((u,-.35*r-.45,z+.0),q*.74,M('#46c9d8',rough=.2,coat=.7),scale=(1,.8,.17),seg=28)
            tube([(u-q*.3,-.35*r-.98,z-.2),(u-q*.3,-.35*r-1.0,z-.5)],.07,M('#ffffff'))
# ---- alt sınır (tekrarlanır, renksiz) ----
def tile(items,per=5.12):
    for f,x,a in items:
        for dx in (-per,0,per):
            if abs(x+dx)<per*.5+1.3:random.seed(int(x*997)+7);f(x+dx,*a)
@strip(150,w=512,cz=-.45)
def s_su():
    def wave(x,c,z,y):
        melt([blob(x,z,.5,1.0,.62,y,.9),blob(x+.3,z+.2,.2,1.2,.9,y)],M(c),disp=.02);tube([(x-.42,y-.45,z+.05),(x-.1,y-.5,z+.3),(x+.3,y-.36,z+.36),(x+.46,y-.4,z+.2)],.055,M('#ffffff'))
    slab(-4,4,-.42,-1.6,'#c8c8c8',d=.6,bev=.05,y=.2);tile([(wave,-2.56+.64*i+.32,('#dcdcdc',-.36,0)) for i in range(8)])
    tile([(wave,-2.56+1.28*i+.64,('#f0f0f0',-.82,-.5)) for i in range(4)])
@strip(150,w=512,cz=-.45)
def s_ot():
    slab(-4,4,-.5,-1.6,'#b4b4b4',d=.6,bev=.05,y=.2)
    def blade(x,h,l,c,y):cone((x+l*.3,y,-.62+h/2),.13,.03,h,M(c),rot=(0,l,0));ball((x+l*.3+h/2*sin(l),y,-.62+h/2+h/2*cos(l)),.05,M(c),seg=12)
    random.seed(9);it=[]
    for i in range(24):it.append((blade,-2.56+5.12*i/24,(random.uniform(.55,.95),random.uniform(-.45,.45),('#ffffff','#d2d2d2','#e6e6e6')[i%3],random.uniform(-.3,.3))))
    tile(it);tile([(lambda x,r:ball((x,-.35,-.78),r,M('#c4c4c4'),scale=(1.3,.8,.7),seg=24),-2.56+.64*i,(.42,)) for i in range(8)])
@strip(150,w=512,cz=-.45)
def s_puf():
    slab(-4,4,-.62,-1.6,'#c4c4c4',d=.6,bev=.05,y=.3)
    def puf(x,w,z,y,c):
        n=4;melt([blob(x+w*(k/(n-1)-.5)+random.uniform(-.05,.05),z+random.uniform(.0,.34)*(1-abs(k/(n-1)-.5)*1.7),random.uniform(.3,.44),1.1,1,y) for k in range(n)]+[blob(x,z-.3,w*.5,1.1,.55,y)],M(c),disp=.03)
        tube([(x-w*.22,y-.44,z+.02),(x-w*.12,y-.5,z+.2),(x+w*.04,y-.47,z+.22),(x+w*.1,y-.5,z+.08)],.035,M('#ffffff'))
    tile([(puf,-2.56+5.12*(i+.5)/4,((1.25,.95,1.4,1.05)[i],(-.38,-.5,-.34,-.46)[i],0,('#e0e0e0','#d2d2d2')[i%2])) for i in range(4)])
    tile([(puf,-2.56+5.12*i/3,((1.5,1.2,1.7)[i],-1.0,-.6,('#ffffff','#f2f2f2','#f8f8f8')[i])) for i in range(3)])
@strip(150,w=512,cz=-.45)
def s_kum():
    slab(-4,4,-.62,-1.6,'#c4c4c4',d=.6,bev=.05,y=.3)
    def kum(x,w,h,z,y,c):
        ball((x,y,z),1,M(c),scale=(w,.7,h),disp=.04,seg=40)
        for k in range(2):
            u=.34+.3*k;tube([(x-w*u,y-.62,z+h*(.62-.32*k)),(x-w*.1,y-.7,z+h*(.78-.36*k)),(x+w*.3,y-.68,z+h*(.62-.36*k)),(x+w*(u+.16),y-.56,z+h*(.42-.34*k))],.035,M('#ffffff'))
    tile([(kum,-2.56+5.12*(i+.5)/3,((1.35,1.1,1.25)[i],(.62,.5,.56)[i],-.62,0,('#dedede','#d0d0d0','#e6e6e6')[i])) for i in range(3)])
    tile([(kum,-2.56+5.12*i/2,((1.8,1.55)[i],(.56,.62)[i],-1.12,-.6,('#ffffff','#f0f0f0')[i])) for i in range(2)])
@strip(150,w=512,cz=-.45)
def s_buz():
    slab(-4,4,-.42,-1.6,'#cfcfcf',d=.6,bev=.05,y=.3);random.seed(6)
    def sh(x,h,l,c,y):cone((x,y,-.6+h/2),.3,.04,h,M(c,rough=.25,coat=.6),rot=(0,l,.4),seg=5)
    tile([(sh,-2.56+5.12*i/11,(random.uniform(.55,1.0),random.uniform(-.35,.35),('#ffffff','#dcdcdc','#eeeeee')[i%3],random.uniform(-.3,.3))) for i in range(11)])
    tile([(lambda x,r:ball((x,-.4,-.84),r,M('#ffffff'),scale=(1.4,.8,.5),seg=24),-2.56+5.12*(i+.5)/7,(.42,)) for i in range(7)])
# ---- düşme sıçramaları (renksiz; oyun haritanın rengine boyar) ----
def fan(n,spread,f):
    random.seed(n)
    for i in range(n):
        a=(-spread+2*spread*i/(n-1))*pi/180;f(i,a,1-.32*abs(i-(n-1)/2)/((n-1)/2)*random.uniform(.8,1.25))
@strip(300,w=480,cz=1.2)
def d_sicrat():
    def dil(i,a,k):
        L=(1.75 if i%2==0 else 1.2)*k;pts=[(sin(a)*L*t*(1+.25*t),L*t-.28*L*t*t*abs(sin(a))) for t in (0,.14,.28,.42,.56,.7,.84,1)]
        melt([blob(.25*sin(a)*2+x,z,.33*(1-j/7)+.085,1,1,-.2*(i%2)) for j,(x,z) in enumerate(pts)]+[blob(.5*sin(a)+pts[-1][0],pts[-1][1]+.02,.155,1,1.1,-.2*(i%2))],M(('#ffffff','#dcdcdc')[i%2],rough=.35,coat=.5),vox=.05,disp=.02)
        ball((.5*sin(a)+pts[-1][0]*1.12+.06*sin(a),-.2,pts[-1][1]+.34+.12*(i%3)),.1-.02*(i%2),M('#ffffff',rough=.35),seg=20)
    fan(7,62,dil)
    for i in range(9):ball((-1.25+2.5*i/8,-.55,-.02+.05*(i%2)),.27,M(('#f4f4f4','#d8d8d8')[i%2],rough=.35),scale=(1.2,.8,.62),seg=28)
@strip(300,w=400,cz=1.2)
def d_toz():
    fan(6,72,lambda i,a,k:melt([blob(sin(a)*1.15*k,cos(a)*1.05*k+.1,.42+.06*(i%2),1,1,-.2*(i%2)),blob(sin(a)*.75*k-.15,cos(a)*.62*k+.1,.4,1,1,-.2*(i%2)),blob(sin(a)*1.4*k+.12,cos(a)*1.25*k+.32,.22,1,1,-.3*(i%2))],M(('#ffffff','#dedede')[i%2]),vox=.06,disp=.03))
    for i in range(6):ball((-1.35+2.7*i/5,-.6,.05),.36,M(('#f6f6f6','#e0e0e0')[i%2]),scale=(1.15,.8,.75),seg=28)
@strip(300,w=400,cz=1.2)
def d_kirik():
    fan(9,66,lambda i,a,k:cone((sin(a)*(.35+.6*(1.5 if i%2==0 else 1)*k),-.25*(i%2),cos(a)*(.35+.6*(1.5 if i%2==0 else 1)*k)-.1),.24,.03,(1.7 if i%2==0 else 1.15)*k,M(('#ffffff','#d6d6d6')[i%2],rough=.22,coat=.6),rot=(0,a,.4*i),seg=5))
    for i in range(7):ball((-1.2+2.4*i/6,-.6,0),.3,M('#ffffff'),scale=(1.2,.8,.6),seg=24)
if __name__=='__main__':
    import time
    for n in ARG or list(S):
        t=time.time();f,w,h,u,cz,k=S[n];random.seed(n);stage2(w,h,u,0,cz);f();render(os.path.join(OUT,n+'.png'));print('ok',n,round(time.time()-t,1),flush=True)
