# 用法: blender -b -t 4 -P 场景.py -- <场景> <输出前缀> <宽> <高> <采样> <角度,角度,...>
import bpy, sys, math, random, os
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]
scene_name,out,RX,RY,SPP=a[0],a[1],int(a[2]),int(a[3]),int(a[4])
angs=[x for x in a[5].split(',')]
HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP
S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'
S.cycles.max_bounces=5; S.cycles.use_adaptive_sampling=True
S.cycles.sample_clamp_indirect=4
S.render.threads_mode='FIXED'; S.render.threads=4
S.render.resolution_x=RX; S.render.resolution_y=RY
S.render.image_settings.file_format='PNG'
S.view_settings.view_transform='Khronos PBR Neutral' if True else 'Standard'
S.render.use_persistent_data=True
S.view_settings.exposure=.32
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(name,col,rough=.6,bump=0,scale=30,spec=.4):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=n['Principled BSDF']; b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough
    b.inputs['Specular IOR Level'].default_value=spec
    if bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=6
        g=n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'],t.inputs['Vector'])
        u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.02
        l.new(t.outputs['Fac'],u.inputs['Height']); l.new(u.outputs['Normal'],b.inputs['Normal'])
    return m
def emit(name,col,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; n.clear()
    e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=lin(col); e.inputs[1].default_value=s
    o=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0],o.inputs[0]); return m
