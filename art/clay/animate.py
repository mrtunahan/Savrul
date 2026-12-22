"""Bake non-destructive preview keys in the two Blender asset libraries."""
import bpy,math,sys,os
from mathutils import Vector
s=bpy.context.scene
s.render.fps=24
s.frame_start=1
s.frame_end=96
s.render.filepath='//Savrul-'
s.render.use_persistent_data=False
s.render.resolution_percentage=100
s.cycles.samples=24
s.cycles.use_denoising=True
bpy.context.preferences.filepaths.save_version=0
hero='Karakterler' in bpy.data.filepath
# Camera orthographic scale is measured on the larger sensor axis.
rows=4 if hero else 9
rise=3.08 if hero else 3.629
midZ=-(rows-1)*rise/2
cam=s.camera
cam.location=(0,-42,midZ+.75)
cam.rotation_euler=(Vector((0,0,midZ))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=16.58 if hero else 33.42
for o in list(s.objects):
 if o.type=='LIGHT':
  o.location.z+=midZ
  o.location.y*=2.2
  o.location.x*=2
  o.data.energy*=6 if hero else 9.4
  o.data.size*=3
  o.rotation_euler=(Vector((0,0,midZ))-o.location).to_track_quat('-Z','Y').to_euler()
def pose(obj,frame,loc,tilt,yaw,sz):
 obj.location=loc
 obj.rotation_euler=(0,tilt,yaw)
 obj.scale=(1/math.sqrt(sz),1/math.sqrt(sz),sz)
 for k in ['location','rotation_euler','scale']:obj.keyframe_insert(data_path=k,frame=frame)
for i,col in enumerate(s.collection.children):
 root=next((o for o in col.objects if o.type=='EMPTY'),None)
 if not root:continue
 x,y,z=root.location
 if hero:
  # Baseline stays planted while the clay winds up or compresses.
  poses=[(1,0,0,0,0,1),(9,0,0,.06,0,1.036),(18,-.09,0,-.1,.14,.94),(24,.08,0,.08,-.1,1.04),
   (32,0,0,0,0,.81),(38,0,.21,.05,0,1.12),(44,0,.33,-.18,.21,.99),(52,0,0,.14,-.1,.78),
   (58,0,0,-.06,0,1.069),(63,0,0,0,0,1)]
  for k in range(6):
   t=k*math.pi/3
   poses.append((66+k*5,.1*math.sin(t+i),.17*abs(math.sin(t+i*.2)),.21*math.cos(t+i),.42*math.sin(t*(1+i%3)+i),1+.05*math.sin(t*2+i)))
  poses.append((97,0,0,0,0,1))
  for f,dx,dz,a,b,sz in poses:pose(root,f,(x+dx,y,z+dz+sz-1),a,b,sz)
  # Separate alternating steps, eyes, feelers and ears.
  for o in col.objects:
   if o.type!='MESH':continue
   v=o.location.copy()
   if v.z<-.84 and abs(v.x)>.3 and v.y>-.25:
    for f,u in [(1,0),(12,0),(18,1),(24,-1),(30,0),(41,.48),(52,0),(97,0)]:
     o.location=v+Vector((u*.09,0,.17*max(0,u*(1 if v.x>0 else -1))))
     o.keyframe_insert(data_path='location',frame=f)
   if v.y< -1 and v.z>0:
    for f,u in [(1,0),(15,-1),(30,1),(43,1),(51,-1),(67,0),(85,1),(97,0)]:
     o.location=v+Vector((.046*u,0,.037*abs(u)))
     o.keyframe_insert(data_path='location',frame=f)
 else:
  wp=root.name.split(' • ')[0];tier=int(root.name[-1])
  for f,dx,angle,yaw,sz in [(1,0,0,0,1),(18,0,0,.22,1),(34,0,.08,0,1),(37,-.14,-.15,-.09,.94),(43,.03,-.01,0,1.022),(49,0,0,0,1),(65,0,.05,-.22,1),(74,-.12,-.18,0,.94),(80,.02,.03,.02,1.023),(97,0,0,0,1)]:pose(root,f,(x+dx,y,z),angle,yaw,sz)
  if tier>=2:
   for o in list(col.objects):
    if not o.name.startswith('Yıldız'):continue
    center=sum((v.co for v in o.data.vertices),Vector())/len(o.data.vertices)
    if wp=='rose' and abs(center.x-.072)>.02:continue
    if wp!='rose' and abs(center.x+.542)>.02:continue
    for v in o.data.vertices:v.co-=center
    o.location+=center
    for f in [1,97]:
     o.rotation_euler[1]=math.tau*3*(f-1)/96
     o.keyframe_insert(data_path='rotation_euler',index=1,frame=f)
  if wp=='glove':
   for o in col.objects:
    if o.type=='CURVE' and len(o.data.splines[0].bezier_points)>90:
     for f,c in [(1,1),(32,1),(37,1.26),(47,1),(69,1),(74,1.26),(83,1),(97,1)]:
      o.scale.x=c;o.location.x=.535*(c-1)
      o.keyframe_insert(data_path='scale',frame=f);o.keyframe_insert(data_path='location',frame=f)
    elif o.type=='MESH' and (o.location.x>.325 or o.name.startswith('Yıldız') and min(v.co.x for v in o.data.vertices)>.6):
     x0=o.location.x
     for f,c in [(1,0),(32,0),(37,.247),(47,0),(69,0),(74,.247),(83,0),(97,0)]:
      o.location.x=x0+c;o.keyframe_insert(data_path='location',index=0,frame=f)
for frame,n in ([(1,'Bekle'),(12,'Koş'),(32,'Sıçra'),(52,'İniş'),(66,'Zafer')] if hero else [(1,'Dönüş'),(34,'Atış A'),(70,'Atış B')]):
 s.timeline_markers.new(n,frame=frame)
s.frame_set(1)
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  a.spaces.active.overlay.show_overlays=False
  a.spaces.active.region_3d.view_perspective='CAMERA'
  a.spaces.active.region_3d.view_camera_zoom=10
  a.spaces.active.shading.color_type='MATERIAL'
print('KEYS',len(bpy.data.actions),'ROOTS',len(s.collection.children),'ITEMS',len(s.objects))
bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath,compress=True)
