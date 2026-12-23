"""Atölye kategori ve rehber simgeleri. python simge.py ad1 ad2 …"""
import sys;ARG=sys.argv[1:];sys.argv=sys.argv[:1]+['-']
exec(open('props.py').read().split('# ---- tuzaklar ----')[0]);P.clear()
R='#e8413c';Y='#ffc22e';B='#2f6fe0';G='#2fae66';V='#7b3fc9';W='#fff6e2';K='#ff7fae';T='#14b9b0';O='#ff8a2a'
def face(c,z=0,eyes=True,mouth=True):
    ball((0,0,z),.92,M(c),scale=(1,.8,.98))
    if eyes:eye(-.32,z+.18,.24,-.62);eye(.32,z+.18,.24,-.62)
    if mouth:tube([(-.26,-.8,z-.3),(0,-.86,z-.46),(.26,-.8,z-.3)],.05,M('#5b1420'))
def arrow(pts,c,r=.16):tube(pts,r,M(c))
@model()
def k_abilities():
    star2(.98,.46,.36,M(Y,rough=.45,coat=.3));star2(.42,.2,.2,M(V),(0,-.36,0))
@model()
def k_recipes():
    lathe([(0,-.62),(.62,-.62),(.86,.1),(.8,.12),(0,.0)],M(B),loc=(0,0,-.2));torus((0,0,-.08),.82,.1,M(Y));ball((-.24,-.1,.12),.4,M(K));ball((.3,.0,.1),.36,M(G));ball((.05,.2,.3),.34,M(Y));tube([(.1,-.2,.2),(.55,-.3,1.0)],.09,M('#a9683a'));ball((.6,-.3,1.02),.15,M('#a9683a'))
@model()
def k_designs():
    rbox((0,.1,0),(1.5,.24,1.7),M(W),bev=.12);rbox((-.62,0,0),(.26,.34,1.74),M(O),bev=.09);ball((.16,-.1,.12),.42,M(R),scale=(1,.55,1));eye(.04,.2,.12,-.32,look=.03);eye(.3,.2,.12,-.32,look=.03);rbox((.18,-.04,-.55),(.72,.12,.14),M('#c9a36a'),bev=.05)
@model()
def k_body():
    for x,z,c in ((-.42,-.32,R),(.42,-.32,B),(0,.4,Y)):ball((x,0,z),.52,M(c))
@model()
def k_orbit():
    ball((0,0,0),.52,M(V));torus((0,0,0),.92,.1,M(Y),rot=(1.2,.35,0));ball((-.8,-.42,.38),.2,M(T));ball((.86,-.1,-.18),.16,M(K))
@model()
def k_ears():
    face(O,-.25);
    for s in (-1,1):cone((s*.55,0,.72),.36,.03,.75,M(O),rot=(0,s*.35,0));cone((s*.55,-.18,.68),.2,.02,.48,M(K),rot=(0,s*.35,0))
@model()
def k_hair():
    face('#f2b46a',-.22)
    for k in range(7):
        a=pi*(.08+.84*k/6);ball((.72*cos(a),-.05,.1+.72*sin(a)),.34,M('#6b3b26'),rot=(0,a,0),scale=(1.1,1,.9))
    ball((0,-.3,.8),.34,M('#6b3b26'))
@model()
def k_eyes():
    for s in (-1,1):ball((s*.47,0,0),.5,M('#fffaf0',bump=.05),scale=(.94,.6,1.12));ball((s*.47+.1,-.3,-.04),.27,M('#241820',bump=0,rough=.2),scale=(1,.5,1.1));ball((s*.47+.2,-.44,.12),.09,M('#ffffff',bump=0))
@model()
def k_mouth():
    ball((0,.05,0),.86,M('#8e1624'),scale=(1.08,.4,.78));rbox((0,-.3,.42),(1.02,.22,.3),M('#fffaf0'),bev=.1);ball((0,-.24,-.34),.42,M(K),scale=(1.15,.5,.66));torus((0,-.05,0),.8,.13,M(R),rot=(pi/2,0,0),scale=(1.12,.8,1))
