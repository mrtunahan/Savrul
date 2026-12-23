import bpy, math, random
from mathutils import Vector, noise
def reset(engine='CYCLES',w=1280,h=720,samples=48,transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine=engine;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100
    s.cycles.device='CPU';s.cycles.samples=samples;s.cycles.use_denoising=True;s.cycles.max_bounces=4;s.cycles.use_adaptive_sampling=True
    s.render.film_transparent=transparent;s.view_settings.view_transform='Standard';s.view_settings.look='None'
    w_=bpy.data.worlds.new('w');s.world=w_;w_.use_nodes=True;return s
def world(c,k):
    b=bpy.context.scene.world.node_tree.nodes.get('Background') or bpy.context.scene.world.node_tree.nodes.new('ShaderNodeBackground')
    b.inputs[0].default_value=(*lin(c),1);b.inputs[1].default_value=k
def lin(h):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)
_m={}
def clay(color,rough=.5,bump=.35,scale=5,print_=.25,color2=None,mixscale=1.5,coat=0,stripes=None):
    key=(color,rough,bump,scale,print_,color2,mixscale,coat,stripes)
    if key in _m and _m[key].name in bpy.data.materials:return _m[key]
    m=bpy.data.materials.new('clay');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n['Principled BSDF']
    p.inputs['Roughness'].default_value=rough;p.inputs['Base Color'].default_value=(*lin(color),1)
    if 'Coat Weight' in p.inputs:p.inputs['Coat Weight'].default_value=coat
    tc=n.new('ShaderNodeTexCoord')
    no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=scale;no.inputs['Detail'].default_value=5;l.new(tc.outputs['Object'],no.inputs['Vector'])
    wv=n.new('ShaderNodeTexWave');wv.inputs['Scale'].default_value=scale*1.6;wv.inputs['Distortion'].default_value=9;wv.inputs['Detail'].default_value=2;wv.inputs['Detail Scale'].default_value=.7;l.new(tc.outputs['Object'],wv.inputs['Vector'])
    mx=n.new('ShaderNodeMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=print_;l.new(wv.outputs[1],mx.inputs[0]);l.new(no.outputs[0],mx.inputs[2])
    b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.12;l.new(mx.outputs[0],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal'])
    if color2:
        n2=n.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=mixscale;l.new(tc.outputs['Object'],n2.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.42;r.color_ramp.elements[1].position=.62;r.color_ramp.elements[0].color=(*lin(color),1);r.color_ramp.elements[1].color=(*lin(color2),1);l.new(n2.outputs[0],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color'])
    _m[key]=m;return m
def finish(o,mat,smooth=True,sub=0,disp=0,seed=0,freq=1.5):
    o.data.materials.clear();o.data.materials.append(mat)
    if disp:
        for v in o.data.vertices:
            d=noise.noise(v.co*freq+Vector((seed*7.1,seed*3.3,seed)));v.co+=v.normal*d*disp
    if smooth:
        for f in o.data.polygons:f.use_smooth=True
    if sub:
        md=o.modifiers.new('s','SUBSURF');md.levels=md.render_levels=sub
    return o
def ball(loc,r,mat,scale=(1,1,1),rot=(0,0,0),disp=.06,seed=None,seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=1,location=loc,rotation=rot);o=bpy.context.object
    o.scale=(r*scale[0],r*scale[1],r*scale[2]);return finish(o,mat,disp=disp,seed=seed if seed is not None else random.random()*99)
def tube(points,r,mat,res=16,taper=None,cyclic=False):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=8;c.resolution_u=res;c.use_fill_caps=True
    s=c.splines.new('NURBS');s.points.add(len(points)-1)
    for i,p in enumerate(points):
        s.points[i].co=(*p[:3],1);s.points[i].radius=(taper(i/(len(points)-1)) if taper else 1)
    s.use_endpoint_u=not cyclic;s.use_cyclic_u=cyclic;s.order_u=4
    o=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(o);c.materials.append(mat);return o
def cone(loc,r1,r2,h,mat,rot=(0,0,0),disp=.04,bev=.0,seg=40):
    bpy.ops.mesh.primitive_cone_add(vertices=seg,radius1=r1,radius2=r2,depth=h,location=loc,rotation=rot);o=bpy.context.object
    if bev:
        md=o.modifiers.new('b','BEVEL');md.width=bev;md.segments=4
    return finish(o,mat,smooth=True)
def torus(loc,R,r,mat,rot=(0,0,0),scale=(1,1,1),disp=.03):
    bpy.ops.mesh.primitive_torus_add(location=loc,rotation=rot,major_radius=R,minor_radius=r,major_segments=64,minor_segments=24);o=bpy.context.object;o.scale=scale
    return finish(o,mat,disp=disp*r*3,seed=random.random()*50)
def light(kind,loc,target,power,color='#ffffff',size=3,angle=.1):
    d=bpy.data.lights.new('l',kind);d.energy=power;d.color=lin(color)
    if kind=='AREA':d.size=size
    if kind=='SUN':d.angle=angle
    o=bpy.data.objects.new('l',d);bpy.context.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def camera(loc,target,lens=50,ortho=None):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();c.lens=lens
    if ortho:c.type='ORTHO';c.ortho_scale=ortho
    bpy.context.scene.camera=o;return o
def render(path):
    s=bpy.context.scene;s.render.filepath=path;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA' if s.render.film_transparent else 'RGB'
    bpy.ops.render.render(write_still=True)
