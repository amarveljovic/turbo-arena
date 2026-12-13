#!/usr/bin/env python3
"""AyVe game version from the validated master (master is only read, never changed).
usage: ayve_game.py MASTER.glb OUT.glb
Splits the master mesh into body (no morphs) and face (25 morphs), merges mouth+eyes+lids into one vertex-coloured part,
simplifies with meshoptimizer (morph deltas count as attributes, so the face keeps its shapes), shrinks textures, writes sparse morph targets."""
import json,struct,sys,io,numpy as np
from PIL import Image
import meshoptimizer as mo,ctypes
from meshoptimizer import simplifier as _sm
_f=_sm.lib.meshopt_simplifyWithAttributes
_f.restype=ctypes.c_size_t
_f.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_float,ctypes.c_uint,ctypes.c_void_p]
def meshopt_simplify(dest,idx,pos,A,w,lock,target_idx,err,opt):
    return _f(dest.ctypes.data,idx.ctypes.data,len(idx),pos.ctypes.data,len(pos),pos.strides[0],A.ctypes.data,A.strides[0],w.ctypes.data,len(w),lock.ctypes.data,target_idx,err,opt,None)
src,dst=sys.argv[1],sys.argv[2]
BODY_T=int(sys.argv[3]) if len(sys.argv)>3 else 5600   # triangles kept in the body
EYE_T,LID_T=1700,1200
d=open(src,'rb').read();L=struct.unpack('<I',d[12:16])[0];J=json.loads(d[20:20+L]);BIN=d[20+L+8:]
def acc(i):
    a=J['accessors'][i];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]
    out=np.zeros((a['count'],n),dtype=np.float32 if dt=='<f4' else dt)
    if 'bufferView' in a:
        bv=J['bufferViews'][a['bufferView']];out=np.frombuffer(BIN,dtype=dt,count=a['count']*n,offset=bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],n).copy()
    if 'sparse' in a:
        s=a['sparse'];ib=J['bufferViews'][s['indices']['bufferView']];vb=J['bufferViews'][s['values']['bufferView']]
        it={5125:'<u4',5123:'<u2',5121:'u1'}[s['indices']['componentType']]
        ix=np.frombuffer(BIN,dtype=it,count=s['count'],offset=ib.get('byteOffset',0)+s['indices'].get('byteOffset',0))
        out[ix]=np.frombuffer(BIN,dtype=dt,count=s['count']*n,offset=vb.get('byteOffset',0)+s['values'].get('byteOffset',0)).reshape(s['count'],n)
    return out
names=J['meshes'][0]['extras']['targetNames'];NT=len(names)
P=[]
for p in J['meshes'][0]['primitives']:
    q={k:acc(v) for k,v in p['attributes'].items()};q['idx']=acc(p['indices']).ravel().astype(np.uint32).reshape(-1,3)
    q['t']=np.stack([acc(t['POSITION']) for t in p['targets']]).astype(np.float32)   # NT x V x 3
    P.append(q)
# ---- split prim0 into body / face (face = every triangle touching a vertex any morph moves, plus one ring so the seam is still)
p0=P[0];mv=(np.abs(p0['t']).max(axis=(0,2))>1e-7)
ft=mv[p0['idx']].any(1)
ring=np.zeros(len(mv),bool);ring[np.unique(p0['idx'][ft])]=True
ft=ring[p0["idx"]].any(1)
import os
if os.environ.get("AYNOSPLIT"):ft[:]=True
def sub(q,tri_mask,keep_t):
    idx=q['idx'][tri_mask];used=np.unique(idx);remap=-np.ones(len(q['POSITION']),np.int64);remap[used]=np.arange(len(used))
    o={k:v[used] for k,v in q.items() if k not in('idx','t')};o['idx']=remap[idx].astype(np.uint32)
    o['t']=q['t'][:,used] if keep_t else None;return o
face0=sub(p0,ft,True);body0=sub(p0,~ft,False)
print('face tris',len(face0['idx']),'body tris',len(body0['idx']))
def simp(q,target,lock_border,attr_extra=None,err=.02,uvw=1.0):
    pos=q['POSITION'].astype(np.float32);idx=q['idx'].ravel().astype(np.uint32)
    if target>=len(idx)//3:return q
    at=[q['NORMAL']*.5]
    if 'TEXCOORD_0' in q:at.append(q['TEXCOORD_0']*uvw)
    if attr_extra is not None:at.append(attr_extra)
    A=np.ascontiguousarray(np.concatenate(at,axis=1),dtype=np.float32);w=np.ones(A.shape[1],np.float32)
    dest=np.zeros(len(idx),np.uint32);lock=np.zeros(len(pos),np.uint8)
    n=meshopt_simplify(dest,idx,np.ascontiguousarray(pos),A,w,lock,target*3,err,1 if lock_border else 0)
    ni=dest[:n].reshape(-1,3);used=np.unique(ni);rm=-np.ones(len(pos),np.int64);rm[used]=np.arange(len(used))
    o={k:v[used] for k,v in q.items() if k not in('idx','t') and v is not None};o['idx']=rm[ni].astype(np.uint32)
    o['t']=q['t'][:,used] if q.get('t') is not None else None;return o
