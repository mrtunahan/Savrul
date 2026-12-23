"""Savrul harita tuzakları ve özel sandık simgeleri. Kullanım: python props.py ad1 ad2 …  (boşsa hepsi)"""
import sys,os,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from clay3d import *
from math import sin,cos,pi,tau
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'png');os.makedirs(OUT,exist_ok=True)
def M(c,**k):
    k.setdefault('rough',.62);k.setdefault('bump',.3);k.setdefault('scale',4);k.setdefault('print_',.3);return clay(c,**k)
def stage(w,h,ortho,eye=(0,-14,3.2),look=(0,0,0)):
    s=reset(w=w,h=h,samples=40,transparent=True);world('#a9b8d8',.62);import clay3d;clay3d._m.clear()
    camera(eye,look,ortho=ortho)
    light('AREA',(-4,-6,7),(0,0,0),620,'#fff0d2',4);light('AREA',(5,-5,2),(0,0,0),170,'#cfe0ff',4);light('AREA',(2,5,6),(0,0,0),520,'#ffe0a8',4);light('AREA',(0,-6,-4),(0,0,0),60,'#ffc9a0',4);return s
def rbox(loc,size,mat,bev=.12,rot=(0,0,0),disp=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    md=o.modifiers.new('b','BEVEL');md.width=bev;md.segments=6;bpy.ops.object.modifier_apply(modifier='b')
    md=o.modifiers.new('s','SUBSURF');md.levels=md.render_levels=2;md.subdivision_type='SIMPLE';bpy.ops.object.modifier_apply(modifier='s');return finish(o,mat,disp=disp,seed=random.random()*50,freq=2)
def lathe(prof,mat,loc=(0,0,0),rot=(0,0,0),seg=56,disp=.02):
    vs=[];fs=[];n=len(prof)
    for i in range(seg):
        a=tau*i/seg
        for r,z in prof:vs.append((r*cos(a),r*sin(a),z))
    for i in range(seg):
        for j in range(n-1):
            a=i*n+j;b=((i+1)%seg)*n+j;fs.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new('l');me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new('l',me);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot
    md=o.modifiers.new('s','SUBSURF');md.levels=md.render_levels=1
    return finish(o,mat,disp=disp,seed=random.random()*50,freq=2.2)
def eye(x,z,r=.2,y=-.8,look=.06,brow=None):
    ball((x,y,z),r,M('#fffaf0',bump=.05),disp=0);ball((x+look,y-r*.72,z-.01),r*.52,M('#241820',bump=0,rough=.25),disp=0);ball((x+look+r*.17,y-r*1.16,z+r*.2),r*.16,M('#ffffff',bump=0),disp=0)
def star2(r1,r2,depth,mat,loc=(0,0,0),n=5,rot=0,bev=.16):
    vs=[];
    for k in range(2*n):
        a=pi/2+rot+k*pi/n;r=r1 if k%2==0 else r2;vs.append((r*cos(a),0,r*sin(a)))
    me=bpy.data.meshes.new('s');m2=len(vs);v=[(x,-depth/2,z) for x,_,z in vs]+[(x,depth/2,z) for x,_,z in vs]+[(0,-depth*.95,0),(0,depth*.95,0)];f=[]
    for k in range(m2):
        j=(k+1)%m2;f+=[(k,j,2*m2),(m2+j,m2+k,2*m2+1),(j,k,m2+k,m2+j)]
    me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new('s',me);bpy.context.collection.objects.link(o);o.location=loc
    bpy.context.view_layer.objects.active=o
    md=o.modifiers.new('b','BEVEL');md.width=bev;md.segments=5;md.limit_method='ANGLE';md.angle_limit=.4
    md=o.modifiers.new('s','SUBSURF');md.levels=md.render_levels=2
    return finish(o,mat)
P={}
def model(w=320,h=320,o=2.3,**k):
    def d(f):P[f.__name__]=(f,w,h,o,k);return f
    return d
# ---- tuzaklar ----
@model(480,240,3.6)
def kutuk():
    w=M('#a9683a',scale=2.4,bump=.55,color2='#8a4f28');bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.56,depth=2.9,rotation=(0,pi/2,0));o=bpy.context.object;md=o.modifiers.new('b','BEVEL');md.width=.12;md.segments=5
    bpy.ops.object.modifier_apply(modifier='b');finish(o,w,disp=.05,seed=3)
    for sx in (-1,1):
        cone((sx*1.46,0,0),.47,.47,.07,M('#f0c98c'),rot=(0,pi/2,0));torus((sx*1.5,0,0),.27,.035,M('#c58a4c'),rot=(0,pi/2,0));ball((sx*1.5,0,0),.09,M('#c58a4c'))
        torus((sx*.92,0,0),.6,.11,M('#e8413c'),rot=(0,pi/2,0));torus((sx*.92,0,.72),.13,.055,M('#ffc22e'),rot=(pi/2,0,0))
    star2(.36,.17,.14,M('#ffc22e'),(0,-.62,0))
    for x in (-.55,.55):ball((x,-.52,.13),.075,M('#6e3b1c'));
