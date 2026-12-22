import bpy,math,sys,os
from mathutils import Vector
from math import cos,sin,pi
path=os.path.dirname(os.path.realpath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=9
s.cycles.max_bounces=3
s.cycles.use_denoising=False
s.cycles.use_adaptive_sampling=True
s.render.resolution_x=448
s.render.resolution_y=448
s.render.resolution_percentage=100
s.render.film_transparent=True
s.render.image_settings.file_format='PNG'
s.view_settings.view_transform='Standard'
s.world=bpy.data.worlds.new('Gökyüzü')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.41,.47,.65,1)
s.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.64
def vec(c):
 return tuple((v/255)**2.2 for v in bytes.fromhex(c))+(1,)
def mat(name,col,bump=.46,rough=.69):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 nodes=m.node_tree.nodes
 link=m.node_tree.links.new
 p=nodes.get("Principled BSDF")
 p.inputs['Roughness'].default_value=rough
 p.inputs['Base Color'].default_value=vec(col)
 p.inputs['Specular IOR Level'].default_value=.19
 if bump:
  tc=nodes.new('ShaderNodeTexCoord')
  last=None
  for scale,strength,dist in [(7,.48,.038),(82,1,.009)]:
   n=nodes.new('ShaderNodeTexNoise')
   n.inputs['Scale'].default_value=scale
   n.inputs['Detail'].default_value=2
   link(tc.outputs['Object'],n.inputs['Vector'])
   b=nodes.new('ShaderNodeBump')
   b.inputs['Strength'].default_value=strength*bump
   b.inputs['Distance'].default_value=dist
   link(n.outputs[0],b.inputs['Height'])
   if last:link(last,b.inputs['Normal'])
   last=b.outputs[0]
  link(last,p.inputs['Normal'])
 return m
red=mat('Nar','e52321')
blue=mat('Kobalt','1965e0')
navy=mat('Safir','1441a4')
mint=mat('Nane','08d9bd')
berry=mat('Mürdüm','8a2ccd')
yellow=mat('Bal','ffb208')
sun=mat('Limon','ffdb29')
ink=mat('Kakao','39172a',.15)
black=mat('Göz','21101e',0,.26)
white=mat('Krema','fff4d9',.16)
shine=mat('Parıltı','ffffff',0)
feet=mat('Vanilya','ffdaa0')
pink=mat('Fuşya','f52e61',.3)
def obj(o,m):
 o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def ball(pos,r,m,a=0,body=False):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=26,location=pos)
 o=bpy.context.object
 o.scale=(r,r,r) if type(r)!=tuple else r
 if body:
  for v in o.data.vertices:
   v.co.x*=1-.119*v.co.z
   v.co.y*=1-.079*v.co.z
 o.rotation_euler[1]=a
 return obj(o,m)
def tube(ps,r,m,cyc=False):
 cu=bpy.data.curves.new('Hamur','CURVE')
 cu.dimensions='3D'
 cu.bevel_depth=r
 cu.bevel_resolution=3
 cu.resolution_u=6
 sp=cu.splines.new('BEZIER')
 sp.bezier_points.add(len(ps)-1)
 sp.use_cyclic_u=cyc
 for p,pt in zip(sp.bezier_points,ps):
  p.co=pt
  p.handle_left_type=p.handle_right_type='AUTO'
 o=bpy.data.objects.new('Şerit',cu)
 bpy.context.collection.objects.link(o)
 cu.materials.append(m)
 if not cyc:
  for pt in (ps[0],ps[-1]):ball(pt,r,m)
 return o
def point(o,where):
 o.rotation_euler=(Vector(where)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-13,2.45))
cam=bpy.context.object
point(cam,(0,0,.226))
cam.data.type='ORTHO'
cam.data.ortho_scale=3.46
s.camera=cam
def light(loc,energy,size,col):
 bpy.ops.object.light_add(type='AREA',location=loc)
 o=bpy.context.object
 o.data.energy=energy
 o.data.color=col
 o.data.shape='DISK'
 o.data.size=size
 point(o,(0,0,0))