body=simp(body0,BODY_T,True,err=.05)
face=face0   # face skin keeps every triangle (morph shapes, hairline, brows)
# ---- parts: mouth + eyes + lids merged, vertex coloured
def reduce_part(q,target):
    dl=q['t'].transpose(1,0,2).reshape(len(q['POSITION']),-1)*30.0   # morph deltas (metres -> ~1) as attributes
    c=q['COLOR_0'].astype(np.float32);c=c/(65535. if c.max()>255 else 255. if c.max()>1 else 1.)
    u,sv,vt=np.linalg.svd(dl,full_matrices=False);dl=np.concatenate([(u[:,:10]*sv[:10]),c[:,:3]*1.5],1).astype(np.float32)   # meshopt takes at most 32 attributes: keep 12 principal components
    return simp(q,target,False,attr_extra=dl,err=.05,uvw=0)
for k in (1,2,3):
    P[k].setdefault('TEXCOORD_0',None)
    if P[k]['TEXCOORD_0'] is None:del P[k]['TEXCOORD_0']
m_,e_,l_=reduce_part(P[1],10**6),reduce_part(P[2],EYE_T),reduce_part(P[3],LID_T)
def tocol(q):
    c=q['COLOR_0'];c=c.astype(np.float32);
    return c
parts=[m_,e_,l_];off=0;pa={'POSITION':[],'NORMAL':[],'COLOR_0':[],'JOINTS_0':[],'WEIGHTS_0':[],'t':[]};ix=[]
for q in parts:
    for k in('POSITION','NORMAL','JOINTS_0','WEIGHTS_0'):pa[k].append(q[k])
    c=q['COLOR_0'];c=(c/65535.0 if c.dtype==np.uint16 else c/255.0 if c.dtype==np.uint8 else c)[:,:4] if c.shape[1]>=4 else np.concatenate([c,np.ones((len(c),1))],1)
    pa['COLOR_0'].append(c.astype(np.float32));pa['t'].append(q['t']);ix.append(q['idx']+off);off+=len(q['POSITION'])
