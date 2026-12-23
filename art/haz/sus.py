"""Platform süsleri (deco_*). python sus.py ad1 ad2 …"""
import sys;ARG=sys.argv[1:];sys.argv=sys.argv[:1]+['-']
exec(open('props.py').read().split('# ---- tuzaklar ----')[0]);P.clear()
R='#e8413c';Y='#ffc22e';B='#3f7fe8';G='#35b255';V='#8b52d6';W='#fff6e2';K='#ff8fb8';T='#14b9b0';O='#ff8a2a';D='#a9683a'
def leaf(x,z,a,l=.5,w=.16,c=G,y=0):ball((x+l*.5*sin(a),y,z+l*.5*cos(a)),1,M(c),scale=(w,w*.6,l*.55),rot=(0,a,0),seg=20)
def bloom(x,z,c,r=.2,y=-.1,n=5):
    for k in range(n):
        a=tau*k/n+.3;ball((x+r*cos(a),y,z+r*sin(a)),r*.62,M(c),scale=(1,.5,1),seg=18)
    ball((x,y-.09,z),r*.55,M(Y),seg=18)
@model(300,300)
def deco_cloud_0():
    for x,z,r in ((-.45,-.42,.5),(.05,.5,.44),(.66,-.1,.34)):star2(r,r*.5,.24,M(Y,rough=.4,coat=.3),(x,0,z),rot=x*.3)
@model(300,300)
def deco_cloud_1():
    n=17
    for k in range(n):
        a=pi*.32+pi*1.36*k/(n-1);q=abs(k-(n-1)/2)/((n-1)/2);ball((.18+.62*cos(a),0,.62*sin(a)),.3*(1-q*.72)+.02,M('#ffd970'),scale=(1,.7,1),seg=24)
    torus((-.1,0,.92),.12,.05,M(O),rot=(pi/2,0,0))
@model(330,300)
def deco_cloud_2():
    for x,z,r in ((-.62,-.2,.4),(-.15,.12,.52),(.42,.0,.44),(.8,-.24,.3),(.1,-.3,.45)):ball((x,0,z),r,M('#fff4ea',color2='#e9d5f7'),scale=(1,.8,.92))
@model(300,300)
def deco_cloud_3():
    ball((0,0,0),.78,M('#8a5be8',rough=.2,coat=1,color2='#5b8cf0'),disp=.02);torus((0,0,0),.98,.07,M(Y),rot=(1.3,.3,0));ball((-.28,-.66,.32),.13,M('#ffffff',bump=0),scale=(1,.4,1))
@model(300,300)
def deco_cloud_4():star2(1.0,.34,.3,M('#e7c8ff',rough=.4,coat=.4),n=4);star2(.46,.18,.2,M('#ffffff'),(0,-.28,0),n=4)
@model(330,300)
def deco_cloud_5():
    ball((0,0,-.1),.7,M('#ff8f9e'),scale=(1.05,.85,.95));ball((.12,-.35,-.28),.46,M(W),scale=(1,.7,.9));ball((-.3,-.5,-.08),.32,M(V),scale=(1.1,.5,.75),rot=(0,.3,0));eye(.3,.14,.13,-.6);cone((.74,-.2,.08),.12,.02,.26,M(Y),rot=(0,pi/2,0))
    for k in range(3):ball((-.78,.1,-.2+.17*k),.17,M('#e8566c'),scale=(1.5,.6,.6),rot=(0,.4-.35*k,0))
    for x in (.0,.3):ball((x,-.2,-.78),.1,M(Y),scale=(1.4,1,.6))
@model(400,260,3.2)
def deco_stone_0():
    for x,z,r,c in ((-.9,-.3,.38,G),(-.4,-.02,.5,'#4cc664'),(.22,.12,.56,G),(.8,-.12,.45,'#4cc664'),(0,-.4,.45,'#2b9a47')):ball((x,-.1*(z<-.2),z),r,M(c),scale=(1,.8,.9),disp=.12)
    for x,z in ((-.55,.12),(.3,.34),(.85,-.05)):ball((x,-.48,z),.1,M(R))
@model(360,280,2.7)
def deco_stone_1():
    ball((0,.2,.12),.68,M('#a7b0bd'),scale=(1,.8,.95),disp=.12);ball((-.62,-.2,-.32),.42,M('#8e98a8'),scale=(1.15,.8,.8),disp=.1);ball((.6,-.25,-.34),.44,M('#bcc4ce'),scale=(1.15,.8,.78),disp=.1);ball((-.1,-.3,.62),.3,M('#6fbf4c'),scale=(1.5,.8,.4))
@model(300,300)
def deco_stone_2():
    for x,z in ((-.5,-.2),(.02,.5),(.55,-.1)):tube([(x*.3,0,-.95),(x*.8,0,z-.4),(x,0,z)],.055,M(G));bloom(x,z,B,.21)
    leaf(-.1,-.9,-1.0,.6);leaf(.1,-.9,1.0,.6)