@model(320,352,2.5)
def can():
    g=M('#f0b02c',rough=.42,bump=.35,coat=.3);lathe([(0,.86),(.3,.84),(.46,.7),(.53,.4),(.57,0),(.68,-.42),(.88,-.72),(.9,-.8),(.78,-.8),(.6,-.5),(0,-.45)],g)
    torus((0,0,-.74),.86,.1,M('#c97a1c'));torus((0,0,.12),.57,.06,M('#c97a1c'));torus((0,0,.6),.49,.045,M('#c97a1c'));ball((0,-.05,-.92),.2,M('#7a4a2a'));torus((0,0,.98),.16,.07,M('#e8413c'),rot=(pi/2,0,0))
    for k in range(5):
        a=k*tau/5+pi/2;ball((.17*cos(a),-.62,-.16+.17*sin(a)),.12,M('#ff8fb4'),scale=(1,.45,1))
    ball((0,-.7,-.16),.08,M('#fff1c8'))
@model(384,288,3.0)
def balik():
    b=M('#ff8a2b',color2='#ffab3f',mixscale=2);ball((0,0,0),.72,b,scale=(1.28,.72,.94));ball((-.02,-.08,-.2),.62,M('#ffe3ae'),scale=(1.12,.75,.72))
    f=M('#ff5b3a')
    ball((-1.12,0,.3),.36,f,scale=(1.05,.4,.55),rot=(0,.7,0));ball((-1.12,0,-.26),.34,f,scale=(1.05,.4,.55),rot=(0,-.7,0));ball((.02,.04,.72),.36,f,scale=(1.15,.35,.6),rot=(0,-.25,0));ball((.05,-.6,-.2),.26,f,scale=(1.2,.35,.65),rot=(0,.5,0))
    for x in (-.45,-.08):tube([(x,-.5,.5),(x-.12,-.58,.1),(x,-.5,-.32)],.05,M('#ffffff'))
    eye(.5,.2,.2,y=-.45);ball((.93,-.05,-.12),.12,M('#ff7f7a'),scale=(.7,1,.6));
@model(448,320,3.6)
def yunus():
    b=M('#3f8fe0',color2='#56a5ee',mixscale=1.2);ball((0,0,0),.72,b,scale=(1.65,.78,.86));ball((.12,-.12,-.22),.6,M('#eaf6ff'),scale=(1.6,.75,.62));ball((1.06,0,-.02),.42,b,scale=(1.1,.9,.9));ball((1.5,-.02,-.12),.17,b,scale=(1.5,.95,.72))
    ball((-1.2,0,.06),.34,b,scale=(1.4,.8,.7),rot=(0,.2,0));ball((-1.55,-.12,.24),.3,b,scale=(.8,1.2,.34),rot=(0,.6,0));ball((-1.6,.1,-.02),.28,b,scale=(.9,1.1,.34),rot=(0,-.5,0))
    tube([(.2,0,.5),(-.02,0,.78),(-.32,0,1.0)],.24,b,taper=lambda t:1.15-t*.95);ball((.3,-.62,-.32),.28,b,scale=(.62,.35,1.15),rot=(0,.5,0));eye(.86,.14,.15,y=-.42);tube([(1.08,-.4,-.2),(1.3,-.3,-.16),(1.52,-.16,-.2)],.028,M('#25466e'));ball((.62,-.55,-.03),.09,M('#ff9fb4'),scale=(1,.4,.7))