light((-4,-4,6),505,4,(1,.88,.70))
light((4,-3,2),169,3,(.70,.84,1))
light((1,3,4),786,3,(1,.87,.62))
light((0,-4,-2),65,4,(1,.68,.51))
keepers=list(s.objects)
import random
from math import sqrt
from mathutils import Euler
out=os.path.join(path,'png')
os.makedirs(out,exist_ok=True)
random.seed(29)
s.render.resolution_x=s.render.resolution_y=318
s.render.image_settings.color_mode='RGBA'
s.render.use_persistent_data=True
def frame(width,h,w,center=(0,0,0),eye=(0,-16,1.2)):
 cam.location=eye
 point(cam,center)
 cam.data.ortho_scale=width
 s.render.resolution_x=w
 s.render.resolution_y=h
def bake(name):
 s.render.filepath=os.path.join(out,name+'.png')
 if not os.path.isfile(s.render.filepath):
  bpy.ops.render.render(write_still=True)
def freeze(name):
 col=bpy.data.collections.new(name)
 s.collection.children.link(col)
 root=bpy.data.objects.new(name,None)
 root.empty_display_type='CIRCLE'
 root.empty_display_size=.18
 col.objects.link(root)
 for o in list(s.objects):
  if o not in keepers and o!=root:
   for c in list(o.users_collection):c.objects.unlink(o)
   col.objects.link(o)
   if not o.parent:o.parent=root
 col.hide_render=True
 col.hide_viewport=True
 keepers.extend(list(col.objects))
 return col,root
def shelf(entries,cols,step,rise,name):
 for i,(col,r) in enumerate(entries):
  col.hide_render=col.hide_viewport=False
  r.location=((i%cols-(cols-1)/2)*step,0,-(i//cols)*rise)
 n=(len(entries)-1)//cols
 frame(step*cols,round(1600*(rise*(n+1))/(step*cols)),1600,(0,0,-n*rise/2),(0,-36,-n*rise/2+2))
 s.cycles.samples=32
 for a in bpy.context.screen.areas:
  if a.type=='VIEW_3D':
   a.spaces.active.region_3d.view_perspective='CAMERA'
   a.spaces.active.shading.color_type='MATERIAL'
 for m in bpy.data.materials:
  if m.use_nodes:
   p=m.node_tree.nodes.get('Principled BSDF')
   if p:m.diffuse_color=p.inputs['Base Color'].default_value
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(path,name+'.blend'),compress=True)
def box(loc,dim,m,r=.08,ang=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=bpy.context.object
 o.scale=dim
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.rotation_euler[1]=ang
 b=o.modifiers.new('Hamur köşeler','BEVEL')
 b.width=r;b.segments=5;b.harden_normals=True
 o.modifiers.new('Yumuşak','WEIGHTED_NORMAL')
 return obj(o,m)
def disk(loc,r,d,m,axis='y',bevel=.035):
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=d,location=loc,rotation=((pi/2,0,0) if axis=='y' else (0,pi/2,0) if axis=='x' else (0,0,0)))
 o=bpy.context.object
 b=o.modifiers.new('Dudak','BEVEL');b.width=bevel;b.segments=5;b.harden_normals=True
 o.modifiers.new('Yumuşak','WEIGHTED_NORMAL')
 return obj(o,m)
def tor(loc,r,d,m,axis='y'):
 bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=d,major_segments=44,minor_segments=14,location=loc,rotation=((pi/2,0,0) if axis=='y' else (0,pi/2,0) if axis=='x' else (0,0,0)))
 return obj(bpy.context.object,m)
def star(x,y,z,r,m):
 vs=[]
 for side in [-1,1]:
  for j in range(10):
   a=j*pi/5;d=r if not j%2 else r*.53
   vs.append((x+d*sin(a),y+side*.19*r,z+d*cos(a)))
 faces=[tuple(reversed(range(10))),tuple(range(10,20))]+[(i,(i+1)%10,10+(i+1)%10,10+i) for i in range(10)]
 me=bpy.data.meshes.new('Yıldız');me.from_pydata(vs,[],faces)
 o=bpy.data.objects.new('Yıldız',me);bpy.context.collection.objects.link(o);obj(o,m)
 b=o.modifiers.new('Kıvrım','BEVEL');b.width=.146*r;b.segments=4;b.harden_normals=True
 o.modifiers.new('Yumuşak','WEIGHTED_NORMAL')
 return o