def box(x0,x1,y0,y1,z0,z1,m,bev=0,parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object
    o.scale=(x1-x0,y1-y0,z1-z0); o.location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
        bpy.ops.object.shade_smooth(); b.harden_normals=True
    o.data.materials.append(m)
    if parent: o.parent=parent
    return o
def terrazzo():
    m=mat('floor','#d9d3c6',.28); n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    g=n.new('ShaderNodeNewGeometry'); prev=None
    base=n.new('ShaderNodeRGB'); base.outputs[0].default_value=lin('#dcd7cb'); prev=base.outputs[0]
    for sc,th,cols in ((55,.24,('#b9b3a6','#9db0a2','#c9a896','#efece4')),(120,.26,('#c3bcae','#8fa396','#d3b6a5','#f3f0e8'))):
        v=n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=sc; l.new(g.outputs['Position'],v.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'
        els=r.color_ramp.elements; els[0].color=lin(cols[0]); els[1].position=.3; els[1].color=lin(cols[1])
        for p,c in ((.55,cols[2]),(.75,cols[3])): e=els.new(p); e.color=lin(c)
        sx=n.new('ShaderNodeSeparateColor'); l.new(v.outputs['Color'],sx.inputs[0]); l.new(sx.outputs[0],r.inputs[0])
        c=n.new('ShaderNodeMath'); c.operation='LESS_THAN'; c.inputs[1].default_value=th; l.new(v.outputs['Distance'],c.inputs[0])
        k=n.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=.8; l.new(c.outputs[0],k.inputs[0])
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; l.new(k.outputs[0],x.inputs[0]); l.new(prev,x.inputs[6]); l.new(r.outputs[0],x.inputs[7]); prev=x.outputs[2]
    l.new(prev,b.inputs['Base Color']); return m
FLOOR=terrazzo()
LIME=mat('lime','#eef0ea',.95,.25,9,.1)
GREEN=mat('dado','#5f9f88',.42,.12,7,.5)
LINE=mat('line','#2f6b58',.5)
FRAME=mat('frame','#f2efe6',.45)
BRASS=mat('brass','#c79a4b',.25); BRASS.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=1
RED=('#c2412c','#fbe9cf'); BLUE=('#2f6f8f','#eaf3ee')
def doormat(col,txt=None,key=None):
    m=mat('door'+col+(key or ''),col,.36,.05,14,.5)
    if key:
        n=m.node_tree.nodes; l=m.node_tree.links
        i=n.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{HERE}/渲染/字_{key}.png'); i.image.colorspace_settings.name='Non-Color'
        uv=n.new('ShaderNodeUVMap'); l.new(uv.outputs[0],i.inputs[0])
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=lin(col); x.inputs[7].default_value=lin(txt)
        l.new(i.outputs[0],x.inputs[0]); l.new(x.outputs[2],n['Principled BSDF'].inputs['Base Color'])
    return m
def door(cx,w,h,hinge,cols,key=None):
    """返回铰链空物体；hinge=+1 铰链在右，-1 在左；朝观众(-y)打开"""
    m=doormat(cols[0]); hx=cx+hinge*w/2
    e=bpy.data.objects.new('hinge',None); bpy.context.collection.objects.link(e); e.location=(hx,-.01,0)
    s=-hinge; g=.006
    def B(x0,x1,y0,y1,z0,z1,mm,bev=.004):
        X=sorted((s*x0,s*x1)); return box(X[0],X[1],y0,y1,z0,z1,mm,bev,e)
    t=.045
    B(g,w-g,0,t,.034,h-g,m)
    if key:
        # 门面：一整块漆板写字，四边收一道细框
        mm=doormat(cols[0],cols[1],key)
        X=sorted((s*.02,s*(w-.02)))
        me=bpy.data.meshes.new('face'); me.from_pydata([(X[0],-.002,.06),(X[1],-.002,.06),(X[1],-.002,h-.05),(X[0],-.002,h-.05)],[],[(0,1,2,3)])
        u=me.uv_layers.new(); asp=(X[1]-X[0])/(h-.11); k=(1000/2200)/asp
        for i,(uu,vv) in enumerate(((0,0),(1,0),(1,1),(0,1))): u.data[i].uv=((uu-.5)*1+.5,(vv-.5)*k+.5) if k<=1 else ((uu-.5)/k+.5,vv)
        f=bpy.data.objects.new('face',me); f.data.materials.append(mm); f.parent=e; bpy.context.collection.objects.link(f)
        fr=.035
        B(.0+g,fr,-.012,0,.034,h-g,m); B(w-fr,w-g,-.012,0,.034,h-g,m); B(fr,w-fr,-.012,0,.034,.09,m); B(fr,w-fr,-.012,0,h-.06,h-g,m)
    else:
        for y0,y1 in ((-.014,0),(t,t+.014)):
            fr=.11
            B(g,fr,y0,y1,.034,h-g,m); B(w-fr,w-g,y0,y1,.034,h-g,m)
            for z0,z1 in ((.034,.2),(.86,1.0),(h-.13,h-g)): B(fr,w-fr,y0,y1,z0,z1,m)
            for z0,z1 in ((.27,.79),(1.07,h-.2)): B(fr+.06,w-fr-.06,y0,y1,z0,z1,m,.012)
    for yy in (-.05,t+.05):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.034,segments=32,ring_count=16); k=bpy.context.object; bpy.ops.object.shade_smooth()
        k.location=(s*(w-.06),yy,1.0); k.data.materials.append(BRASS); k.parent=e
        bpy.ops.mesh.primitive_cylinder_add(radius=.012,depth=.05); c=bpy.context.object; c.rotation_euler=(math.pi/2,0,0); c.location=(s*(w-.06),yy/2+.01,1.0); c.data.materials.append(BRASS); c.parent=e
    return e,hinge
def wall(holes,h,X=9,top=5):
    t=.26; xs=[-X]
    for cx,w in holes: xs+= [cx-w/2,cx+w/2]
    xs.append(X); dz=1.12
    for i in range(0,len(xs),2):
        box(xs[i],xs[i+1],0,t,0,dz,GREEN); box(xs[i],xs[i+1],0,t,dz,top,LIME)
        box(xs[i],xs[i+1],-.003,0,dz,dz+.034,LINE)
        box(xs[i],xs[i+1],-.012,0,0,.10,LINE,.004)
    for cx,w in holes:
        box(cx-w/2,cx+w/2,0,t,h,top,LIME)
        c=.075
        for x0,x1 in ((cx-w/2-c,cx-w/2),(cx+w/2,cx+w/2+c)): box(x0,x1,-.03,.02,0,h+c,FRAME,.006)
        box(cx-w/2,cx+w/2,-.03,.02,h,h+c,FRAME,.006)
        box(cx-w/2,cx-w/2+.004,0,t,0,h,FRAME); box(cx+w/2-.004,cx+w/2,0,t,0,h,FRAME)
def plane(x0,x1,y0,y1,z,m):
    me=bpy.data.meshes.new('p'); me.from_pydata([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[],[(0,1,2,3)])
    o=bpy.data.objects.new('p',me); o.data.materials.append(m); bpy.context.collection.objects.link(o); return o
def leaves(center,n,spread,seed,size=.16):
    random.seed(seed); m=mat('leaf','#5b8a4a',.6)
    vs=[];fs=[]
    for i in range(n):
        c=Vector(center)+Vector([random.gauss(0,s) for s in spread])
        d=Vector((random.uniform(-1,1),random.uniform(-.5,.5),random.uniform(-1.2,.1))).normalized(); u=d.cross(Vector((random.uniform(-1,1),1,.3))).normalized()
        L=size*random.uniform(.7,1.5); W=L*.2; k=len(vs)
        P=[(0,0),(.25,.8),(.55,1),(.8,.6),(1,0),(.8,-.6),(.55,-1),(.25,-.8)]
        vs+=[tuple(c+d*(p*L)+u*(q*W)) for p,q in P]; fs.append(tuple(range(k,k+8)))
    me=bpy.data.meshes.new('lv'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('lv',me); o.data.materials.append(m); bpy.context.collection.objects.link(o); o.visible_camera=False
def sun(direction,strength,col,ang=.9):
    L=bpy.data.lights.new('sun','SUN'); L.energy=strength; L.angle=math.radians(ang); L.color=lin(col)[:3]
    o=bpy.data.objects.new('sun',L); o.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o)
def area(loc,to,sx,sy,e,col):
    L=bpy.data.lights.new('a','AREA'); L.shape='RECTANGLE'; L.size=sx; L.size_y=sy; L.energy=e; L.color=lin(col)[:3]
    o=bpy.data.objects.new('a',L); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); o.visible_camera=False; o.visible_glossy=False
def world(col,s):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=lin(col); b.inputs[1].default_value=s
def cam_front(D,eye,W,xc,ztop):
    """正对墙的相机：墙面处画幅宽 W 米，中心 xc，上沿高 ztop；竖线保持竖直"""
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); S.camera=o
    H=W*RY/RX; c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*D/W
    o.location=(xc,-D,eye); o.rotation_euler=(math.pi/2,0,0); c.shift_y=(ztop-H/2-eye)/W