@model()
def k_accessory():
    lathe([(0,.72),(.5,.68),(.56,.1),(.62,0)],M(V),loc=(0,0,-.12));torus((0,0,-.05),.6,.1,M(Y));lathe([(.5,.0),(1.04,-.08),(1.04,-.18),(0,-.12)],M(V),loc=(0,0,-.18));star2(.2,.1,.1,M(Y),(0,-.62,.3))
@model()
def k_motion():
    r=M(B);ball((.2,0,-.42),.5,r,scale=(1.42,.8,.68));lathe([(0,.55),(.36,.55),(.42,.4),(.42,-.2),(.4,-.5),(0,-.55)],r,loc=(-.28,0,.12));torus((-.28,0,.62),.38,.12,M('#ffffff'));rbox((.16,0,-.78),(1.55,.86,.2),M(Y),bev=.09)
    for k in range(3):tube([(-.86,-.2,-.45+k*.3),(-1.12,-.2,-.45+k*.3)],.05,M(O))
@model()
def k_cheer():
    lathe([(0,.1),(.16,.1),(.62,.9),(.7,.9),(.2,-.3),(0,-.3)],M(R),rot=(0,1.05,0),loc=(-.3,0,-.05));torus((.5,0,.4),.62,.09,M(Y),rot=(0,1.05,0));tube([(-.4,0,-.2),(-.5,0,-.62),(-.2,0,-.62)],.08,M('#a9683a'))
    for a in (.1,.62,1.12):tube([(.82+.2*cos(a),-.1,.35+.3*sin(a)),(.98+.28*cos(a),-.1,.45+.5*sin(a))],.06,M(Y))
# ---- rehber ----
@model()
def r_kol():
    rbox((0,0,-.62),(1.5,1.0,.5),M(O),bev=.18);tube([(0,-.05,-.4),(0,-.05,.35)],.13,M('#5b2333'));ball((0,-.05,.5),.46,M(R,rough=.35,coat=.5));
    for s in (-1,1):cone((s*1.0,-.2,.1),.26,.02,.34,M(Y),rot=(0,s*pi/2,0))
@model()
def r_kalkan():
    vs=lathe([(0,.0),(.1,.0)],M(B)) if 0 else None
    ball((0,.05,.1),.92,M(W),scale=(1,.24,1.05));ball((0,-.08,.1),.78,M(B),scale=(1,.24,1.05));tube([(-.18,-.34,.46),(.2,-.34,.1),(-.18,-.34,-.26)],.12,M(W))
@model()
def r_kenar():
    rbox((-.4,.05,.1),(1.3,.8,.44),M(G),bev=.16);rbox((-.4,.05,-.16),(1.2,.76,.3),M('#8a5a34'),bev=.12);ball((.56,-.15,-.28),.4,M(R));eye(.44,-.2,.13,-.46,look=.02);eye(.7,-.2,.13,-.46,look=.02);ball((.28,-.35,.2),.14,M(R))
@model()
def r_in():
    rbox((0,.1,.35),(1.7,.7,.3),M(G),bev=.12);tube([(0,-.4,.75),(0,-.4,-.35)],.14,M(Y));cone((0,-.4,-.6),.4,.03,.5,M(Y),rot=(pi,0,0))
@model()
def r_cak():
    rbox((0,.1,-.78),(1.9,.7,.28),M('#8a5a34'),bev=.1);ball((0,-.1,.12),.5,M(R));eye(-.16,.18,.15,-.5,look=0);eye(.16,.18,.15,-.5,look=0)
    for s in (-1,1):
        for k in range(2):tube([(s*(.55+.2*k),-.3,-.5+.05*k),(s*(.85+.18*k),-.3,-.25+.35*k)],.07,M(Y))
    for x in (-.3,.3):tube([(x,-.1,.75),(x,-.1,1.02)],.05,M(W))
