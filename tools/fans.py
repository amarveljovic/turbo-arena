# v18 spectators: builds the eight fan figures of the stands from the Meshy originals (assets/models/map/src/fan_*_m.glb).
#   pip install bpy pillow numpy;  python3 tools/fans.py <inDir> <outDir>
# Per figure: unit height, two detail steps (about 1200 and 380 triangles) with a fresh UV layout, the colour of the original
# baked into a 512 px tile, per-vertex animation weights (arms, tail/wings/antennae) and a small front picture for the far step.
# Output: fans.glb (16 meshes, attribute _AW = [arm weight signed by side, secondary weight, 0]), fans_atlas.png
# (2048x1536: 8 colour tiles, 8 far pictures, room for the flag and the scarf) and fans.json (shoulders, hands, counts).
import bpy, sys, os, json, math, numpy as np
from mathutils import Vector
IN=sys.argv[1] if len(sys.argv)>1 else '/tmp/fans/in'; OUT=sys.argv[2] if len(sys.argv)>2 else '/tmp/fans/out'
ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None
os.makedirs(OUT,exist_ok=True)
# figure space while working: Blender (x right, y back, z up), the figure looks along -y, height 1.
# S = shoulder, H = hand (front view x, z; depth y found on the mesh), r = arm radius; sec = secondary parts [kind, test, anchor, length]
FIG={
 'fox':    dict(vox=.011,n0=1300,n1=420,S=(.105,.50),H=(.335,.335),r=.075,sec=[('box',dict(ymin=.05,zmax=.34,xmin=.0),(.03,.08,.22),.3)]),
 'frog':   dict(n0=1100,n1=360,S=(.135,.46),H=(.32,.26),r=.07,sec=[]),
 'robot':  dict(n0=1300,n1=420,S=(.16,.39),H=(.275,.19),r=.07,sec=[('box',dict(zmin=.88),(0,0,.88),.12)]),
 'moth':   dict(n0=1300,n1=420,S=None,H=None,r=.0,sec=[('box',dict(ymin=.02,axmin=.15),(0,.1,.42),.32),('box',dict(zmin=.84),(0,0,.84),.16)]),
 'human':  dict(n0=1200,n1=380,S=(.105,.655),H=(.245,.36),r=.05,sec=[]),
 'plant':  dict(n0=1200,n1=380,S=(.21,.285),H=(.418,.185),r=.075,sec=[('box',dict(zmin=.70),(0,0,.70),.3)]),
 'raccoon':dict(n0=1300,n1=420,S=(.15,.445),H=(.36,.325),r=.07,sec=[('box',dict(ymin=.08,xmax=-.02,zmin=.06,zmax=.56),(-.05,.1,.2),.38)]),
 'alien':  dict(n0=1100,n1=360,S=(.115,.42),H=(.28,.195),r=.065,sec=[('box',dict(zmin=.9),(0,0,.9),.1)]),
}
NAMES=list(FIG)
def clear(): bpy.ops.wm.read_factory_settings(use_empty=True)
def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def load(fp):
    before=set(bpy.context.scene.objects); bpy.ops.import_scene.gltf(filepath=fp,merge_vertices=True)
    o=[x for x in bpy.context.scene.objects if x not in before and x.type=='MESH'][0]; only(o)
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    for x in list(bpy.context.scene.objects):
        if x not in before and x is not o: bpy.data.objects.remove(x,do_unlink=True)
    o.data.validate(); return o
def unit(o):
    co=np.array([v.co[:] for v in o.data.vertices]); mn,mx=co.min(0),co.max(0); h=mx[2]-mn[2]
    for v in o.data.vertices: v.co=Vector(((v.co.x-(mn[0]+mx[0])/2)/h,(v.co.y-(mn[1]+mx[1])/2)/h,(v.co.z-mn[2])/h))
    o.data.update()
def dup(o,name):
    d=o.copy(); d.data=o.data.copy(); d.name=name; bpy.context.scene.collection.objects.link(d); return d