teal=mat('Deniz','00949e')
orange=mat('Kayısı','ff6916')
grape=mat('Üzüm','6121aa')
leaf=mat('Fıstık','73cc18')
cyan=mat('Gökyüzü','4ad6ff')
cream=mat('Kaymak','fff3c9')
rose=mat('Gül','ff5287')
brass=mat('Karamel','bf5722')
honey=mat('Altın','ffac05',.32,.33)
brown=mat('Tarçın','682730')
lime=mat('Misket','c8f940')
sky=mat('Buz','a6ecff')
def surface(x,z,offset=0):
 return (x,-.885*sqrt(max(.01,1-(x/(1-.085*z))**2-(z/1.043)**2))-offset,z)
def folk(id,hue,i):
 base=mat('Hamur '+id,hue,.74)
 o=ball((0,0,0),(1,.885,1.043),base)
 # Impressed fingertip ridges, shallow dents and a slightly pear-shaped silhouette.
 sub=o.modifiers.new('İnce yüzey','SUBSURF');sub.levels=1;sub.render_levels=1
 for v in o.data.vertices:
  x,y,z=v.co
  v.co.x*=1-.085*z+.012*sin(z*8+i)
  v.co.z+=.006*sin(x*8+y*3+i)
  if id=='pumpkin':v.co.y*=1+.039*cos(12*math.atan2(x,y))
 nd=base.node_tree.nodes;link=base.node_tree.links.new
 p=nd.get('Principled BSDF')
 t=nd.new('ShaderNodeTexCoord')
 mapping=nd.new('ShaderNodeVectorMath');mapping.operation='SUBTRACT';mapping.inputs[1].default_value=(.237,.192,.38)
 link(t.outputs['Generated'],mapping.inputs[0])
 wave=nd.new('ShaderNodeTexWave');wave.wave_type='RINGS';wave.rings_direction='Y';wave.inputs['Scale'].default_value=6;wave.inputs['Distortion'].default_value=2.7;wave.inputs['Detail Scale'].default_value=1.4
 link(mapping.outputs[0],wave.inputs['Vector'])
 bp=nd.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.34;bp.inputs['Distance'].default_value=.012
 link(p.inputs['Normal'].links[0].from_socket,bp.inputs['Normal']);link(wave.outputs[0],bp.inputs['Height']);link(bp.outputs[0],p.inputs['Normal'])
 if id in ('galaxy','rainbow','aurora','cherry','snow','blossom','mango','lagoon'):
  seq={'galaxy':['321460','7135a7','282173','984ad9'],'rainbow':['f8382b','ff9722','ffe044','4fb341','2a92ee','9131ef'],'cherry':['9f1028','fd6593','a60f35','f22546'],'aurora':['1c2455','1f657b','29e0af','5948ce','221d5b'],'snow':['b6d9fc','fffaff','baddff'],'blossom':['ed6996','ffb6cb','ff7392'],'mango':['ff8808','ffb622','fb7500'],'lagoon':['04ad9d','0cdbb8','0c91b7']}[id]
  wr=nd.new('ShaderNodeTexWave');wr.wave_type='BANDS';wr.bands_direction='Z';wr.inputs['Scale'].default_value=.66 if id=='rainbow' else 1.35;wr.inputs['Distortion'].default_value=3 if id=='rainbow' else 6;wr.inputs['Detail Scale'].default_value=1.22
  link(t.outputs['Generated'],wr.inputs['Vector'])
  cr=nd.new('ShaderNodeValToRGB');cr.color_ramp.interpolation='EASE'
  for j,h in enumerate(seq):
   e=cr.color_ramp.elements[0] if j==0 else cr.color_ramp.elements[-1] if j==len(seq)-1 else cr.color_ramp.elements.new(j/(len(seq)-1))
   e.color=vec(h)
  link(wr.outputs[0],cr.inputs[0]);link(cr.outputs[0],p.inputs['Base Color'])
 if id in ('sprinkle','galaxy','aurora','snow','cherry','gold'):
  for q in range(36):
   a=q*2.4;r=.32+.62*sqrt(q/36)
   x=r*cos(a);z=r*sin(a)
   if abs(x)<.58 and -.45<z<.45:continue
   if id=='sprinkle':ball(surface(x,z,.005),(.025,.026,.067),[pink,leaf,orange,blue,berry][q%5],a*.37)
   elif q%6==1:star(*surface(x,z,.01),.075,sun if id=='galaxy' else white)
   else:ball(surface(x,z),.024,cream if q%2 else sun)
 if id=='puffin':
  for k in (-1,1):ball((k*.292,-.687,.02),(.49,.203,.64),white,k*.12)
  ball((0,-.566,-.477),(.586,.229,.383),white)
 if id=='cat':
  for k in (-1,1):
   for j in range(2):
    tube([surface(k*(.69+n*.039),-.024-j*.127+n*.012,.006) for n in range(6)],.046,brass)
  for k in [-1,0,1]:tube([surface(k*(.22+.009*n),.565+n*.052,.008) for n in range(7)],.052,brass)
 if id=='bee':
  for h in (.626,-.57):
   r=sqrt(1-(h/1.043)**2)
   tube([(r*(1-.085*h)*sin(a),.885*r*cos(a),h) for a in (q*pi/20 for q in range(40))],.089,brown,True)
 if id=='dino':
  for k in (-1,1):
   for j in range(5):ball(surface(k*(.68+.12*sin(j*3.4)),.24-.108*j),.051 if j%2 else .073,lime)
   for j in [-1,1]:ball((k*.65,.14,0),.02,teal)
 # The body and feet are rendered independently of the customizable face.
 frame(2.34,320,320,eye=(0,-16,.1));bake(id)
 for k in [-1,1]:
  ball((k*.445,-.18,-.947),(.356,.388,.219),{'cat':feet,'bee':brown,'dino':teal,'puffin':orange}.get(id,base),k*-.086)
  if id=='cat':
   ball((k*.648,.02,.828),(.28,.164,.43),base,k*.47);ball((k*.71,-.121,.914),(.154,.067,.256),rose,k*.47)
   ball((k*.157,-.856,-.227),(.214,.11,.153),feet)
   for h in (-1,1):tube([(k*.28,-.934,-.228),(k*.675,-.87,-.208+h*.08)],.016,brown)
  if id=='bee':
   tube([(k*.24,0,.822),(k*.41,0,1.147),(k*.56,0,1.29)],.045,brown);ball((k*.56,0,1.29),.141,brown)
   ball((k*1.07,.19,.058),(.286,.134,.472),sky,k*.74)
  if id=='puffin':ball((k*.93,-.15,-.269),(.218,.21,.451),navy,-k*.51)
  x=k*.338;ball((x,-.843,.116),(.31,.225,.355),white)
  ball((x+.055,-1.052,.113),(.154,.067,.174),black);ball((x+.009,-1.112,.18),.041,shine)
 if id=='puffin':ball((0,-.99,-.233),(.216,.173,.128),orange)
 elif id=='cat':ball((0,-.967,-.156),(.096,.068,.06),brown)
 else:
  if id=='dino':
   for j in range(-2,3):
    a=j*.46;ball((.998*sin(a),.053,.995*cos(a)),(.20,.21,.306),orange,a)
   ball((0,-.781,-.317),(.5,.186,.232),lime)
   for k in [-1,1]:ball((k*.122,-.961,-.264),.044,teal)
  tube([(-.163,-.951,-.344),(.027,-.967,-.432),(.19,-.951,-.332)],.032,ink)
 frame(3.05,340,340,(0,0,.1));bake('portrait-'+id)
 return freeze(id)