@model(320,320,2.4)
def yildiz():
    star2(1.05,.52,.42,M('#ffcf2e',rough=.5));eye(-.2,.05,.15,y=-.42,look=.03);eye(.2,.05,.15,y=-.42,look=.03);tube([(-.12,-.47,-.2),(0,-.49,-.27),(.12,-.47,-.2)],.035,M('#8a3f1a'))
    for x in (-.37,.37):ball((x,-.36,-.14),.075,M('#ff8f5a'),scale=(1,.5,.7))
@model(320,320,2.4)
def mango():
    ball((0,0,-.05),.86,M('#ffb11f',color2='#ff6a3c',mixscale=.75),scale=(.94,.9,1.04),rot=(0,.35,0));tube([(.22,0,.74),(.27,0,.95),(.2,0,1.05)],.06,M('#6e4a20'));ball((.52,-.05,.93),.33,M('#4bb53c'),scale=(1.15,.35,.5),rot=(0,.35,0));eye(-.24,.05,.17,y=-.72);eye(.2,.05,.17,y=-.72);tube([(-.1,-.86,-.25),(0,-.88,-.31),(.1,-.86,-.25)],.035,M('#8a2f1a'))
@model(224,384,2.9)
def sarkit():
    i=M('#a9e4fb',rough=.24,bump=.35,color2='#e4f8ff',mixscale=1.4,coat=.7);lathe([(0,.95),(.42,.93),(.6,.78),(.55,.5),(.42,.1),(.3,-.35),(.15,-.8),(.05,-1.15),(0,-1.22)],i,disp=.12);ball((-.38,-.1,.62),.32,i,scale=(.8,.8,1.2));ball((.4,-.05,.58),.3,i,scale=(.8,.8,1.35))
    for x,z,r in ((-.34,.98,.3),(.05,1.04,.34),(.42,.96,.27)):ball((x,-.05,z),r,M('#ffffff'),scale=(1,.9,.6))
@model(320,320,2.35)
def comlek():
    c=M('#c9683a',color2='#b4552c');lathe([(0,-.92),(.42,-.92),(.7,-.7),(.9,-.25),(.92,.05),(.74,.42),(.44,.62),(.42,.74),(.56,.86),(.5,.92),(.34,.84),(.3,.5),(0,.3)],c)
    torus((0,0,-.12),.93,.075,M('#ffd9a0'));torus((0,0,.28),.84,.05,M('#2a9d8f'));torus((0,0,-.48),.83,.05,M('#2a9d8f'))
    for k in range(9):
        a=-pi/2+(k-4)*.34;ball((.93*cos(a),.93*sin(a),.09),.07,M('#ffffff'))
    for sx in (-1,1):tube([(sx*.42,0,.74),(sx*.82,0,.72),(sx*.96,0,.42),(sx*.8,0,.24)],.085,c)
@model(320,320,2.35)
def kum_topu():
    ball((0,0,0),.98,M('#c58f4e',color2='#a9743a',mixscale=2.4,bump=.6),disp=.13,seed=4)
    for k in range(16):
        a=random.random()*tau;r=random.random()**.5*.85;ball((r*cos(a),-math.sqrt(max(0,.96-r*r)),r*sin(a)),.06+random.random()*.05,M(random.choice(['#8a5a2a','#e3b878','#7a4a22'])))
