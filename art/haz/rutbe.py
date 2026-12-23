"""Hamur Ligi rütbe madalyaları. python rutbe.py ad1 ad2 …"""
import sys;ARG=sys.argv[1:];sys.argv=sys.argv[:1]+['-']
exec(open('props.py').read().split('# ---- tuzaklar ----')[0]);P.clear()
R='#e8413c';Y='#ffc22e';B='#2f6fe0';G='#2fae66';V='#7b3fc9';W='#fff6e2';K='#ff7fae';T='#14b9b0';O='#ff8a2a'
def disc(rim,face,petal=0,pc=None,glaze=0):
    n=petal
    for k in range(n):
        a=tau*k/n;ball((.86*cos(a),.06,.86*sin(a)),.17,M(pc or rim,coat=glaze))
    ball((0,.06,0),.92,M(rim,coat=glaze),scale=(1,.26,1));torus((0,-.1,0),.76,.11,M(rim,coat=glaze),rot=(pi/2,0,0));ball((0,-.06,0),.7,M(face,coat=glaze),scale=(1,.22,1))
@model()
def l_taze():
    disc('#e2b982','#fff0d0');ball((0,-.24,-.04),.44,M('#f6deb0'),scale=(1.06,.6,.92),disp=.1);ball((-.2,-.44,.16),.12,M('#fff6e2'),scale=(1,.5,.7))
@model()
def l_yogrulmus():
    disc('#c9793d','#f7cf9c',10,'#e39a5a')
    tube([(.42*(1-t/26)*cos(t*.62),-.3-.004*t,.42*(1-t/26)*sin(t*.62)) for t in range(25)],.11,M('#d98545'))
@model()
def l_sekilli():
    disc('#2f9d6c','#c8f0d6',10,'#59c48f');star2(.5,.25,.22,M('#2fae66'),(0,-.3,0));star2(.26,.13,.2,M(W),(0,-.44,0))
@model()
def l_firin():
    disc('#b2481f','#ffd9a0',12,'#e8713a')
    for s,h,c in ((1,1.0,R),(.68,.72,O),(.4,.45,Y)):
        y=-.26-(1-s)*.62;ball((0,y,-.3+.16*s),.38*s,M(c),scale=(1,.6,1));cone((0,y,-.3+.52*s),.33*s,.02,.72*s,M(c),rot=(0,.12,0))
@model()
def l_sirli():
    disc('#1f78c4','#bfe6ff',12,'#4fb0ee',.8)
    ball((0,-.28,-.08),.42,M('#2f8fe0',rough=.15,coat=1),scale=(1,.6,.94),disp=.0);cone((0,-.28,.36),.3,.02,.52,M('#2f8fe0',rough=.15,coat=1));ball((-.15,-.52,.0),.1,M('#ffffff',bump=0),scale=(.8,.4,1.4))
@model()
def l_usta():
    disc('#5b249f','#e6d2ff',14,'#9b5ce8')
    lathe([(0,-.3),(.3,-.3),(.33,.02),(0,.02)],M(W),loc=(0,-.3,-.06));torus((0,-.3,-.3),.31,.07,M(Y))
    for x,z,r in ((-.26,.16,.22),(.26,.16,.22),(0,.28,.27)):ball((x,-.32,z),r,M(W))
@model()
def l_efsane():
    disc('#e09a00','#fff0a8',16,'#ffc22e',.5)
    rbox((0,-.32,-.14),(.98,.4,.4),M(Y,rough=.3,coat=.6),bev=.1)
    for x in (-.4,-.2,0,.2,.4):
        h=.5 if x==0 else .4;y=-.3-.3*(1-abs(x)*1.4);cone((x,y,-.02+h/2),.15,.02,h,M(Y,rough=.3,coat=.6));ball((x,y,.03+h),.085,M((R,B,G)[int(abs(x)*5)%3],coat=.6))
    ball((0,-.56,-.16),.1,M(R,coat=.8));ball((-.28,-.54,-.16),.08,M(B,coat=.8));ball((.28,-.54,-.16),.08,M(B,coat=.8))
if __name__=='__main__':
    for n in ARG or list(P):
        f,w,h,o,k=P[n];random.seed(n);stage(w,h,o,**k);f();render(os.path.join(OUT,n+'.png'));print('ok',n,flush=True)
