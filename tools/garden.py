#!/usr/bin/env python3
"""Castle garden plants for the Kronenring (reference 02): reads the CC0 "Ultimate Stylized Nature" models by Quaternius (FBX),
splits each into bark / leaves, makes a lighter bark for the far step, and writes
  garden.glb         meshes g_<plant>_bark0 / _bark1 / _leaf  (y up, base at the origin, no materials)
  garden_atlas.webp  1024x1024 RGBA: leaf cut-outs (white, tinted in the game), fir twig, blossoms and plant leaves
  garden_bark.jpg    256x256 bark relief, grey around 1.0 (tinted per tree in the game)
usage: python3 tools/garden.py <folder with the pack's FBX + textures> <out folder>
Leaf UVs are moved into their atlas tile here; bark keeps its tiling UVs."""
import bpy,sys,os,json,numpy as np
from PIL import Image
SRC,OUT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True)
# plant: (file, bark triangles step 0, bark triangles step 1, depth stretch)
PLANTS={'hero':('NormalTree_4',3200,900,1.3),'oakb':('NormalTree_1',1800,650,1.3),'oaks':('NormalTree_5',800,340,1.2),'maple':('MapleTree_4',560,280,1.15),
        'fir':('PineTree_2',700,300,1),'firb':('PineTree_1',640,280,1),
        'bush':('Bush',0,0,1),'bushl':('Bush_Large',0,0,1),'bushf':('Bush_Flowers',0,0,1),'fern':('Plant_1',0,0,1),'leafy':('Plant_2',0,0,1),'plantf':('Plant_Flowers',0,0,1),
        'grass':('Grass_Large',0,0,1),'flow':('Flower_1_Clump',0,0,1),'flowb':('Flower_2_Clump',0,0,1)}
# atlas tiles (x, y, size) in a 1024 picture; material name -> tile
TILE={'NormalTree_Leaves':(0,0,512),'Bush_Leaves':(0,0,512),'BirchTree_Leaves':(0,0,512),'PineTree_Leaves':(512,0,512),'Flowers':(0,512,512),'MapleTree_Leaves':(512,512,256)}
WHITE=(832,576,64)   # opaque white: bark and grass blades point here
def dilate(a,n=24):
    """spread the colour of opaque pixels into the transparent ones so mip levels never pull in white or black"""
    rgb=a[:,:,:3].astype(np.float32);m=(a[:,:,3]>40).astype(np.float32)
    for _ in range(n):
        s=np.zeros_like(rgb);c=np.zeros_like(m)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            s+=np.roll(rgb*m[:,:,None],(dy,dx),(0,1));c+=np.roll(m,(dy,dx),(0,1))
        new=(m==0)&(c>0);rgb[new]=s[new]/c[new][:,None];m[new]=1
    if (m==0).any(): rgb[m==0]=rgb[m>0].mean(0)
    o=a.copy();o[:,:,:3]=np.clip(rgb,0,255).astype(np.uint8);return o
def atlas():
    A=np.zeros((1024,1024,4),np.uint8);A[:,:,:3]=255
    def put(name,tile,white=False):
        x,y,s=tile;im=np.array(Image.open(os.path.join(SRC,name)).convert('RGBA').resize((s,s),Image.LANCZOS))
        if white: im[:,:,:3]=255
        else: im=dilate(im)
        A[y:y+s,x:x+s]=im
    put('NormalTree_Leaves.png',TILE['NormalTree_Leaves'],True);put('PineTree_Leaves.png',TILE['PineTree_Leaves']);put('Flowers.png',TILE['Flowers']);put('MapleTree_Leaves.png',TILE['MapleTree_Leaves'],True)
    x,y,s=WHITE;A[y-16:y+s+16,x-16:x+s+16]=255
    Image.fromarray(A).save(os.path.join(OUT,'garden_atlas.webp'),quality=92,method=6,exact=True)
    b=np.array(Image.open(os.path.join(SRC,'NormalTree_Bark.jpg')).convert('L').resize((256,256),Image.LANCZOS)).astype(np.float32)
    b=np.clip((b/b.mean()-1)*1.9+1,.35,1.6)*150   # stronger relief, mean 150 (the game multiplies by 255/150)
    Image.fromarray(np.clip(b,0,255).astype(np.uint8)).save(os.path.join(OUT,'garden_bark.jpg'),quality=88)
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def decimate(o,n):
    t=tris(o)
    if n and t>n:
        m=o.modifiers.new('d','DECIMATE');m.ratio=n/t;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='d')