@model(320,256,2.5)
def bocek():
    b=M('#2b7f8f',rough=.4,coat=.4);ball((0,0,0),.72,b,scale=(1.15,.85,.8));tube([(0,-.55,.4),(-.02,-.66,0),(0,-.5,-.35)],.03,M('#123f4a'));ball((.78,0,.02),.36,M('#184f5e',rough=.4));eye(.92,.16,.15,y=-.24)
    for x in (-.5,0,.45):tube([(x,-.42,-.4),(x-.08,-.6,-.66),(x+.05,-.62,-.82)],.075,M('#173b44'))
    tube([(.98,-.1,.3),(1.12,-.1,.48),(1.2,-.1,.5)],.04,M('#173b44'))
@model(384,320,2.7)
def kruvasan():
    c=M('#e59a3a',color2='#c97421',mixscale=1.1,rough=.42,bump=.4,coat=.35);n=13
    for k in range(n):
        u=(k-(n-1)/2)/((n-1)/2);a=pi/2+u*1.9;R=.66;r=.47*(1-.6*abs(u)**1.7);ball((R*cos(a)*1.15,(k%2)*.02,R*sin(a)-.22),r,c,scale=(.62,.95,1.02),rot=(0,-(a-pi/2),0),disp=.03)
    eye(-.2,.42,.14,y=-.42);eye(.2,.42,.14,y=-.42);tube([(-.09,-.44,.2),(0,-.47,.15),(.09,-.44,.2)],.03,M('#6d2c12'))
@model(384,320,2.6)
def mantar():
    ball((0,0,-.55),.42,M('#fff0d4'),scale=(.95,.9,1.05));lathe([(0,.82),(.4,.76),(.8,.5),(1.05,.1),(1.1,-.12),(.98,-.22),(.5,-.2),(0,-.16)],M('#ef3b46',color2='#d92b40'))
    for x,z,r in ((-.45,.32,.19),(.12,.55,.22),(.62,.16,.17),(-.02,.02,.13),(-.82,-.02,.12)):ball((x,-math.sqrt(max(0,1.12-x*x*1.02-(z+.1)**2*1.1))*.93,z),r,M('#fff6e2'),scale=(1,.4,1))
    eye(-.15,-.52,.11,y=-.34);eye(.15,-.52,.11,y=-.34);tube([(-.06,-.42,-.72),(0,-.44,-.76),(.06,-.42,-.72)],.025,M('#8a3f1a'))
@model(384,320,2.6)
def davul():
    bpy.ops.mesh.primitive_cylinder_add(vertices=56,radius=.98,depth=.95,location=(0,0,-.2));o=bpy.context.object;md=o.modifiers.new('b','BEVEL');md.width=.08;md.segments=4;finish(o,M('#7b3fc9'))
    torus((0,0,.28),.98,.12,M('#ffc22e'));torus((0,0,-.68),.98,.12,M('#ffc22e'));cone((0,0,.32),.92,.92,.1,M('#fff3da'))
    n=12
    for k in range(n):
        a=tau*k/n;b=a+tau/n/2;tube([(1.02*cos(a),1.02*sin(a),.25),(1.03*cos(b),1.03*sin(b),-.62)],.045,M('#fff3da'));tube([(1.03*cos(b),1.03*sin(b),-.62),(1.02*cos(a+tau/n),1.02*sin(a+tau/n),.25)],.045,M('#fff3da'))
@model(320,320,2.5)
def neon():
    rbox((0,0,0),(1.5,.7,1.5),M('#2b2f5c'),bev=.28);torus((0,-.38,0),.56,.08,M('#ff4fa3',rough=.3),rot=(pi/2,0,0));star2(.42,.2,.16,M('#35e5ff',rough=.3),(0,-.46,0))
    for x in (-.55,.55):
        for z in (-.55,.55):ball((x,-.36,z),.08,M('#ffc22e'))
@model(320,320,2.6,eye=(0,-14,-1.2))
def lamba():
    lathe([(0,.35),(.3,.33),(.55,.1),(.92,-.42),(.95,-.55),(.8,-.55),(0,-.3)],M('#3fae62'));ball((0,-.05,-.48),.5,M('#fff2a8',rough=.3),scale=(1.3,1.2,.62))
    for k in range(7):
        a=pi+k*pi/6;ball((.93*cos(a),.93*sin(a),-.5),.11,M('#ff7ab8' if k%2 else '#ffc22e'))
    torus((0,0,.45),.17,.07,M('#8a5a2a'),rot=(pi/2,0,0))