def render(name):
    S.render.filepath=f'{HERE}/渲染/{name}.png'; bpy.ops.render.render(write_still=True); print('OK',name)

if scene_name in('mj','ask','mjw','askw'):
    wide=scene_name.endswith('w'); ask=scene_name.startswith('ask')
    w,h=1.0,2.15; cx=0
    wall([(cx,w)],h); plane(-9,9,-9,.3,0,FLOOR); plane(-9,9,.3,9,-.02,mat('yard','#cfc7b4',.9))
    e=door(cx,w,h,1,BLUE if ask else RED)
    sk=plane(-6,6,-3,3,0,emit('sky','#fff0cf' if not ask else '#fff1d8',3.2)); sk.rotation_euler=(math.pi/2,0,0); sk.location=(0,4.5,2.4)
    sk.visible_shadow=False; sk.visible_diffuse=False
    area((0,.55,1.3),(0,-3,.2),1.0,2.0,14,'#ffe2b0')
    leaves((.75,1.7,2.5),26,(.35,.2,.28),5)
    sun((-.62,-1,-.62),7.5 if not ask else 6,'#ffd79a',1.2)
    world('#f0f1ec' if not ask else '#dbe6ea',.98 if not ask else .8)
    if wide: cam_front(5.6,1.6,7.4,-1.15,2.95)
    else: cam_front(4.5,1.7,2.44,-.53,2.94)
    for t in angs:
        e[0].rotation_euler=(0,0,e[1]*math.radians(float(t))); render(f'{out}_{int(float(t)):03d}')
