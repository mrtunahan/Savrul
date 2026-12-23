"""Menüdeki sıralama kartının iki hamur fotoğrafı. python sirakart.py lig|ko 40 640 → png/kart_*.png → www/assets/sc/ (512x400, kalite 84)"""
import sys;ARG=sys.argv[1:];sys.argv=sys.argv[:1]+['-']
exec(open('props.py').read().split('# ---- tuzaklar ----')[0])
AD=ARG[0];N=int(ARG[1]);WI=int(ARG[2])
random.seed(7);reset(w=WI,h=round(WI/1.28),samples=N,transparent=False);world('#e8f2ff',.72);import clay3d;clay3d._m.clear()
camera((0,-30,0),(0,0,0),ortho=6.4 if ARG[0]=='ko' else 6.1)
light('AREA',(-4,-8,6),(0,0,0),1050,'#fff2da',4);light('AREA',(5,-7,1),(0,0,-.5),420,'#ffe2c4',4)
LIG=AD=='lig'
def back(c,c2):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=120,y_subdivisions=90,size=1,location=(0,3,0),rotation=(pi/2,0,0));o=bpy.context.object;o.scale=(8,6.6,1);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    finish(o,M(c,bump=.45,scale=.8,color2=c2,mixscale=.5,print_=.1),disp=.06,seed=3,freq=.8)
def rays(x,z,c,n=9,r=5):
    for i in range(n):
        a=tau*i/n+.17;tube([(x+cos(a)*.3,2.7,z+sin(a)*.3),(x+cos(a)*r,2.7,z+sin(a)*r)],.42,M(c,bump=.4),taper=lambda u:.12+u)
def hill(z,c,c2,y=0,amp=.18):
    for i in range(9):
        x=-3.6+7.2*i/8;ball((x,y,z-1.2+amp*cos(x*.9)),1.25,M(c,color2=c2,mixscale=1.4),scale=(1.05,.7,1),disp=.05)
def cloud(x,z,s):
    for u in (-1,-.35,.35,1):ball((x+u*s,2.1,z+(.28 if abs(u)<.9 else 0)*s),s*(.62 if abs(u)<.9 else .45),M('#fffaf0'),scale=(1.05,.5,.95),disp=.05)
def eyes(x,z,s,y,dizzy=False):
    for k in (-1,1):
        ex=x+k*.3*s;ball((ex,y,z+.12*s),.26*s,M('#fffaf0'),scale=(1,.5,1.1),disp=0)
        if dizzy:
            for q in (1,-1):tube([(ex-.13*s,y-.15*s,z+.12*s-q*.13*s),(ex+.13*s,y-.15*s,z+.12*s+q*.13*s)],.04*s,M('#33221c'))
        else:ball((ex+.05*s,y-.12*s,z+.12*s),.13*s,M('#2b1a14',coat=.6),scale=(1,.5,1),disp=0)
if LIG:
    back('#8a5be0','#7a48d4');rays(0,.35,'#a47bf0',10)
    hill(-2.0,'#6fbf3d','#5cab30')
    G=M('#ffbf26',rough=.35,coat=.45,color2='#f7ab12',mixscale=1)
    # kupa
    lathe([(0,-.95),(.2,-.95),(.2,-.55),(.42,-.35),(.86,.15),(1.02,.95),(1.1,1.05),(1.02,1.14),(.86,1.02),(0,.9)],G,(0,-.6,.35))
    for k in (-1,1):tube([(k*(.98-.42*t/12+.66*sin(pi*t/12)),-.6,.35+.92-1.12*t/12) for t in range(13)],.14,G)
    lathe([(0,-1.3),(.62,-1.3),(.6,-1.02),(.3,-.92),(0,-.92)],G,(0,-.6,.35));rbox((0,-.6,-1.12),(1.5,1.1,.36),M('#8a4a22'),bev=.12)
    star2(.5,.25,.18,M('#fff3c4',coat=.3),(0,-1.62,.86))
    # iki yanda rütbe madalyaları
    for k,c,c2,f in ((-1,'#19b5a5','#c9fff4','#ff5d55'),(1,'#ff6b3d','#ffe6b0','#3f8cff')):
        x=k*2.18;z=-.05
        for i in range(10):
            a=tau*i/10;ball((x+.62*cos(a),-.1,z+.62*sin(a)),.19,M(c),scale=(1,.7,1),disp=.02)
        ball((x,-.15,z),.66,M(c),scale=(1,.4,1),disp=.02);ball((x,-.36,z),.46,M(c2),scale=(1,.3,1),disp=.02);star2(.32,.15,.14,M(f,coat=.2),(x,-.6,z),rot=k*.12)
        tube([(x-.24,.1,z+.6),(x-.3,.15,2.7)],.15,M('#ff5148' if k<0 else '#3f7fe8'));tube([(x+.24,.1,z+.6),(x+.3,.15,2.7)],.15,M('#fff3d9'))
    for i in range(16):
        x,z=random.uniform(-3,3),random.uniform(.2,2.4)
        if abs(x)<1.5 and z<1.7:continue
        rbox((x,1.4,z),(.17,.08,.1),M(random.choice(('#ffd23d','#ff7b9c','#7fe3ff','#9be35a'))),bev=.03,rot=(0,random.uniform(0,3),0))
else:
    back('#4db7f2','#37a4e6');rays(.35,.25,'#7bcdf8',10);cloud(-2.35,1.75,.5);cloud(2.5,-.25,.42)
    hill(-2.05,'#7ccb3e','#64b52f')
    star2(1.95,1.05,.3,M('#ff8a1f'),(.3,1.2,.25),n=10,rot=.1);star2(1.45,.8,.3,M('#ffd23a'),(.3,.7,.25),n=10,rot=.35)
    # yaylı eldiven soldan
    R1=M('#ee3a33',rough=.4,coat=.35)
    ball((-.62,-1.2,-.12),.86,R1,scale=(1.12,.85,.98));ball((-.95,-1.95,.18),.34,R1,scale=(1.25,.75,.8));tube([(-.3,-1.95,.42),(.02,-1.9,.1),(-.05,-1.85,-.3)],.05,M('#b92420'))
    rbox((-1.62,-1.2,-.12),(.42,1.05,1.05),M('#fff6e6'),bev=.16)
    tube([(-1.85-1.9*t/60,-1.2+.34*cos(t*.62),-.12+.36*sin(t*.62)) for t in range(61)],.12,M('#ffc62b',rough=.4,coat=.2))
    # savrulan Mavi
    ball((1.5,-1.1,.72),.82,M('#2f6fe6',coat=.12),scale=(1.0,.95,1.06),rot=(0,.35,0));eyes(1.55,.78,.95,-1.95,True)
    tube([(1.32,-1.98,.28),(1.5,-2.0,.4),(1.7,-1.98,.3)],.05,M('#33221c'))
    for x,z in ((1.02,-.12),(1.6,-.2)):ball((x,-1.2,z),.24,M('#2458bd'),scale=(1.3,.9,.8))
    for x,z,r,c in ((2.55,1.75,.3,'#ffd23a'),(.75,1.95,.24,'#fff3c4'),(2.75,.55,.2,'#fff3c4')):star2(r,r*.5,.12,M(c,coat=.3),(x,-1.6,z),rot=x)
    for k in range(3):tube([(1.9+.36*k,-.9,-.62+.2*k),(2.2+.36*k,-.9,-.95+.2*k)],.055,M('#ffffff'))
render('png/kart_%s.png'%AD);print('ok')