def weld(o,d=.0002):
    # the import splits vertices along texture seams: close them again, otherwise the reduction tears the surface open
    only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=d)
    bpy.ops.mesh.dissolve_degenerate(threshold=1e-5); bpy.ops.mesh.delete_loose(); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.shade_smooth()
def islands(o,keep=.04):
    # Meshy leaves hundreds of tiny closed flakes (fur tips, crumbs inside the body): each one costs triangles that can never be
    # reduced below four, so only parts with a real size stay
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); seen=set(); kill=[]; n=0
    for v in bm.verts:
        if v.index in seen: continue
        comp=[]; st=[v]; seen.add(v.index)
        while st:
            x=st.pop(); comp.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y.index not in seen: seen.add(y.index); st.append(y)
        cs=[c.co for c in comp]; d=max(max(c[k] for c in cs)-min(c[k] for c in cs) for k in range(3))
        if d<keep: kill+=comp; n+=1
    bmesh.ops.delete(bm,geom=kill,context='VERTS'); bm.to_mesh(o.data); bm.free(); o.data.update(); return n
def decimate(o,tris):
    only(o); tri=sum(len(p.vertices)-2 for p in o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/tri); m.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier='d')
def unwrap(o):
    only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(74),island_margin=.02); bpy.ops.object.mode_set(mode='OBJECT')
def bake(hi,lo,size=512):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=4; sc.cycles.use_denoising=False
    img=bpy.data.images.new('bake_'+lo.name,size,size,alpha=False); img.generated_color=(0,0,0,1)
    m=bpy.data.materials.new('lo_'+lo.name); m.use_nodes=True; nt=m.node_tree; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img
    bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]; nt.nodes.active=tx; tx.select=True
    lo.data.materials.clear(); lo.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active=lo
    sc.render.bake.use_selected_to_active=True; sc.render.bake.cage_extrusion=.03; sc.render.bake.max_ray_distance=.08; sc.render.bake.margin=10
    sc.render.bake.use_pass_direct=False; sc.render.bake.use_pass_indirect=False; sc.render.bake.use_pass_color=True
    bpy.ops.object.bake(type='DIFFUSE')
    nt.links.new(tx.outputs['Color'],bs.inputs['Base Color'])
    a=np.array(img.pixels[:],dtype=np.float32).reshape(size,size,4); return a,m
def weights(o,cfg):
    me=o.data; n=len(me.vertices); co=np.array([v.co[:] for v in me.vertices]); aw=np.zeros((n,3),np.float32); info={}
    if cfg['S']:
        for side in (1,-1):
            sx,sz=cfg['S'][0]*side,cfg['S'][1]; hx,hz=cfg['H'][0]*side,cfg['H'][1]
            # depth of the arm: the front-most cluster of vertices around the hand in the front view
            near=co[(np.hypot(co[:,0]-hx,co[:,2]-hz)<.06)]
            hy=float(np.percentile(near[:,1],25)) if len(near) else 0.
            nearS=co[(np.hypot(co[:,0]-sx*1.25,co[:,2]-sz)<.07)]; sy=float(np.median(nearS[:,1])) if len(nearS) else hy
            S=np.array([sx,sy,sz]); H=np.array([hx,hy,hz]); d=H-S; L=np.linalg.norm(d); d/=L
            rel=co-S; t=rel@d; perp=np.linalg.norm(rel-np.outer(t,d),axis=1)
            # inside the capsule from the shoulder past the hand; soft start at the shoulder so the joint bends, not tears
            ins=(perp<cfg['r']*(1+.35*np.clip(t/L,0,1)))&(t>-.02)&(t<L+.12)&(co[:,0]*side>abs(sx)*.82)
            w=np.clip((t+.01)/(L*.3),0,1); w=w*w*(3-2*w)
            aw[ins,0]=np.where(np.abs(aw[ins,0])>w[ins],aw[ins,0],w[ins]*side)
            info['S'+('L' if side>0 else 'R')]=[float(S[0]),float(S[2]),float(-S[1])]; info['H'+('L' if side>0 else 'R')]=[float(H[0]),float(H[2]),float(-H[1])]
    for k,(kind,tst,anc,Ln) in enumerate(cfg['sec']):
        m=np.ones(n,bool)
        for key,val in tst.items():
            ax={'x':0,'y':1,'z':2}[key[-4]] if key.startswith('a') else {'x':0,'y':1,'z':2}[key[0]]
            v=np.abs(co[:,ax]) if key.startswith('a') else co[:,ax]
            m&=(v>val) if key.endswith('min') else (v<val)
        m&=(aw[:,0]==0)
        dist=np.linalg.norm(co-np.array(anc),axis=1); w=np.clip(dist/Ln,0,1)
        aw[m,1]=np.maximum(aw[m,1],w[m]*(1 if k==0 else .6))
    at=me.attributes.get('_AW') or me.attributes.new('_AW','FLOAT_VECTOR','POINT')
    at.data.foreach_set('vector',aw.ravel()); return info
