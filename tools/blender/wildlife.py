"""Sculpted CC0 animals. Absolute poses are driven by distance along the original route."""
import bpy
import numpy as np
from pathlib import Path
from animation import curve, unpack


def stride(p, phase, deer):
    # In animal space Y is up, -Z forward. Fade rotations through the haunches.
    x, y, z = p.T
    front = z < (.1 if deer else .14)
    side = x > 0
    angle = phase + np.pi*np.logical_xor(side,front) + np.where(front,.12,-.12)
    hip = .51 if deer else .435
    weight = np.clip((hip-y)/.19,0,1)
    weight = weight*weight*(3-2*weight)
    stride_angle = (.59 if deer else .53)*np.sin(angle)*weight
    knee = np.maximum(np.cos(angle),0)*weight
    bend = np.clip((.25-y)/.18,0,1)
    hoof = np.clip((hip-y),0,hip)
    result = p.copy()
    result[:,2] += np.sin(stride_angle)*hoof + np.where(front,1,-1)*knee*bend*.055
    result[:,1] += (.11 if deer else .084)*knee*bend
    result[:,1] += (.026 if deer else .018)*np.sin(phase*2)*(1-weight)
    result[:,1] += .02*np.sin(phase*2+.8)*np.clip((y-.62)*3,0,1)
    return result


def replace(scene, project):
    for actor in project['objects']:
        if actor['name'].split(' ')[-1] not in ('deer','sheep') or not actor['name'].startswith('Hazard '):
            continue
        root=scene.objects[actor['name']]
        species=actor['name'].split()[-1]
        deer=species=='deer'
        for old in list(root.children_recursive):
            bpy.data.objects.remove(old,do_unlink=True)
        path=Path(__file__).parent/'assets'/(species+'.glb')
        bpy.ops.import_scene.gltf(filepath=str(path),import_pack_images=True)
        obj,=bpy.context.selected_objects
        obj.name='Roe deer' if deer else 'Black-faced sheep'
        obj.parent=root
        obj.scale=tuple(1/k for k in root.scale)
        obj.rotation_euler=(0,0,0)
        obj.location=(0,0,0)
        mesh=obj.data
        coords=np.empty(len(mesh.vertices)*3,dtype='f')
        mesh.vertices.foreach_get('co',coords)
        points=coords.reshape(-1,3)[:,[0,2,1]].copy()
        points[:,0]*=-1
        points[:,1]-=points[:,1].min()
        points/=(points[:,1].max())
        points[:,2]*=1.18
        height=1.29 if deer else .995
        mesh.vertices.foreach_set('co',(points*height).ravel())
        mesh.update()
        obj.shape_key_add(name='At rest')
        keys=mesh.shape_keys
        keys.use_relative=False
        for i in range(17):
            key=obj.shape_key_add(name=f'Stride {i:02}',from_mix=False)
            key.interpolation='KEY_LINEAR'
            pose=stride(points,i*np.pi/8,deer)
            key.data.foreach_set('co',(pose*height).ravel())
        loc=unpack(actor['motion'],16)[:,12:15]
        dist=np.r_[0,np.cumsum(np.linalg.norm(np.diff(loc,axis=0),axis=1))]
        phase=(dist/(1.91 if deer else 1.42))%1
        curve(keys,'eval_time',0,np.where(dist>.001,10+160*phase,0))
        for prop in ('hide_render','hide_viewport'):
            curve(obj,prop,0,1-np.array(actor['visible']),True)
        for mat in mesh.materials:
            shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
            shader.inputs['Metallic'].default_value=0
            shader.inputs['Sheen Weight'].default_value=.14
        print('Wildlife',obj.name,height,flush=True)
