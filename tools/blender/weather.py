"""Camera-relative precipitation layers and vertex-weighted tree motion."""
import bpy
import numpy as np
from animation import curve, unpack


def breeze(scene):
    for mesh in bpy.data.meshes:
        if mesh.name.split('.')[0] not in ('snowy-pine','snowy-spruce','silver-birch',
                                          'scots-pine','european-beech','sugar-maple'):
            continue
        obj=next(o for o in scene.objects if o.data==mesh)
        obj.shape_key_add(name='Rest')
        key=obj.shape_key_add(name='Breeze')
        points=np.empty(len(mesh.vertices)*3,dtype='f')
        mesh.vertices.foreach_get('co',points)
        p=points.reshape(-1,3)
        h=p[:,1]
        # A common deformation field keeps the crown attached to the trunk.
        size=obj.scale.y
        weight=np.clip((h-h.min())/max(.001,float(np.ptp(h))),0,1)
        p[:,0]+=(.041*weight**2+.009*weight*np.sin(9*p[:,2]))/size
        key.data.foreach_set('co',points)
        key.slider_min=-1
        t=np.arange(scene.frame_end)/scene.render.fps
        v=.6*np.sin(t*1.48)+.34*np.sin(t*2.26)
        curve(mesh.shape_keys,key.path_from_id('value'),0,v)


def precipitation(scene,project,collection):
    if project['weather'] not in ('rain','shower','snow'):
        return
    snow=project['weather']=='snow'
    gen=np.random.default_rng(306+project['clip']['id'])
    t=np.arange(scene.frame_end)/scene.render.fps
    mat=bpy.data.materials.new('Flurries' if snow else 'Rain streaks')
    mat.use_nodes=True
    tree=mat.node_tree
    tree.nodes.clear()
    mix=tree.nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value=.67 if snow else .22
    clear=tree.nodes.new('ShaderNodeBsdfTransparent')
    lit=tree.nodes.new('ShaderNodeEmission')
    lit.inputs[0].default_value=(.83,.92,1.,1.)
    out=tree.nodes.new('ShaderNodeOutputMaterial')
    for node,x,y in [(lit,-320,-100),(clear,-320,120),(mix,0,0),(out,240,0)]:
        node.location=x,y
    tree.links.new(clear.outputs[0],mix.inputs[1])
    tree.links.new(lit.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],out.inputs[0])
    for n in range(5):
        z=3+2*n
        height=.86*z
        count=105 if snow else 77 if project['weather']=='rain' else 46
        points=[]
        faces=[]
        for i in range(count):
            x=gen.uniform(-.78,.78)*z
            y=gen.uniform(-.5,.5)*height
            w=gen.uniform(.0004,.0013 if snow else .00054)*z
            h=w if snow else gen.uniform(.004,.022)*z
            dx=0 if snow else h*.12
            for shift in [0,height]:
                index=len(points)
                yy=y+shift
                points.extend([(x-w,yy-h,-z),(x+w,yy-h,-z),
                               (x+w+dx,yy+h,-z),(x-w+dx,yy+h,-z)])
                faces.append((index,index+1,index+2,index+3))
        mesh=bpy.data.meshes.new('Precipitation')
        mesh.from_pydata(points,[],faces)
        mesh.materials.append(mat)
        layer=bpy.data.objects.new(f'Precipitation {n+1}',mesh)
        collection.objects.link(layer)
        layer.parent=scene.camera
        layer.visible_shadow=False
        layer.visible_diffuse=False
        layer.visible_glossy=False
        travel=unpack(project['objects'][0]['motion'],16)[:,14]
        curve(layer,'location',0,z*.042*np.sin(1.2*t+n))
        curve(layer,'location',1,-np.mod(t*(1.05 if snow else 9.7)-travel*.075,height),True)