def emit(img=None,vcol=None):
    m=bpy.data.materials.new('em'); m.use_nodes=True; nt=m.node_tree
    for nd in list(nt.nodes): nt.nodes.remove(nd)
    out=nt.nodes.new('ShaderNodeOutputMaterial'); em=nt.nodes.new('ShaderNodeEmission')
    if vcol: a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name=vcol; nt.links.new(a.outputs['Vector'],em.inputs['Color'])
    else: tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; nt.links.new(tx.outputs['Color'],em.inputs['Color'])
    nt.links.new(em.outputs['Emission'],out.inputs['Surface']); return m
def shot(objs,fp,res=256,scale=1.04,direction=(0,-1,0),center=(0,0,.5)):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=16; sc.cycles.max_bounces=0; sc.render.film_transparent=True
    sc.render.resolution_x=sc.render.resolution_y=res; sc.render.resolution_percentage=100; sc.view_settings.view_transform='Standard'
    sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=scale; ob=bpy.data.objects.new('c',cam); sc.collection.objects.link(ob)
    d=Vector(direction).normalized(); ob.location=Vector(center)+d*8; ob.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); sc.camera=ob
    hid=[o for o in sc.objects if o.type=='MESH' and o not in objs]
    for o in hid: o.hide_render=True
    for o in objs: o.hide_render=False
    sc.render.filepath=fp; bpy.ops.render.render(write_still=True)
    for o in hid: o.hide_render=False
    bpy.data.objects.remove(ob,do_unlink=True)
from PIL import Image
def dilate(rgba,it=24):
    a=rgba.astype(np.float32); rgb=a[...,:3].copy(); m=a[...,3]>40
    for _ in range(it):
        if m.all(): break
        acc=np.zeros_like(rgb); cnt=np.zeros(m.shape,np.float32)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            sm=np.roll(m,(dy,dx),(0,1)); sr=np.roll(rgb,(dy,dx),(0,1)); acc+=sr*sm[...,None]; cnt+=sm
        new=(~m)&(cnt>0); rgb[new]=acc[new]/cnt[new][:,None]; m|=new
    out=a.copy(); out[...,:3]=rgb; return out.astype(np.uint8)