bodies=dict(red='e82734',blue='215cde',green='16ae57',purple='8734dd',gold='f7ac0c',galaxy='453087',rainbow='e46716',lagoon='00b9ac',snow='d8f2ff',blossom='ff9ab9',mango='f8981c',pumpkin='f5710d',cat='fb801a',bee='ffc516',dino='16c597',puffin='254da9',aurora='314868',sprinkle='ffe6cb',cherry='c62c4d',orange='fa6914')
if 'heroes' in sys.argv:
 shelf([folk(k,v,i) for i,(k,v) in enumerate(bodies.items())],5,3.15,3.08,'Savrul-Karakterler')
def spring(w,z,r,n,m):
 tube([(w*k/100-.535,.103*math.cos(k*n*2*pi/100),z+r*math.sin(k*n*2*pi/100)) for k in range(101)],.059,m)
def blossom(x,y,z,r):
 for k in range(7):
  a=k*2*pi/7
  ball((x+r*.592*sin(a),y,z+r*.592*cos(a)),(r*.44,r*.46,r*.56),red if k%2 else pink,a+.38)
 tube([(x+r*(1-k/46)*.69*sin(.31*k),y-r*(.42+k*.008),z+r*(1-k/46)*.69*cos(.31*k)) for k in range(42)],.087,red)