elif scene_name in('home','homew'):
    wide=scene_name.endswith('w')
    w,h=.98,2.3; X=.62 if not wide else .75
    wall([(-X,w),(X,w)],h); plane(-9,9,-9,.3,0,FLOOR); plane(-9,9,.3,9,-.02,mat('yard','#cfc7b4',.9))
    L=door(-X,w,h,-1,RED,'mj'); R=door(X,w,h,1,BLUE,'ask')
    sk=plane(-6,6,-3,3,0,emit('sky','#fff0cf',3.2)); sk.rotation_euler=(math.pi/2,0,0); sk.location=(0,4.5,2.4); sk.visible_shadow=False; sk.visible_diffuse=False
    for x in(-X,X): area((x,.55,1.3),(x,-3,.2),1.0,2.0,12,'#ffe2b0')
    leaves((0,1.7,3.1),24,(1.0,.2,.22),8)
    sun((-.12,-1,-.62),8,'#ffd79a',1.2); world('#f0f1ec',.98)
    if wide: cam_front(5.6,1.6,7.0,0,3.35)
    else: cam_front(4.5,1.7,2.52,0,3.95)
    for t in angs:   # 形如 25:25
        l,r=t.split(':'); L[0].rotation_euler=(0,0,-math.radians(float(l))); R[0].rotation_euler=(0,0,math.radians(float(r)))
        render(f'{out}_{l}_{r}')