clear()
AW,AH=2048,1536
apath=os.path.join(OUT,'fans_atlas.png')
atlas=np.array(Image.open(apath).convert('RGBA')) if ONLY and os.path.exists(apath) else np.zeros((AH,AW,4),np.uint8)
ipath=os.path.join(OUT,'fans.json'); INFO=json.load(open(ipath)) if ONLY and os.path.exists(ipath) else {}
keepers=[]
for k,name in enumerate(NAMES):
    cfg=FIG[name]; cx,cy=k%4,k//4
    if ONLY and name not in ONLY: continue
    hi=load(os.path.join(IN,'fan_%s_m.glb'%name)); hi.name='hi_'+name; unit(hi)
    himg=[n.image for n in hi.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image][0]
    lo=dup(hi,'fan_%s_0'%name); weld(lo); nf=islands(lo)
    if cfg.get('vox'):   # a surface full of small tunnels (fur) cannot be reduced: rebuild it as one closed skin first
        only(lo); lo.data.remesh_voxel_size=cfg['vox']; lo.data.remesh_voxel_adaptivity=0; bpy.ops.object.voxel_remesh(); bpy.ops.object.shade_smooth()
    decimate(lo,cfg['n0']); unwrap(lo)
    if nf: print(name,'small loose parts removed:',nf)
    px,mat=bake(hi,lo)
    tile=(np.clip(px[::-1,:,:3],0,1)**(1/2.2)*255).astype(np.uint8)      # linear -> sRGB, top row first
    # unbaked background: the figure's mean colour, so far-away mip levels never pull in black
    cov=px[::-1,:,:3].sum(2)>1e-4; mean=tile[cov].mean(0) if cov.any() else np.array([128,128,128]); tile[~cov]=mean
    atlas[cy*512:(cy+1)*512,cx*512:(cx+1)*512,:3]=tile; atlas[cy*512:(cy+1)*512,cx*512:(cx+1)*512,3]=255
    info=weights(lo,cfg)
    l1=dup(lo,'fan_%s_1'%name); decimate(l1,cfg['n1'])
    if sum(len(p.vertices)-2 for p in l1.data.polygons)>cfg['n1']*1.25: print('WARN step 2 of',name,'did not reach its target')
    # far picture: the original seen from the front
    em=emit(himg); hi.data.materials.clear(); hi.data.materials.append(em)
    sp=os.path.join(OUT,'sprite_%s.png'%name); shot([hi],sp)
    s=dilate(np.array(Image.open(sp).convert('RGBA'))); atlas[1024:1280,k*256:(k+1)*256]=s
    # check pictures: both steps with the baked colour, and the weights
    dbg=emit(bpy.data.images.get('bake_'+lo.name))
    for o in (lo,l1):
        o.data.materials.clear(); o.data.materials.append(dbg)
        shot([o],os.path.join(OUT,'chk_%s.png'%o.name),res=384); shot([o],os.path.join(OUT,'chk_%s_side.png'%o.name),res=384,direction=(1,-.5,.2))
    wm=emit(vcol='_AW'); lo.data.materials.clear(); lo.data.materials.append(wm); shot([lo],os.path.join(OUT,'w_%s.png'%name),res=384)
    wmb=emit(vcol='_AW'); shot([lo],os.path.join(OUT,'w_%s_back.png'%name),res=384,direction=(.6,1,.3))
    # UVs into the atlas (Blender v runs upwards; the atlas is addressed with glTF v from the top)
    for o in (lo,l1):
        uv=o.data.uv_layers.active.data
        for d in uv: u,v=d.uv; d.uv=((cx+u)/4,1-(cy*512+(1-v)*512)/AH)
        o.data.materials.clear()
    info.update(tris0=sum(len(p.vertices)-2 for p in lo.data.polygons),tris1=sum(len(p.vertices)-2 for p in l1.data.polygons),cell=[cx,cy],sprite=[k*256,1024,256,256],spriteSize=1.04)
    INFO[name]=info; print('FAN',name,json.dumps(info))
    bpy.data.objects.remove(hi,do_unlink=True); keepers+=[lo,l1]
Image.fromarray(atlas).save(apath)
json.dump(INFO,open(ipath,'w'),indent=1)
if ONLY and os.path.exists(os.path.join(OUT,'fans.glb')):
    before=set(bpy.context.scene.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(OUT,'fans.glb'))
    for x in [x for x in bpy.context.scene.objects if x not in before]:
        if x.type=='MESH' and x.name.split('.')[0] not in [k.name for k in keepers]:
            x.name=x.name.split('.')[0]; x.data.materials.clear(); keepers.append(x)
        else: bpy.data.objects.remove(x,do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in keepers: o.select_set(True)
bpy.context.view_layer.objects.active=keepers[0]
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'fans.glb'),use_selection=True,export_format='GLB',export_apply=True,export_yup=True,export_normals=True,export_tangents=False,export_animations=False,export_materials='NONE',export_attributes=True,export_texcoords=True)
print('done',os.path.getsize(os.path.join(OUT,'fans.glb')))