def grip(x,m,m2):
 box((x,.01,-.333),(.428,.423,.93),m,.124,.23)
 box((x-.097,0,-.748),(.465,.465,.159),m2,.076,.08)
 for k in range(3):box((x+.015-k*.04,-.205,-.273-.135*k),(.25,.08,.076),m2,.037,.15)
def wheel(x,y,z,r,mat1,mat2):
 disk((x,y,z),r,.154,mat1)
 tor((x,y-.084,z),r*.875,.043,mat2)
 star(x,y-.133,z,r*.72,mat2)
def barrel(x,z,r,d,m,b):
 disk((x,0,z),r,d,m,'x',.056)
 disk((x+d/2-.018,0,z),r+.048,.161,b,'x',.055)
 disk((x+d/2+.054,0,z),r*.702,.032,ink,'x',.012)
def weapon(id,l):
 gold=l==3
 accent=honey if gold else mint
 cap=sun if gold else yellow
 z=.172
 if id=='pistol':
  grip(-1.001,teal,mint)
  box((-.44,0,.112),(1.909,.697,.762),orange,.23)
  box((-.741,0,.494),(.62,.359,.172),red,.081)
  barrel(.857,z,.278,1.08,teal,accent)
  disk((.534,0,z),.37,.185,yellow,'x')
  wheel(-.76,-.363,.123,.281,red,sun)
  for j in range(2):box((-.215+j*.188,-.339,.144),(.113,.061,.319),sun,.042,.157)
 elif id=='smg':
  grip(-1.082,navy,mint)
  box((-.419,0,.089),(2.128,.642,.594),teal,.19)
  ball((-.446,0,.432),(.493,.406,.416),cyan)
  tor((-.446,0,.46),.4,.056,sky,'z')
  ball((-.613,-.36,.55),(.109,.046,.072),white,-.52)
  box((-.43,-.018,-.336),(.468,.469,.552),navy,.083)
  for i in [-1,0,1]:
   barrel(.976,z+i*.149,.13,1.03,blue,cap)
   disk((.18+i*.208,-.322,.068),.074,.061,sun)
  disk((.797,0,z),.365,.222,accent,'x')
  wheel(-1.08,-.34,.094,.217,navy,yellow)
 elif id=='shot':
  grip(-1.04,brass,orange)
  box((-.76,0,.065),(1.38,.64,.654),red,.16)
  barrel(.318,.135,.278,1.006,berry,orange)
  for i in range(4):disk((.051+i*.138,0,-.175),.202,.132,orange,'x')
  bpy.ops.mesh.primitive_cone_add(vertices=52,radius1=.211,radius2=.517,depth=.877,location=(.991,0,.14),rotation=(0,pi/2,0))
  obj(bpy.context.object,berry)
  tor((1.415,0,.14),.506,.086,cap,'x')
  disk((1.39,0,.14),.445,.063,grape,'x')
  wheel(-.902,-.323,.075,.287,orange,sun)
  for j in range(3):ball((.852+.178*j,-.356-.023*j,.12),.062,[mint,sun,pink][j])
 elif id=='rocket':
  grip(-1.007,teal,mint)
  box((.155,0,-.35),(.318,.373,.521),teal,.117,-.094)
  barrel(-.391,.159,.39,2.171,leaf,teal)
  disk((-1.309,0,.159),.487,.217,teal,'x')
  box((-.443,0,.565),(.689,.293,.162),navy,.072)
  ball((.933,0,.16),(.641,.32,.323),red)
  disk((.894,0,.16),.339,.142,white,'x')
  for j in [-1,1]:box((.851,.012,.172+.312*j),(.308,.145,.26),orange,.06,-j*.46)
  wheel(-.74,-.395,.154,.26,teal,sun)
  for j in range(3):box((-.271+.175*j,-.385,.168),(.094,.083,.31),cream,.043,.33)
 elif id=='glove':
  grip(-1.052,navy,blue)
  box((-.973,0,.146),(1.006,.663,.754),blue,.226)
  box((-1.017,0,.571),(.45,.41,.175),orange,.077)
  disk((-.545,0,.129),.336,.2,accent,'x')
  wheel(-1.037,-.335,.16,.267,navy,sun)
  spring(.951,.138,.251,3.5,yellow)
  disk((.431,0,.128),.417,.282,red,'x')
  disk((.581,0,.128),.452,.143,cap,'x')
  ball((1.019,0,.151),(.53,.45,.566),red)
  for j in range(3):ball((1.176,-.173,.46-.281*j),(.354,.295,.202),red)
  ball((.877,-.349,.047),(.251,.227,.322),red,-.439)
 elif id=='gum':
  grip(-.822,berry,rose)
  for j in [-1,1]:ball((-1.256,.027,.176+.225*j),(.378,.134,.218),orange,j*.562)
  ball((-.095,.012,.125),(1.064,.463,.544),mint)
  ball((-.31,.06,.545),(.389,.112,.236),teal,.39)
  ball((-.32,-.444,.031),(.357,.133,.214),teal,-.296)
  for n in range(3):ball((-.75+.143*n,-.405,.178+.075*(n%2)),.061,sun)
  ball((.4,-.401,.282),.215,white);ball((.464,-.564,.293),.112,ink);ball((.437,-.667,.356),.035,shine)
  tor((.908,0,.122),.245,.091,rose,'x')
  ball((1.199,0,.122),.323,pink);ball((1.137,-.279,.228),.085,cream)
 elif id=='swirl':
  grip(-.957,grape,berry)
  box((-.558,0,.072),(1.797,.711,.61),berry,.227)
  for k in [-1,1]:tube([(-.328,0,.114),(.082,0,.14+k*.33),(.41,0,.14+k*.363)],.147,cyan)
  disk((.8,-.091,.081),.653,.33,white,'y',.1)
  tor((.8,-.091,.081),.63,.067,accent)
  tube([(.8+.558*(1-k/69)*cos(k*.215),-.27,.081+.558*(1-k/69)*sin(k*.215)) for k in range(68)],.066,pink)
  wheel(-1.022,-.371,.081,.236,grape,sun)
 elif id=='band':
  grip(-1.016,berry,grape)
  barrel(.547,.12,.232,.989,blue,honey)
  bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=.189,radius2=.487,depth=.535,location=(1.16,0,.12),rotation=(0,pi/2,0))
  obj(bpy.context.object,yellow)
  tor((1.422,0,.12),.475,.073,sun,'x')
  disk((1.434,0,.12),.41,.063,orange,'x',.018)
  for x1,z1,r in [(-1.05,.064,.47),(-.55,.305,.54),(-.069,.061,.458),(-.551,-.03,.467)]:ball((x1,0,z1),(r,r*.748,r*.96),white)
  tube([(-.814,-.492,-.047),(-.814,-.492,.305),(-.414,-.492,.417),(-.414,-.492,.009)],.057,berry)
  for j in [0,1]:ball((-.896+.398*j,-.502,-.048+j*.06),(.148,.075,.108),berry)
  for j in range(3):disk((.408+j*.157,0,.385),.074,.36,[pink,blue,mint][j],'z')
 elif id=='rose':
  for k in [-1,1]:
   tube([(-.684,0,1.387*k),(.008,0,1.041*k),(.347,0,.488*k),(.324,0,0)],.137,leaf)
   tube([(-.65,.09,1.39*k),(-.695,.109,0)],.033,white)
   ball((-.685,0,1.399*k),.142,cap)
   ball((.265,-.012,.723*k),(.136,.106,.344),teal,k*.71)
   ball((-.28,-.065,1.259*k),(.12,.131,.217),lime,k*1.067)
   tube([(.26,-.121,.195*k),(.19,-.139,.618*k),(-.028,-.159,.786*k),(-.11,-.17,.688*k)],.059,yellow)
   ball((-.408,-.195,.154*k),(.092,.067,.239),leaf,-k*.97)
  disk((.306,0,0),.196,.586,brass,'z')
  tube([(-.709,-.17,0),(.691,-.17,0)],.089,leaf)
  blossom(.805,-.235,0,.386)
 # Upgrade parts were sculpted separately to keep the silhouettes legible at 50 px.
 if l>=1:
  if id=='rose':
   for k in [-1,1]:tor((-.693,-.134,k*1.382),.149,.052,cyan)
  else:
   box((-1.112,-.185,.502),(.6,.257,.233),navy,.078)
   for j in range(3):box((-1.284+.173*j,-.333,.522),(.119,.073,.173),[cyan,mint,sky][j],.035,.1)
   disk((-1.117,-.281,-.557),.15,.128,mint)
 if l>=2:
  if id=='rose':
   for k in [-1,1]:wheel(.072,-.208,.994*k,.162,grape,pink)
  else:
   wheel(-.542,-.521,-.019,.236,grape,rose)
   box((-.824,-.119,-.432),(.256,.412,.259),berry,.066)
   for j in [0,1]:tube([(-.855,-.261,-.447+j*.096),(-.361,-.306,-.467+j*.1),(-.314,-.292,-.231+j*.112)],.039,cyan)
 if l==3:
  if id=='rose':
   for k in [-1,1]:
    tube([(-.682,-.134,1.385*k),(-.26,-.163,1.184*k),(.063,-.178,.972*k),(.337,-.163,.436*k)],.083,honey)
    star(-.678,-.254,k*1.38,.195,sun)
   tor((.82,-.226,0),.427,.07,honey)
  else:
   for i in range(3):ball((-1.344+i*.254,-.222,.67+.064*(i%2)),(.105,.098,.185),honey,(i-1)*.46)
   tor((-1.131,-.374,.127),.253,.054,honey);star(-1.131,-.486,.127,.217,sun)
   box((-1.096,0,-.716),(.528,.49,.183),honey,.078,.071)
   if id=='swirl':tor((.8,-.314,.081),.624,.075,honey)
   elif id=='glove':
    disk((.492,0,.139),.49,.341,honey,'x')
    star((1.095),-.556,.186,.224,sun)
   else:
    r={'smg':.367,'shot':.56,'rocket':.469,'gum':.383,'band':.496,'pistol':.369}[id]
    x={'rocket':.658,'gum':.887,'band':1.358,'shot':1.332}.get(id,1.302)
    disk((x,0,.139),r,.212,honey,'x')
    tor((x+.094,0,.139),r,.069,sun,'x')
    for j in [-1,1]:ball((x-.079,-r*.63,.139+j*r*.588),.066,white)
 if id=='rose':frame(3.58,436,334,(.154,0,0),(1.5,-15,1.91))
 else:frame(3.554,258,456,(0,0,.006),(2.6,-16,2.06))
 bake(id+str(l))
 return freeze(id+' • '+str(l))
if 'weapons' in sys.argv:
 rows=['pistol','smg','shot','rocket','glove','gum','swirl','band','rose']
 shelf([weapon(w,l) for w in rows for l in range(4)],4,4.4,3.629,'Savrul-Silahlar')
if 'roller' in sys.argv:
 for old in bpy.data.collections:old.hide_render=True
 disk((0,0,0),.256,2.044,mat('Kayın','f3a041'),'x',.084)
 for k in [-1,1]:
  disk((k*1.005,0,0),.232,.13,yellow,'x')
  disk((k*1.265,0,0),.118,.47,brass,'x')
  disk((k*1.512,0,0),.135,.139,red,'x')
  for j in [-1,1]:tube([(k*(.075+i*.097),-.189,.143*j+.018*sin(i)) for i in range(9)],.013,brass)
 star(0,-.255,0,.159,sun)
 frame(3.341,102,468,(0,0,0),(1,-12,1))
 bake('roller')