def dup(o,name):
    c=o.copy();c.data=o.data.copy();c.name=name;bpy.context.scene.collection.objects.link(c);return c
bpy.ops.wm.read_factory_settings(use_empty=True)
atlas();keep=[];INFO={}
for key,(f,n0,n1,deep) in PLANTS.items():
    before=set(bpy.data.objects);bpy.ops.import_scene.fbx(filepath=os.path.join(SRC,f+'.fbx'))
    o=[x for x in bpy.data.objects if x not in before and x.type=='MESH'][0]
    for x in [x for x in bpy.data.objects if x not in before and x is not o]: bpy.data.objects.remove(x,do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    me=o.data
    if not me.uv_layers: me.uv_layers.new(name='UVMap')
    # base at the origin: the lowest ring of the trunk (or the plant's footprint) sits at z = 0
    co=np.array([v.co[:] for v in me.vertices]);z0=co[:,2].min();low=co[co[:,2]<z0+.12*max(.3,co[:,2].max()-z0)];cx,cy=low[:,0].mean(),low[:,1].mean()
    for v in me.vertices: v.co.x-=cx;v.co.y=(v.co.y-cy)*deep;v.co.z-=z0
    # leaf UVs into their tile, bark keeps its own; glTF addresses the atlas with v from the top (the exporter flips v)
    uv=me.uv_layers.active.data;names=[m.name.split('.')[0] if m else '' for m in me.materials]
    for p in me.polygons:
        nm=names[p.material_index] if names else ''
        if 'Bark' in nm: continue
        tx,ty,ts=TILE.get(nm,WHITE) if nm in TILE else WHITE
        for li in p.loop_indices:
            u,v=uv[li].uv
            if nm in TILE: u=min(1,max(0,u));v=min(1,max(0,v))
            else: u=v=.5
            uv[li].uv=((tx+u*ts)/1024,1-(ty+(1-v)*ts)/1024)
    # split bark / leaves
    bark_i=[i for i,n in enumerate(names) if 'Bark' in n]
    parts={}
    if bark_i and len(names)>1:
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
        for p in me.polygons: p.select=p.material_index in bark_i
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.separate(type='SELECTED');bpy.ops.object.mode_set(mode='OBJECT')
        new=[x for x in bpy.context.selected_objects if x is not o][0]
        parts['bark0']=new;parts['leaf']=o
    else: parts['leaf']=o
    for k,p in parts.items(): p.data.materials.clear();p.name='g_%s_%s'%(key,k)
    if 'bark0' in parts:
        b0=parts['bark0'];full=tris(b0);b1=dup(b0,'g_%s_bark1'%key);decimate(b0,n0);decimate(b1,n1);parts['bark1']=b1
    co=np.array([v.co[:] for p in parts.values() for v in p.data.vertices])
    INFO[key]={'file':f,'size':[round(float(co[:,0].max()-co[:,0].min()),2),round(float(co[:,2].max()),2),round(float(co[:,1].max()-co[:,1].min()),2)],**{k:tris(p) for k,p in parts.items()}}
    print('PLANT',key,json.dumps(INFO[key]));keep+=list(parts.values())
bpy.ops.object.select_all(action='DESELECT')
for o in keep: o.select_set(True)
bpy.context.view_layer.objects.active=keep[0]
raw=os.path.join(OUT,'garden_raw.glb')
bpy.ops.export_scene.gltf(filepath=raw,use_selection=True,export_format='GLB',export_apply=True,export_yup=True,export_normals=True,export_tangents=False,export_animations=False,export_materials='NONE',export_texcoords=True)
# ---- slim copy: positions as 16 bit (KHR_mesh_quantization, the node carries scale and offset), normals 8 bit, atlas UVs 16 bit; bark UVs stay float (they tile)
import struct
def slim(src,dst):
    b=open(src,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bn=b[20+n+8:]
    CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype(CT[a['componentType']]);nc=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',dt.itemsize*nc)
        raw=np.frombuffer(bn,np.uint8,st*(a['count']-1)+dt.itemsize*nc,o)
        return np.stack([np.frombuffer(raw[k*st:k*st+dt.itemsize*nc].tobytes(),dt) for k in range(a['count'])]) if st!=dt.itemsize*nc else np.frombuffer(raw.tobytes(),dt).reshape(a['count'],nc)
    out=bytearray();views=[];accs=[];meshes=[];nodes=[]
    def view(data,stride=None,target=34962):
        while len(out)%4: out.append(0)
        v={'buffer':0,'byteOffset':len(out),'byteLength':len(data),'target':target}
        if stride: v['byteStride']=stride
        out.extend(data);views.append(v);return len(views)-1
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        pr=j['meshes'][nd['mesh']]['primitives'][0];P=acc(pr['attributes']['POSITION']).astype(np.float64);Nn=acc(pr['attributes']['NORMAL']).astype(np.float64);U=acc(pr['attributes']['TEXCOORD_0']).astype(np.float64);I=acc(pr['indices']).reshape(-1).astype(np.int64)
        lo,hi=P.min(0),P.max(0);c=(lo+hi)/2;h=np.maximum((hi-lo)/2,1e-6);q=np.round((P-c)/h*32767).astype(np.int16)
        nq=np.round(Nn/np.maximum(np.linalg.norm(Nn,axis=1,keepdims=True),1e-9)*127).astype(np.int8);bark='bark' in nd['name']
        uq=U.astype(np.float32) if bark else np.round(np.clip(U,0,1)*65535).astype(np.uint16)
        # weld vertices that became identical
        key=np.concatenate([q.view(np.uint16).astype(np.int64),nq.astype(np.int64)+128,np.round(U*4096).astype(np.int64) if bark else uq.astype(np.int64)],1)
        _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);order=np.argsort(first);rank=np.empty_like(order);rank[order]=np.arange(len(order));sel=first[order]
        q,nq,uq,I=q[sel],nq[sel],uq[sel],rank[inv[I]]
        nv=len(q);pb=np.zeros((nv,4),np.int16);pb[:,:3]=q;nb=np.zeros((nv,4),np.int8);nb[:,:3]=nq
        a0=len(accs)
        accs.append({'bufferView':view(pb.tobytes(),8),'componentType':5122,'normalized':True,'count':nv,'type':'VEC3','min':[int(x) for x in q.min(0)],'max':[int(x) for x in q.max(0)]})
        accs.append({'bufferView':view(nb.tobytes(),4),'componentType':5120,'normalized':True,'count':nv,'type':'VEC3'})
        accs.append({'bufferView':view(uq.tobytes(),8 if bark else 4),'componentType':5126 if bark else 5123,'count':nv,'type':'VEC2',**({} if bark else {'normalized':True})})
        it=np.uint16 if nv<65536 else np.uint32;accs.append({'bufferView':view(I.astype(it).tobytes(),None,34963),'componentType':5123 if nv<65536 else 5125,'count':len(I),'type':'SCALAR'})
        meshes.append({'name':nd['name'],'primitives':[{'attributes':{'POSITION':a0,'NORMAL':a0+1,'TEXCOORD_0':a0+2},'indices':a0+3}]})
        nodes.append({'name':nd['name'],'mesh':len(meshes)-1,'translation':[float(x) for x in c],'scale':[float(x) for x in h]})
    while len(out)%4: out.append(0)
    g={'asset':{'version':'2.0','generator':'turbo-arena tools/garden.py'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(out)}]}
    js=json.dumps(g,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
    open(dst,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(out))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(out))+b'BIN\0'+bytes(out))
slim(raw,os.path.join(OUT,'garden.glb'));os.remove(raw)
json.dump(INFO,open(os.path.join(OUT,'garden.json'),'w'),indent=1)
print('done',os.path.getsize(os.path.join(OUT,'garden.glb')),os.path.getsize(os.path.join(OUT,'garden_atlas.webp')),os.path.getsize(os.path.join(OUT,'garden_bark.jpg')))