@model(260,300)
def deco_stone_3():
    g=M('#b4bcc8');g2=M('#97a1b0');rbox((0,0,-.86),(.9,.7,.22),g2,bev=.08);rbox((0,0,-.52),(.36,.4,.5),g,bev=.08);rbox((0,0,-.2),(.8,.7,.16),g2,bev=.06);rbox((0,0,.12),(.62,.56,.5),g,bev=.07);rbox((0,-.24,.12),(.36,.2,.32),M(Y),bev=.05);cone((0,0,.56),.68,.12,.36,g2,bev=.05);ball((0,0,.82),.13,g)
@model(240,300)
def deco_stone_4():
    tube([(0,0,-1),(.05,0,0),(0,0,.9)],.05,M(G));ball((.02,0,.42),.17,M('#a8623a'),scale=(1,1,2.1))
    leaf(-.05,-.95,-.5,1.15,.12);leaf(.05,-.95,.55,1.3,.12);leaf(0,-.95,.15,.9,.11,'#4cc664',-.15)
@model(330,300)
def deco_stone_5():
    ball((0,.05,-.22),.74,M(G),scale=(1.05,.85,.82));ball((0,-.35,-.36),.52,M('#d9f0a8'),scale=(1,.6,.8))
    for s in (-1,1):ball((s*.36,-.05,.42),.28,M(G));eye(s*.36,.45,.2,-.24,look=.02);ball((s*.62,-.3,-.74),.24,M('#4cc664'),scale=(1.3,1,.5))
    tube([(-.32,-.76,-.02),(0,-.84,-.12),(.32,-.76,-.02)],.04,M('#1f6b3a'))
@model(380,280,2.8)
def deco_wood_0():
    for k in range(9):
        a=-.95+1.9*k/8;leaf(a*.45,-.75,a,1.35-.5*abs(a),.16,(G,'#4cc664','#2b9a47')[k%3],-.12*(k%3))
@model(300,300)
def deco_wood_1():
    lathe([(0,-.62),(.36,-.62),(.28,-.1),(.3,.1),(0,.1)],M(W),loc=(0,0,-.2));ball((0,0,.12),.84,M(R,rough=.42,coat=.3),scale=(1.05,.9,.74));
    for x,z,r in ((-.4,.3,.17),(.18,.5,.15),(.5,.1,.16),(-.02,.06,.13),(-.66,-.04,.1)):ball((x,-.68+abs(x)*.25+z*.3,z+.02),r,M(W),scale=(1,.5,1))
@model(270,300)
def deco_wood_2():
    def crate(x,z,s,c):
        rbox((x,0,z),(s,s*.8,s),M(c),bev=.07)
        for k in (-1,1):rbox((x,-s*.42,z+k*s*.4),(s*1.02,.1,s*.2),M(D),bev=.04);rbox((x+k*s*.4,-s*.42,z),(s*.2,.1,s*1.02),M(D),bev=.04)
        rbox((x,-s*.41,z),(s*.95,.07,s*.16),M(D),bev=.03,rot=(0,.75,0))
    crate(0,-.44,1.06,'#dc9c58');crate(.04,.46,.74,'#e8b070')
@model(240,300)
def deco_wood_3():
    tube([(-.32,0,-1),(-.32,0,.9)],.1,M(D));tube([(-.42,0,.78),(.42,0,.78)],.085,M(D));tube([(-.32,0,.38),(.02,0,.76)],.06,M(D));tube([(.3,0,.75),(.3,0,.5)],.03,M('#5b4a55'))
    rbox((.3,0,.14),(.42,.42,.5),M('#ffd86b',rough=.3,coat=.4),bev=.1);rbox((.3,0,.42),(.5,.5,.12),M('#5b4a55'),bev=.05);rbox((.3,0,-.13),(.48,.48,.1),M('#5b4a55'),bev=.04);ball((-.32,0,-.95),.2,M('#5b4a55'),scale=(1.2,1,.5))
@model(270,300)
def deco_wood_4():
    tube([(-.5,0,-1),(-.5,0,.9)],.085,M(D));ball((-.5,0,.95),.14,M(Y));o=star2(1,.0,.2,M(R),n=3) if 0 else None
    bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.62,radius2=.62,depth=.14,location=(-.08,0,.44),rotation=(pi/2,0,0));o=bpy.context.object;o.rotation_euler=(pi/2,pi/2,0);md=o.modifiers.new('b','BEVEL');md.width=.05;md.segments=4;finish(o,M(R));ball((-.5,0,-.95),.2,M('#9aa3b2'),scale=(1.3,1,.5));star2(.17,.08,.08,M(W),(-.18,-.12,.44))
@model(270,300)
def deco_wood_5():
    tube([(0,0,-1),(.03,0,-.4),(0,0,.3)],.075,M(G));leaf(0,-.8,-1.05,.7,.17);leaf(0,-.7,1.05,.7,.17,'#4cc664')
    for k in range(12):
        a=tau*k/12;ball((.5*cos(a),0,.38+.5*sin(a)),.17,M((Y,'#ffab2e')[k%2]),scale=(1.35,.5,.8),rot=(0,-a,0),seg=18)
    ball((0,-.12,.38),.36,M('#7a4426',print_=.5),scale=(1,.5,1))
if __name__=='__main__':
    for n in ARG or list(P):
        f,w,h,o,k=P[n];random.seed(n);stage(w,h,o,**k);f();render(os.path.join(OUT,n+'.png'));print('ok',n,flush=True)