@model()
def r_yumruk():
    ball((.18,0,.05),.72,M(R,rough=.4,coat=.3),scale=(1.05,.8,.95));ball((-.2,-.4,.32),.28,M(R,rough=.4,coat=.3),scale=(1.2,.8,.8));rbox((-.68,0,-.02),(.36,.86,.86),M(W),bev=.12)
    for k in range(3):tube([(1.0,-.1,.35-k*.32),(1.16,-.1,.38-k*.34)],.05,M(Y))
@model()
def r_carpisma():
    star2(.98,.5,.24,M(Y),(0,.2,0),n=8);ball((-.44,-.2,0),.38,M(R),scale=(1.1,.9,1));ball((.44,-.2,0),.38,M(B),scale=(1.1,.9,1))
@model()
def r_kovala():
    ball((.42,-.05,.02),.55,M(B));eye(.42,.12,.16,-.52);eye(.74,.1,.15,-.46)
    for k in range(3):tube([(-.1-.1*k,-.05,.4-.36*k),(-1.0+.14*k,-.05,.4-.36*k)],.09,M((W,Y,W)[k]))
@model()
def r_seri():
    for k in range(3):star2(.46,.22,.2,M((Y,O,R)[k]),(-.56+.56*k,-.1*k,-.34+.34*k))
@model()
def r_durus():
    ball((0,.1,0),.95,M(R),scale=(1,.3,1));ball((0,-.05,0),.68,M(W),scale=(1,.3,1));ball((0,-.16,0),.42,M(R),scale=(1,.3,1));ball((0,-.26,0),.16,M(W),scale=(1,.4,1));tube([(.1,-.4,.08),(.9,-.4,.86)],.06,M(B));cone((.92,-.4,.88),.18,.02,.3,M(Y),rot=(0,.8,0))
@model()
def r_portal():
    n=13
    for k in range(n):
        a=tau*k/n;ball((.66*cos(a),0,.86*sin(a)),.2,M(V if k%3 else Y))
    ball((0,.05,0),.62,M('#28c6e0'),scale=(1,.2,1.3));torus((0,-.1,0),.32,.06,M(W),rot=(pi/2,0,0),scale=(1,1,1.3));torus((.05,-.14,.02),.14,.05,M(W),rot=(pi/2,0,0),scale=(1,1,1.3))
@model()
def r_firlat():
    rbox((.1,0,.1),(1.2,.4,.42),M(T),bev=.12,rot=(0,.5,0));rbox((-.12,0,-.34),(.34,.36,.6),M(O),bev=.1,rot=(0,.5,0));torus((.62,0,-.18),.22,.07,M(Y),rot=(0,pi/2+.5,0))
    for k in range(3):tube([(-.7-.05*k,-.1,.6-.3*k),(-1.05-.02*k,-.1,.66-.3*k)],.05,M(W))
@model()
def r_harita():
    for k,(c,x) in enumerate(((G,-.62),(W,0),(G,.62))):rbox((x,.05+(.12 if k%2 else 0),0),(.62,.18,1.3),M(c),bev=.07,rot=(0,0,.35 if k%2 else -.35))
    ball((.12,-.3,.42),.28,M(R),scale=(1,.8,1));cone((.12,-.3,.04),.2,.01,.5,M(R),rot=(pi,0,0));ball((.12,-.52,.44),.1,M(W));tube([(-.8,-.2,-.3),(-.4,-.25,-.1),(-.1,-.2,-.35)],.05,M(O))
if __name__=='__main__':
    for n in ARG or list(P):
        f,w,h,o,k=P[n];random.seed(n);stage(w,h,o,**k);f();render(os.path.join(OUT,n+'.png'));print('ok',n,flush=True)
