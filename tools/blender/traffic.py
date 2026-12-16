"""Swap proxy bodywork and wheels without changing steering, indicators or trajectories."""
import bpy
import json
import numpy as np
from animation import unpack


def finish(part,paint,night):
    key=part['name']
    rgb=part['colour']
    mat=bpy.data.materials.new('Motor / '+key)
    mat.use_nodes=True
    bs=mat.node_tree.nodes['Principled BSDF'].inputs
    rough=part['rough']
    metal=part['metal']
    if key in ('paint','paint_body'):
        rgb=paint
        bs['Coat Weight'].default_value=.65
        bs['Coat Roughness'].default_value=.15
        metal=.38
        rough=.24
    if key in ('glass','lens','lens_red'):
        rgb=(.018,.037,.054) if key=='glass' else (.24,.009,.008) if key=='lens_red' else (.42,.45,.51)
        metal=.6
        rough=.15
    if 'lamp_red' in key or 'light_rear' in key:
        rgb=(.42,.008,.006)
    if night and ('light_front' in key or 'projector' in key or 'lamp_red' in key):
        bs['Emission Color'].default_value=(*rgb,1)
        bs['Emission Strength'].default_value=4
    mat.diffuse_color=(*rgb,1)
    bs['Base Color'].default_value=(*rgb,1)
    bs['Roughness'].default_value=rough
    bs['Metallic'].default_value=metal
    return mat


def component(name,part,paint,night,finishes):
    sections=part['subsets']
    verts=[]
    faces=[]
    slots=[]
    names=[]
    offset=0
    for piece in sections:
        pos=unpack(piece['points'],3)
        tri=unpack(piece['indices'],3,'<u4')+offset
        verts.append(pos)
        faces.append(tri)
        offset+=len(pos)
        key=piece['name']
        if key not in names:
            names.append(key)
        slots.extend([names.index(key)]*len(tri))
        if key not in finishes:
            finishes[key]=finish(piece,paint,night)
    mesh=bpy.data.meshes.new('Tevy '+name)
    mesh.from_pydata(np.concatenate(verts).tolist(),[],np.concatenate(faces).tolist())
    for key in names:
        mesh.materials.append(finishes[key])
    mesh.polygons.foreach_set('material_index',np.asarray(slots,dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(slots),dtype=bool))
    mesh.validate()
    mesh.update()
    mesh.set_sharp_from_angle(angle=.61)
    return mesh


def replace(scene,path):
    cars=json.loads(path.read_text())
    night=scene['Weather'] in ('night','dusk','fog','shower','rain')
    library={}
    for root in [o for o in scene.objects if o.name.split('.')[0] in cars]:
        model=root.name.split('.')[0]
        body,=[c for c in root.children if c.name.startswith('body')]
        colour=body.data.color_attributes['Tint']
        rgb=np.empty(4*len(colour.data),dtype='f')
        colour.data.foreach_get('color',rgb)
        rgb=rgb.reshape(-1,4)[:,:3]
        layer=body.data.uv_layers.active
        indices={loop.vertex_index for loop in body.data.loops if layer.data[loop.index].uv.y<.5}
        assert indices
        paint=tuple(np.clip(rgb[list(indices)].max(axis=0),.004,.95))
        if model=='van':
            paint=(.72,.75,.75)
        parts=cars[model]
        key=(model,paint)
        if key not in library:
            finishes={}
            library[key]={k:component(model+' '+k,v,paint,night,finishes) for k,v in parts.items()}
        meshes=library[key]
        root.location=(0,0,0)
        root.scale=(1,1,1)
        body.location=(0,0,0)
        body.data=meshes['body']
        for wheel in root.children_recursive:
            if not wheel.name.startswith('wheel-'):
                continue
            if wheel.name.split('.')[0]=='wheel-back':
                # The proxy SUV had a rear-mounted spare. This model has four road wheels.
                bpy.data.objects.remove(wheel,do_unlink=True)
                continue
            code=('F' if 'front' in wheel.name else 'R')+('L' if 'left' in wheel.name else 'R')
            pivot=wheel.parent
            pivot.location=parts[code]['pivot']
            pivot.scale=(1,1,1)
            wheel.data=meshes[code]
        for detail in root.parent.children:
            if detail.type!='MESH':
                continue
            if detail.location.z<0 or abs(detail.location.x)>.25:
                if detail.data.materials[0].node_tree.animation_data:
                    side=1 if detail.location.x>0 else -1
                    detail.location=(side*.66,.935,1.984) if model=='hatchback-sports' else (side*.68,.968,2.20)
                    detail.scale.y*=.52
                else:
                    bpy.data.objects.remove(detail,do_unlink=True)
    print('Vehicle finishes',len(library),flush=True)
