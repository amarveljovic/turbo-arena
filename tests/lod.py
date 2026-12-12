# usage: python3 lod.py in.glb out.glb ratio texpx
import bpy,sys
src,dst,ratio,px=sys.argv[-4],sys.argv[-3],float(sys.argv[-2]),int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
obs=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in obs:
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    if ratio<1:
        m=o.modifiers.new('d','DECIMATE');m.ratio=ratio;m.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier='d')
    print('tris',sum(len(p.vertices)-2 for p in o.data.polygons))
for im in bpy.data.images:
    if im.size[0]>px:im.scale(px,px)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_animations=False,export_apply=True,export_yup=True)
