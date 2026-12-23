"""Atölye tezgâh arka planları. python tezgah.py karakter|silah [örnek]"""
import sys;ARG=sys.argv[1:];sys.argv=sys.argv[:1]+['-']
exec(open('props.py').read().split('# ---- tuzaklar ----')[0])
W_='#fff1d6'
pit=math.radians(16);S,C=sin(pit),cos(pit)
def z_at(sy,y):return (sy-y*S)/C   # ekrandaki yükseklikten dünya z'si
def setup(samples):
    s=reset(w=1200,h=800,samples=samples,transparent=False);world('#ffe9cf',.55);import clay3d;clay3d._m.clear()
    look=(0,0,3/C);camera((0,-40*C,3/C+40*S),look,ortho=15)
    light('AREA',(-7,-9,13),(0,2,1),1500,'#fff0d6',6);light('AREA',(9,-8,8),(0,2,2),520,'#dce8ff',7);light('AREA',(0,2,12),(0,3,0),420,'#ffe3b8',5);return s
def plane(c,size,loc,rot,bump,scale,c2=None,seg=150,disp=.12):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=seg,y_subdivisions=seg//2,size=1,location=loc,rotation=rot);o=bpy.context.object;o.scale=(size[0],size[1],1);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,M(c,bump=bump,scale=scale,color2=c2,mixscale=.5),disp=disp,seed=3,freq=.55)
def pot(x,y,r,c,top,h=1.0,z=0,band=W_):
    lathe([(0,0),(r*.86,0),(r,h*r*1.1),(r*.86,h*r*1.1),(r*.8,h*r*.8)],M(c),loc=(x,y,z));torus((x,y,z+h*r*1.08),r*.95,r*.12,M(c));torus((x,y,z+h*r*.5),r*.95,r*.09,M(band))
    ball((x,y,z+h*r*1.02),r*.84,M(top,rough=.45),scale=(1,1,.8))
def disc(top,rim,stud):
    lathe([(0,-.5),(2.9,-.5),(3.0,-.36),(2.94,-.16),(2.6,-.1),(0,-.1)],M(rim),disp=.05,seg=80);lathe([(0,-.06),(2.62,-.06),(2.74,.02),(2.7,.1),(2.52,.12),(0,.1)],M(top,scale=3),disp=.04,seg=80);torus((0,0,.12),2.1,.045,M(stud))
def shelf(x,sy,w,c='#b0693a'):
    y=6.9;z=z_at(sy,y);rbox((x,y,z),(w,1.5,.3),M(c,bump=.6,scale=2.5),bev=.1)
    for s in (-1,1):rbox((x+s*w*.32,y+.4,z-.32),(.22,.8,.5),M(c,bump=.6),bev=.08)
    return z+.15,y
def bunting(sy,cols,n=11):
    y=7.0;pts=[];
    for i in range(n+1):
        u=i/n;x=-7.6+15.2*u;pts.append((x,y,z_at(sy-1.0*sin(pi*u),y)))
    tube(pts,.07,M('#8a5a34'))
    for i in range(n):
        a,b=pts[i],pts[i+1];cx=(a[0]+b[0])/2;cz=(a[2]+b[2])/2
        bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.62,radius2=.56,depth=.16,location=(cx,y-.05,cz-.42),rotation=(pi/2,0,0));o=bpy.context.object;o.rotation_euler=(-pi/2,0,0);o.scale=(1,1.12,1);md=o.modifiers.new('b','BEVEL');md.width=.07;md.segments=4;finish(o,M(cols[i%len(cols)]),smooth=False)

def floor(c,c2):
    plane(c,(18,14),(0,1.2,-.5),(0,0,0),.5,1.2,c2,disp=.1)
    for y in (-2.9,.4,3.9,6.6):tube([(-9,y,-.43),(-3,y+.05,-.43),(3,y-.06,-.43),(9,y,-.43)],.045,M('#6b3a20'))
def karakter():
    floor('#b8713f','#a8622f');plane('#8ed3cd',(18,12),(0,8,5),(pi/2,0,0),.45,1.0,'#7fc8c4')
    for i in range(7):
        for j in range(3):
            x=-6.9+i*2.3+(1.15 if j%2 else 0);sy=3.1+j*1.55
            if abs(x)<8:star2(.2,.1,.08,M('#c9efe6'),(x,7.8,z_at(sy,7.8)),bev=.05)
    rbox((0,7.6,.05),(18,.5,.8),M('#fff1d6'),bev=.16)
    bunting(7.75,['#ffc22e','#2fae66','#2f6fe0','#7b3fc9','#ff7fae','#e8413c'])
    z,y=shelf(-4.75,4.35,3.0);pot(-5.6,y,.42,'#e8413c','#ffc22e',z=z)
    lathe([(0,0),(.36,0),(.42,.8),(.36,.8),(.34,.1)],M('#2f6fe0'),loc=(-4.6,y,z))
    for dx,rz,c in ((-.14,.1,'#ffc22e'),(.02,-.05,'#2fae66'),(.16,-.2,'#ff7fae')):tube([(-4.6+dx,y,z+.3),(-4.6+dx+rz*-3,y,z+1.35)],.055,M('#c98a4b'));ball((-4.6+dx-rz*3,y,z+1.42),.13,M(c),scale=(.8,.8,1.5))
    ball((-3.75,y,z+.33),.34,M('#ff7fae'))
    z,y=shelf(4.75,4.35,3.0);ball((3.9,y,z+.4),.4,M('#2fae66'));eye(3.8,z+.48,.13,y-.38,look=.02);eye(4.06,z+.48,.13,y-.38,look=.02);cone((3.9,y,z+.86),.12,.01,.3,M('#ffc22e'));pot(4.95,y,.42,'#7b3fc9','#28c6e0',z=z);star2(.42,.2,.18,M('#ffc22e'),(5.85,y,z+.42))
    pot(-5.15,3.3,.95,'#ffc22e','#2f6fe0',z=-.45);pot(-4.2,.7,1.0,'#e8413c','#ffc22e',z=-.45);pot(5.0,2.2,1.05,'#2fae66','#ff7fae',z=-.45)
    tube([(3.7,-1.6,-.18),(5.6,-.9,-.18)],.26,M('#e9b77a'));tube([(3.35,-1.73,-.18),(3.75,-1.58,-.18)],.13,M('#e8413c'));tube([(5.55,-.92,-.18),(5.95,-.77,-.18)],.13,M('#e8413c'))
    ball((3.6,.6,-.24),.24,M('#7b3fc9'));ball((-3.3,-1.7,-.27),.22,M('#28c6e0'));ball((-3.85,-1.45,-.3),.18,M('#ff8a2a'));disc('#ffe6bb','#e8674a','#ffc98a')