elif scene_name=='table':
    plane(-9,9,-9,9,0,FLOOR)
    WOOD=mat('wood','#9a6238',.45,.05,10); FELT=mat('felt','#3f8a6f',.95,.1,200,.1); BACK=mat('tb','#2f8f6a',.3); IV=mat('iv','#f6f1e2',.3)
    root=bpy.data.objects.new('r',None); bpy.context.collection.objects.link(root); TH=math.radians(float(angs[0])); root.rotation_euler=(0,0,TH)   # 人坐哪边：0 南，45 东南，90 东，135 东北，180 北；西边三个用左右翻
    T=.45; H=.76
    box(-T,T,-T,T,H-.05,H,WOOD,.015,root); box(-T+.05,T-.05,-T+.05,T-.05,H-.01,H+.004,FELT,.002,root)
    for x in(-1,1):
        for y in(-1,1): box(x*(T-.06)-.025,x*(T-.06)+.025,y*(T-.06)-.025,y*(T-.06)+.025,0,H-.04,WOOD,.006,root)
    # 四边牌墙
    tw,td,th=.034,.046,.026
    for q in range(4):
        g=bpy.data.objects.new('g',None); bpy.context.collection.objects.link(g); g.parent=root; g.rotation_euler=(0,0,q*math.pi/2)
        for i in range(13):
            x=(i-6)*(tw+.0012); y=-.23
            for z in(0,1): 
                box(x-tw/2,x+tw/2,y-td/2,y+td/2,H+.004+z*th,H+.004+z*th+th*.6,IV,.003,g); box(x-tw/2,x+tw/2,y-td/2,y+td/2,H+.004+z*th+th*.6,H+.004+(z+1)*th,BACK,.003,g)
    # 四张方凳
    for q in range(4):
        g=bpy.data.objects.new('g',None); bpy.context.collection.objects.link(g); g.parent=root; g.rotation_euler=(0,0,q*math.pi/2)
        c=-.80; b=.17; box(-b,b,c-b,c+b,.42,.46,WOOD,.012,g)
        for x in(-1,1):
            for y in(-1,1): box(x*.13-.018,x*.13+.018,c+y*.13-.018,c+y*.13+.018,0,.43,WOOD,.005,g)
    # 人。局部坐标里脸朝 +y
    NAVY=mat('navy','#1d2b45',.85,.1,60,.2); SKIN=mat('skin','#e3b48e',.6); HAIR=mat('hair','#1b1a1a',.5); PANT=mat('pant','#33363b',.8)
    def ell(x,y,z,rx,ry,rz,m,rot=0):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24); o=bpy.context.object; o.scale=(rx,ry,rz); o.location=(x,y,z); o.rotation_euler=(rot,0,0); bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.parent=root; return o
    def tube(pts,r,m):
        c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=3; s.resolution_u=16
        for p,q in zip(s.points,pts): p.co=(*q,1)
        o=bpy.data.objects.new('t',c); o.data.materials.append(m); o.parent=root; bpy.context.collection.objects.link(o)
        for q in(pts[0],pts[-1]): ell(*q,r,r,r,m)
    cy=-.80
    ell(0,cy,.70,.175,.125,.27,NAVY,-.1); ell(0,cy+.02,.87,.20,.10,.10,NAVY)
    ell(0,cy+.035,1.02,.05,.05,.07,SKIN); ell(0,cy+.055,1.15,.092,.105,.118,SKIN); ell(0,cy+.03,1.175,.102,.108,.112,HAIR)
    if TH>1.6:   # 脸朝着看的人时补上眼睛、眉毛
        for s in(-1,1): ell(s*.036,cy+.153,1.142,.011,.008,.013,HAIR); ell(s*.038,cy+.150,1.172,.021,.008,.005,HAIR)
    for s in(-1,1):
        tube([(s*.18,cy+.03,.88),(s*.27,cy+.06,.72),(s*.20,cy+.33,.80),(s*.13,cy+.44,.82)],.047,NAVY); ell(s*.12,cy+.475,.82,.036,.05,.026,SKIN)
        ell(s*.095,cy+.16,.52,.078,.22,.07,PANT); tube([(s*.10,cy+.33,.50),(s*.10,cy+.35,.25),(s*.10,cy+.34,.05)],.05,PANT); ell(s*.10,cy+.39,.035,.05,.09,.035,HAIR)
    # 门形的光：从背后照向脸朝的那边
    d=Vector((-math.sin(TH),math.cos(TH),-1.25/math.sqrt(2))).normalized()
    BL=mat('blk','#000000',1)
    # 遮光板带一个门形洞，放在东南上方
    B=bpy.data.objects.new('B',None); bpy.context.collection.objects.link(B); B.rotation_euler=(0,0,TH)
    y=-2.6; hw=.36; k=1.25/math.sqrt(2)   # 局部沿 +y 每走 1 米下降 k
    z_lo=k*(2.6-1.35); z_hi=k*(2.6+.12)+.62
    for o in (box(-20,-hw,y-.05,y,-1,8,BL,0,B),box(hw,20,y-.05,y,-1,8,BL,0,B),box(-hw,hw,y-.05,y,z_hi,8,BL,0,B),box(-hw,hw,y-.05,y,-1,z_lo,BL,0,B)): o.visible_camera=False; o.visible_diffuse=False; o.visible_glossy=False
    sun(d,8,'#ffd79a',1.0); world('#f0f1ec',.95)
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); S.camera=o
    c.sensor_fit='HORIZONTAL'; c.lens=70
    if TH>3: c.shift_y=.1   # 坐北边时头顶离上沿太近，画面往下挪一点
    el=math.radians(56); R=4.9 if RX/RY<1.2 else 7; tgt=Vector((.1,-.05,.35)); o.location=tgt+Vector((0,-math.cos(el),math.sin(el)))*R
    o.rotation_euler=(tgt-o.location).to_track_quat('-Z','Y').to_euler()
    from bpy_extras.object_utils import world_to_camera_view as V
    bpy.context.view_layer.update()
    for nm,q in (('桌心',(0,0,.78)),('桌前沿',(0,.45,.78)),('凳',(0,-.80,.45)),('头',(0,-.76,1.15))):
        v=V(S,o,root.matrix_world@Vector(q)); print('OK',out,nm,round(v.x*390),round((1-v.y)*430))
    render(out)