# ---- özel sandık içindekiler ----
@model()
def dev():
    ball((0,0,0),.95,M('#d99a4e',color2='#c98439',mixscale=2),scale=(1,.42,1),disp=.05)
    for x,z in ((-.42,.4),(.4,.42),(-.5,-.2),(.5,-.22),(-.16,-.68),(.22,-.66),(.02,.72)):ball((x,-.38,z),.13,M('#5b2f1a'),scale=(1,.6,1))
    for a in (0,pi/2,pi,3*pi/2):tube([(0,-.52,0)],.01,M('#ffffff')) if 0 else None
    cone((0,-.55,.22),.36,0.02,.44,M('#e8413c'));rbox((0,-.55,-.18),(.27,.18,.46),M('#e8413c'),bev=.06)
@model()
def su_balonu():
    ball((0,0,-.12),.84,M('#2fa8ee',color2='#63c7ff',rough=.25,coat=.8,bump=.1),scale=(1,.95,1.05));cone((0,0,.82),.2,.09,.22,M('#1b7fca'));torus((0,0,.76),.12,.05,M('#1b7fca'));ball((-.32,-.68,.2),.17,M('#eaf9ff',rough=.2,bump=0),scale=(.8,.4,1.1),rot=(0,-.5,0));ball((.05,-.78,.42),.07,M('#eaf9ff',bump=0),scale=(1,.4,1))
@model(o=2.75,look=(-.12,0,0))
def pabuc():
    r=M('#2f6fe0');ball((.22,0,-.42),.5,r,scale=(1.42,.8,.68));lathe([(0,.62),(.36,.62),(.42,.4),(.42,-.2),(.4,-.5),(0,-.55)],r,loc=(-.28,0,.12));torus((-.28,0,.68),.38,.12,M('#ffffff'));rbox((.18,0,-.78),(1.62,.86,.2),M('#ffc22e'),bev=.09)
    for k in range(3):ball((-.62-.2*k,-.36,.36-.2*k),.27-.05*k,M('#ffffff'),scale=(1.4,.35,.55),rot=(0,.55,0))
    star2(.22,.1,.1,M('#ffc22e'),(-.2,-.47,.18));star2
@model()
def lokum():
    rbox((-.28,.1,-.28),(1.05,1.0,1.0),M('#ff7fae',rough=.4),bev=.16,rot=(0,0,.35));rbox((.42,-.42,-.45),(.72,.72,.7),M('#8fd35c',rough=.4),bev=.12,rot=(0,0,-.3));rbox((.05,.02,.52),(.72,.72,.62),M('#ffc64a',rough=.4),bev=.12,rot=(0,0,.15))
    for k in range(34):
        q=k%3;cx,cy,cz,w=((-.28,-.46,-.28,.42),(.42,-.8,-.45,.28),(.05,-.36,.52,.28))[q];ball((cx+random.uniform(-w,w),cy,cz+random.uniform(-w,w)),.035,M('#ffffff',bump=0),disp=0)
@model()
def cep_balonu():
    n=8
    for k in range(n):
        a=tau*k/n;ball((.36*cos(a),.36*sin(a),.3),.52,M('#ff5a4d' if k%2 else '#fff1d6'),scale=(.62,.62,1.18),rot=(0,0,a))
    for sx in (-1,1):tube([(sx*.42,-.2,-.15),(sx*.3,-.2,-.6)],.03,M('#8a5a2a'))
    rbox((0,-.1,-.8),(.62,.5,.36),M('#c98a4b',bump=.6),bev=.1);torus((0,-.1,-.63),.32,.06,M('#e8b06a'))