def hook(x,sy):
    y=7.6;z=z_at(sy,y);tube([(x,y+.3,z),(x,y-.35,z),(x,y-.4,z+.16)],.08,M('#7a4a2a'));return x,y-.3,z
def silah():
    floor('#a9683a','#98582c');plane('#f7c983',(18,12),(0,8,5),(pi/2,0,0),.4,1.0,'#f3bd70')
    for i in range(16):
        for j in range(6):ball((-7.5+i,7.86,z_at(2.9+j,7.86)),.1,M('#c98a45',bump=0),scale=(1,.35,1),disp=0,seg=16)
    rbox((0,7.6,.05),(18,.5,.8),M('#2f7fc9'),bev=.16)
    rbox((0,7.7,z_at(7.35,7.7)),(18,.3,.42),M('#b0693a',bump=.6),bev=.1)
    x,y,z=hook(-5.2,7.3);tube([(x,y,z),(x,y,z-2.1)],.15,M('#ffc22e'));rbox((x,y,z-.28),(1.3,.55,.6),M('#e8413c'),bev=.16);ball((x,y,z-2.1),.2,M('#ffc22e'))
    x,y,z=hook(-3.75,7.3);tube([(x,y,z-.7),(x,y,z-2.0)],.17,M('#2f6fe0'));torus((x,y,z-.36),.32,.13,M('#2f6fe0'),rot=(pi/2,0,0));torus((x,y,z-2.2),.22,.11,M('#2f6fe0'),rot=(pi/2,0,0))
    x,y,z=hook(3.75,7.3);tube([(x,y,z),(x,y,z-1.0)],.24,M('#2fae66'));tube([(x,y,z-.95),(x,y,z-2.1)],.09,M('#cfd6e2',rough=.35));rbox((x,y,z-2.1),(.26,.1,.22),M('#cfd6e2'),bev=.03)
    x,y,z=hook(5.2,7.3);rbox((x,y,z-1.3),(1.0,.12,1.5),M('#dfe4ec',rough=.4),bev=.05)
    for k in range(6):cone((x-.52,y,z-.75-.22*k),.1,.01,.16,M('#dfe4ec'),rot=(0,-pi/2,0),seg=8)
    rbox((x,y,z-.3),(1.05,.34,.55),M('#ff8a2a'),bev=.16)
    rbox((-5.0,2.8,.32),(1.7,1.7,1.5),M('#2f6fe0'),bev=.14);rbox((-5.0,2.8,1.12),(1.86,1.86,.3),M('#4a8cf0'),bev=.1);rbox((-5.0,1.88,.4),(.36,.12,1.5),M('#ffc22e'),bev=.05);rbox((-5.0,2.8,1.3),(.4,1.9,.1),M('#ffc22e'),bev=.04)
    for s in (-1,1):ball((-5.0+s*.34,2.4,1.52),.3,M('#ffc22e'),scale=(1.2,.7,.7),rot=(0,s*-.4,0))
    def gear(x,y,r,c,z=-.36):
        lathe([(0,0),(r*.8,0),(r*.8,.24),(0,.24)],M(c),loc=(x,y,z))
        for k in range(8):a=tau*k/8;rbox((x+r*.88*cos(a),y+r*.88*sin(a),z+.12),(r*.32,r*.32,.24),M(c),bev=.06,rot=(0,0,a))
        lathe([(0,0),(r*.28,0),(r*.28,.05),(0,.05)],M('#5b2333'),loc=(x,y,z+.22))
    gear(4.7,2.9,.95,'#ffc22e');gear(5.6,.9,.62,'#e8674a');gear(-4.3,-.6,.6,'#28c6e0')
    pts=[(3.7+.16*cos(k*1.3)+.055*k,-1.2+.03*k,-.22+.2*sin(k*1.3)) for k in range(26)];tube(pts,.06,M('#7b3fc9'))
    ball((-3.4,-1.7,-.28),.2,M('#e8413c'));ball((-3.8,-1.45,-.3),.16,M('#2fae66'));disc('#ffe2a8','#2f7fc9','#f3b45c')
random.seed(4);setup(int(ARG[1]) if len(ARG)>1 else 24);globals()[ARG[0]]();render(os.path.join(OUT,'t_'+ARG[0]+'.png'));print('ok')
