#!/usr/bin/env python3
"""Slim a Meshy/Blender GLB for the phone: keep only the base-colour texture
(normal + metal/roughness maps are dropped; the game uses a flat toy look) and
optionally downscale it.  usage: glb_slim.py in.glb out.glb [max_px]"""
import json,struct,sys,io
from PIL import Image
src,dst=sys.argv[1],sys.argv[2];mx=int(sys.argv[3]) if len(sys.argv)>3 else 0
b=open(src,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bn=b[20+n+8:]
m=j['materials'][0];base=m['pbrMetallicRoughness'].get('baseColorTexture',{}).get('index')
img_i=j['textures'][base]['source'];keep=j['images'][img_i]
views=j['bufferViews'];drop={im['bufferView'] for k,im in enumerate(j['images']) if k!=img_i}
data={}
for k,v in enumerate(views):
    if k in drop:continue
    o=v.get('byteOffset',0);data[k]=bn[o:o+v['byteLength']]
if mx:
    im=Image.open(io.BytesIO(data[keep['bufferView']])).convert('RGB')
    if max(im.size)>mx:
        im=im.resize((mx,mx),Image.LANCZOS);buf=io.BytesIO();im.save(buf,'JPEG',quality=88);data[keep['bufferView']]=buf.getvalue()
remap={};out=bytearray();nv=[]
for k,v in enumerate(views):
    if k in drop:continue
    while len(out)%4:out.append(0)
    v=dict(v);v['byteOffset']=len(out);v['byteLength']=len(data[k]);out+=data[k];remap[k]=len(nv);nv.append(v)
while len(out)%4:out.append(0)
j['bufferViews']=nv
for a in j['accessors']:
    if 'bufferView' in a:a['bufferView']=remap[a['bufferView']]
j['images']=[{'bufferView':remap[keep['bufferView']],'mimeType':'image/jpeg'}]
j['textures']=[{'source':0,**({'sampler':j['textures'][base]['sampler']} if 'sampler' in j['textures'][base] else {})}]
m.pop('normalTexture',None);m['pbrMetallicRoughness']={'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.62}
j['buffers']=[{'byteLength':len(out)}]
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
open(dst,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(out))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(out))+b'BIN\0'+bytes(out))