@model()
def gong():
    for sx in (-1,1):tube([(sx*.98,0,-.95),(sx*.98,0,.9)],.11,M('#e8413c'))
    tube([(-1.08,0,.85),(1.08,0,.85)],.12,M('#e8413c'));ball((0,0,-.08),.74,M('#f0b02c',rough=.4,coat=.3),scale=(1,.2,1));torus((0,-.08,-.08),.68,.08,M('#c97a1c'),rot=(pi/2,0,0));ball((0,-.18,-.08),.22,M('#ffd56a',rough=.4),scale=(1,.6,1))
    for sx in (-.4,.4):tube([(sx,0,.8),(sx,0,.5)],.035,M('#fff1d6'))
@model()
def maske():
    w=M('#fff1da');o=ball((0,0,0),.9,w,scale=(1.12,.32,.82));
    for sx in (-1,1):
        ball((sx*.4,-.3,.06),.27,M('#2b1b3a',bump=0),scale=(1.15,.3,.72),rot=(0,sx*.25,0));torus((sx*.4,-.3,.06),.27,.05,M('#ffc22e'),rot=(pi/2,0,0),scale=(1.15,.72,1));ball((sx*.62,-.27,-.32),.13,M('#ff7fae'),scale=(1,.4,.8))
    for k,(a,c) in enumerate(((-.55,'#7b3fc9'),(-.2,'#e8413c'),(.2,'#2fa8a0'),(.55,'#7b3fc9'))):ball((sin(a)*.95,.05,.42+cos(a)*.45),.42,M(c),scale=(.34,.22,1),rot=(0,a,0))
    ball((0,-.36,.44),.13,M('#ffc22e'))
@model()
def samba():
    for sx,c,c2 in ((-1,'#ff5a4d','#ffc22e'),(1,'#22b07d','#ff7fae')):
        a=sx*.5;d=Vector((sin(a),0,cos(a)));b=Vector((sx*.06,-.1*sx,-.75));t=b+d*1.18;tube([tuple(b),tuple(b+d*.8)],.09,M('#f3d19a'));ball(tuple(t),.5,M(c),scale=(.88,.88,1.1),rot=(0,a,0));m=t;torus(tuple(m),.45,.07,M(c2),rot=(0,a,0))
        for k in range(3):ball(tuple(t+Vector((cos(a)*(k-1)*.24,-.42,-sin(a)*(k-1)*.24))+d*.24),.065,M('#fff6e2'))
@model()
def kum_saati():
    for z in (-.9,.9):rbox((0,0,z),(1.35,.9,.24),M('#a9562a'),bev=.1)
    lathe([(0,.8),(.5,.78),(.52,.5),(.3,.16),(.1,0),(.3,-.16),(.52,-.5),(.5,-.78),(0,-.8)],M('#d9f3fb',rough=.2,bump=.05,coat=.6));lathe([(0,-.78),(.53,-.77),(.545,-.55),(.3,-.36),(0,-.24)],M('#ffb52e'),loc=(0,-.05,0));lathe([(0,.42),(.46,.46),(.3,.2),(.12,.05),(0,.04)],M('#ffb52e'),loc=(0,-.06,0))
    for sx in (-1,1):tube([(sx*.58,-.15,-.8),(sx*.58,-.15,.8)],.07,M('#ffc22e'))
@model()
def simsek():
    pts=[(.28,1.02),(-.6,-.08),(-.08,-.08),(-.32,-1.02),(.62,.2),(.08,.2),(.52,1.02)];n=len(pts);d=.2
    me=bpy.data.meshes.new('b');me.from_pydata([(x,-d,z) for x,z in pts]+[(x,d,z) for x,z in pts],[],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[((k+1)%n,k,n+k,n+(k+1)%n) for k in range(n)]);me.update();o=bpy.data.objects.new('b',me);bpy.context.collection.objects.link(o)
    md=o.modifiers.new('b','BEVEL');md.width=.1;md.segments=5;finish(o,M('#35d8f5',rough=.35))
    o2=o.copy();o2.data=o.data.copy();bpy.context.collection.objects.link(o2);o2.scale=(1.18,.7,1.12);o2.location=(0,.16,0);o2.data.materials.clear();o2.data.materials.append(M('#ff4fa3'))
