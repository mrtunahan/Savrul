# Render çıktısını oyuna aktarır: python3 aktar.py [ad…]
import sys,os,glob
from PIL import Image
P=os.path.dirname(os.path.abspath(__file__))+'/png/';W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../www/assets/')
def kaydet(im,yol,q=86):
    im.save(yol,quality=q,method=6);print(os.path.basename(yol),im.size,os.path.getsize(yol)//1024,'KB')
for f in sorted(glob.glob(P+'*.png')):
    n=os.path.basename(f)[:-4]
    if sys.argv[1:] and n not in sys.argv[1:]:continue
    im=Image.open(f).convert('RGBA');bb=im.getbbox()
    if n.startswith('z_'):kaydet(im.crop(bb),W+'terrain_'+n[2:]+'.webp')
    elif n.startswith('s_'):kaydet(im.crop((0,bb[1],im.width,bb[3])),W+n+'.webp')
    elif n.startswith('d_'):kaydet(im.crop(bb),W+n+'.webp')
    elif n.startswith('deco_'):
        im=im.crop(bb);h=144;kaydet(im.resize((max(1,round(im.width*h/im.height)),h),Image.LANCZOS),W+n+'.webp')