pt={k:np.concatenate(v,axis=(1 if k=='t' else 0)) for k,v in pa.items()};pt['idx']=np.concatenate(ix)
print('tris: body',len(body['idx']),'face',len(face['idx']),'parts',len(pt['idx']),'(mouth %d eyes %d lids %d)'%tuple(len(q['idx']) for q in parts))
print('TOTAL',len(body['idx'])+len(face['idx'])+len(pt['idx']))
# ---- textures
def webp(i,size,q):
    bv=J['bufferViews'][J['images'][i]['bufferView']]
    if size==0:return BIN[bv['byteOffset']:bv['byteOffset']+bv['byteLength']]
    im=Image.open(io.BytesIO(BIN[bv['byteOffset']:bv['byteOffset']+bv['byteLength']])).convert('RGB')
    im=im.resize((size,size),Image.BOX if im.size[0]>size else Image.LANCZOS)
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6);return b.getvalue()
# master image order: 0 normal(4096) 1 colour(2048) 2 ORM(2048) -> same indices as textures
import os
SN=int(os.environ.get("AYN",2048));SC=int(os.environ.get("AYC",2048))   # 1024 shows seam lines on the chin: the master has no gutter between the mirrored face islands
IM=[webp(0,SN,92),webp(1,SC,92),webp(2,int(os.environ.get("AYO",512)),85)]
print('textures KB',[len(x)//1024 for x in IM])
# ---- write
out=bytearray();BV=[];AC=[]
def addbuf(b,target=None):
    while len(out)%4:out.append(0)
    BV.append({'buffer':0,'byteOffset':len(out),'byteLength':len(b),**({'target':target} if target else {})});out.extend(b);return len(BV)-1
def addacc(arr,typ,ct,target=None,minmax=False,norm=False):
    arr=np.ascontiguousarray(arr);bvi=addbuf(arr.tobytes(),target)
    a={'bufferView':bvi,'componentType':ct,'count':int(len(arr)),'type':typ}
    if norm:a['normalized']=True
    if minmax:a['min']=arr.min(0).astype(float).tolist();a['max']=arr.max(0).astype(float).tolist()
    AC.append(a);return len(AC)-1
def sparse_acc(delta):   # delta: V x 3 float32, mostly zero
    nz=np.where(np.abs(delta).max(1)>1e-7)[0];V=len(delta)
    if len(nz)==0:
        AC.append({'componentType':5126,'count':V,'type':'VEC3','min':[0,0,0],'max':[0,0,0]});return len(AC)-1
    ib=addbuf(nz.astype(np.uint16 if V<65536 else np.uint32).tobytes());vb=addbuf(np.ascontiguousarray(delta[nz]).astype('<f4').tobytes())
    AC.append({'componentType':5126,'count':V,'type':'VEC3','min':delta.min(0).astype(float).tolist(),'max':delta.max(0).astype(float).tolist(),
      'sparse':{'count':int(len(nz)),'indices':{'bufferView':ib,'componentType':5123 if V<65536 else 5125},'values':{'bufferView':vb}}});return len(AC)-1
def prim(q,mat,morph):
    at={}
    at['POSITION']=addacc(q['POSITION'].astype('<f4'),'VEC3',5126,34962,True)
    at['NORMAL']=addacc(q['NORMAL'].astype('<f4'),'VEC3',5126,34962)
    if 'TANGENT' in q:at['TANGENT']=addacc(q['TANGENT'].astype('<f4'),'VEC4',5126,34962)
    if 'TEXCOORD_0' in q:at['TEXCOORD_0']=addacc(q['TEXCOORD_0'].astype('<f4'),'VEC2',5126,34962)
    if 'COLOR_0' in q:
        c=q['COLOR_0'];c=c/65535.0 if c.dtype==np.uint16 else c/255.0 if c.dtype==np.uint8 else c   # Blender exports vary: float or normalised ints, RGB or RGBA
        if c.shape[1]==3:c=np.concatenate([c,np.ones((len(c),1))],1)
        at['COLOR_0']=addacc(c.astype('<f4'),'VEC4',5126,34962)
    at['JOINTS_0']=addacc(q['JOINTS_0'].astype(np.uint8),'VEC4',5121,34962)
    w=q['WEIGHTS_0'].astype(np.float32);w=w/np.maximum(w.sum(1,keepdims=True),1e-6)
    at['WEIGHTS_0']=addacc((np.round(w*255)).astype(np.uint8) if False else w.astype('<f4'),'VEC4',5126,34962)
    iv=q['idx'].ravel();ia=addacc(iv.astype(np.uint16 if iv.max()<65536 else np.uint32),'SCALAR',5123 if iv.max()<65536 else 5125,34963)
    p={'attributes':at,'indices':ia,'material':mat}
    if morph:p['targets']=[{'POSITION':sparse_acc(q['t'][k].astype(np.float32))} for k in range(NT)]
    return p
zero=lambda V:np.zeros((NT,V,3),np.float32)
J2={k:v for k,v in J.items() if k in('asset','scene','scenes','nodes','skins','animations')}
# animations reference accessors of the master: copy their data too
anims=[] if os.environ.get('AYNOANIM') else J.get('animations',[]);amap={}   # the game poses bones in code: clips are optional (Blender exports of other characters need AYNOANIM=1)
def copyacc(i):
    if i in amap:return amap[i]
    a=J['accessors'][i];bv=J['bufferViews'][a['bufferView']];bvi=addbuf(BIN[bv.get('byteOffset',0)+a.get('byteOffset',0):bv.get('byteOffset',0)+a.get('byteOffset',0)+ (a['count']*{'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]*4)])
    b={k:v for k,v in a.items() if k not in('bufferView','byteOffset')};b['bufferView']=bvi;AC.append(b);amap[i]=len(AC)-1;return amap[i]
sk=J['skins'][0]
if 'inverseBindMatrices' in sk:sk=dict(sk);sk['inverseBindMatrices']=copyacc(sk['inverseBindMatrices'])
for a in anims:
    for s in a['samplers']:s['input']=copyacc(s['input']);s['output']=copyacc(s['output'])
body_p=prim(body,0,False) if len(body['idx']) else None;face_p=prim(face,0,not os.environ.get('AYNOMORPH'));parts_p=prim(pt,1,not os.environ.get('AYNOMORPH'))
meshes=[{'name':'AyVe_body','primitives':[body_p] if body_p else []},{'name':'AyVe_face','primitives':[face_p,parts_p],**({} if os.environ.get('AYNOMORPH') else {'extras':{'targetNames':names},'weights':[0]*NT})}]
J2['meshes']=meshes;J2['skins']=[sk];J2['animations']=anims
# nodes: master node with mesh -> body; add a face node on the same skin
nodes=J['nodes'];mi=[i for i,n in enumerate(nodes) if 'mesh' in n][0]
nodes[mi]['mesh']=0;nodes[mi]['name']='AyVe_body'
nodes.append({'name':'AyVe_face','mesh':1,'skin':0});J2['nodes']=nodes
par=[i for i,n in enumerate(nodes) if mi in n.get('children',[])]
if par:nodes[par[0]]['children'].append(len(nodes)-1)
else:J['scenes'][0]['nodes'].append(len(nodes)-1)
for i,b in enumerate(IM):
    bvi=addbuf(b);
J2['images']=[{'bufferView':len(BV)-3+i,'mimeType':'image/webp'} for i in range(3)]
J2['textures']=[{'extensions':{'EXT_texture_webp':{'source':i}}} for i in range(3)]
m0=J['materials'][0];J2['materials']=[m0,{'name':'AyVe_face_parts','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.7}}]
J2['extensionsUsed']=['EXT_texture_webp'];J2['extensionsRequired']=['EXT_texture_webp'] if False else []
J2['accessors']=AC;J2['bufferViews']=BV;J2['buffers']=[{'byteLength':len(out)}]
js=json.dumps(J2,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
while len(out)%4:out.append(0)
glb=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(out))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(out),0x004E4942)+bytes(out)
open(dst,'wb').write(glb);print('wrote',dst,len(glb)//1024,'KB')