@model()
def kar_topu():
    ball((0,0,0),.88,M('#f4fbff',color2='#d5ecfa',mixscale=2,bump=.5),disp=.1,seed=8)
    for a in range(3):
        t=a*pi/3;tube([(cos(t)*.52,-.92,sin(t)*.52),(-cos(t)*.52,-.92,-sin(t)*.52)],.055,M('#5cc3ee'))
        for s in (-1,1):
            for q in (-.5,.5):tube([(cos(t)*.34*s,-.93,sin(t)*.34*s),(cos(t)*.34*s+cos(t+q)*.17*s,-.93,sin(t)*.34*s+sin(t+q)*.17*s)],.04,M('#5cc3ee'))
@model()
def ates_bocegi():
    ball((-.18,0,-.18),.6,M('#ffe95a',rough=.3),scale=(.95,.9,1.02));ball((.3,-.05,.42),.42,M('#6b3f8f'));ball((-.5,.1,.42),.38,M('#d9f6ff',rough=.25),scale=(1.3,.25,.62),rot=(0,.7,0));ball((-.12,.12,.72),.34,M('#d9f6ff',rough=.25),scale=(1.2,.25,.6),rot=(0,1.1,0));eye(.4,.5,.15,y=-.4);torus((-.02,0,.08),.5,.07,M('#6b3f8f'),rot=(0,.65,0))
    for sx in (.2,.5):tube([(sx,0,.78),(sx+.08,0,.98),(sx+.16,0,1.02)],.03,M('#4a2866'))
@model()
def sifa():
    lathe([(0,-.92),(.55,-.92),(.72,-.72),(.74,-.2),(.6,.12),(.28,.34),(.25,.62),(.34,.68),(.34,.76),(0,.76)],M('#4fd3dc',rough=.25,coat=.7,bump=.12));cone((0,0,.86),.24,.2,.24,M('#b9773a'));rbox((0,-.68,-.36),(.62,.14,.62),M('#fffaf0'),bev=.06);tube([(0,-.8,-.14),(0,-.8,-.56)],.075,M('#ff5a6e'));tube([(-.21,-.8,-.35),(.21,-.8,-.35)],.075,M('#ff5a6e'));torus((0,0,.4),.27,.05,M('#ffc22e'))
@model(352,320,2.75)
def ozel_sandik():
    b=M('#7b3fc9',bump=.35);rbox((0,0,-.35),(1.7,1.2,1.25),b,bev=.18);rbox((0,0,.42),(1.92,1.38,.42),M('#9a5be6'),bev=.16)
    rbox((-.62,-.02,-.35),(.26,1.26,1.27),M('#ffc22e'),bev=.07);rbox((.62,-.02,-.35),(.26,1.26,1.27),M('#ffc22e'),bev=.07);rbox((-.62,-.02,.42),(.28,1.43,.45),M('#ffd45e'),bev=.07);rbox((.62,-.02,.42),(.28,1.43,.45),M('#ffd45e'),bev=.07)
    ball((-.24,-.1,.82),.24,M('#ffc22e'),scale=(1.3,.6,.72),rot=(0,.4,0));ball((.24,-.1,.82),.24,M('#ffc22e'),scale=(1.3,.6,.72),rot=(0,-.4,0));ball((0,-.18,.78),.14,M('#ffa51f'))
    cone((0,-.63,-.36),.42,.42,.08,M('#fff3da'),rot=(pi/2,0,0));torus((0,-.66,-.36),.41,.06,M('#ffa51f'),rot=(pi/2,0,0))
if __name__=='__main__':
    import time
    names=sys.argv[1:] or list(P)
    for k in names:
        t=time.time();f,w,h,o,kw=P[k];random.seed(k);stage(w,h,o,**kw);f();render(os.path.join(OUT,k+'.png'));print('BITTI',k,round(time.time()-t,1),flush=True)
