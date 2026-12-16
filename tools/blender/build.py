"""Run with Blender 5 in a fresh background process. See README."""
import bpy
import json
import math
import sys
import tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.resolve()))
from animation import animate, gait
from geometry import linked_instances, make_mesh, unpack
from surfaces import surface_factory
from world import lighting
from weather import breeze, precipitation
import traffic
import wildlife
import verges
from finishes import streets


def build(path, output):
    data=json.loads(path.read_text(encoding='utf-8'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.name=data['clip']['name']
    scene.render.engine='BLENDER_EEVEE'
    scene.eevee.taa_render_samples=16
    scene.eevee.use_raytracing=data['weather'] in ('rain','shower','night','dusk')
    scene.eevee.ray_tracing_method='SCREEN'
    scene.render.resolution_percentage=100
    scene.render.resolution_x=1280
    scene.render.resolution_y=720
    scene.render.fps=data['fps']
    scene.frame_end=data['frames']
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath='//frames/'+path.stem+'/'
    scene.render.use_persistent_data=True
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene['Weather']=data['weather']
    scene['Source']='DriveSafe / '+path.name
    for start,kind,reason in data['clip']['events']:
        scene.timeline_markers.new(kind+' | '+reason,frame=1+round(start*data['fps']))
    collections={}
    for label in ('Road and signs','Buildings and planting','Traffic and pedestrians','Driver','Lighting'):
        collections[label]=bpy.data.collections.new(label)
        scene.collection.children.link(collections[label])
    base=bpy.data.objects.new('Road coordinates',None)
    scene.collection.objects.link(base)
    base.rotation_euler.x=math.pi/2
    library={}
    nodes=[]
    data['streetlights']=[]
    with tempfile.TemporaryDirectory() as directory:
        surface=surface_factory(data,Path(directory))
        for i,info in enumerate(data['objects']):
            parent=base if info['parent'] is None else nodes[info['parent']]
            name=info['name']
            if 'instances' in info:
                nodes.append(None)
                group=collections['Road and signs' if name in ('block','light','paving') else 'Buildings and planting']
                linked_instances(info,data['geometries'][str(info['mesh'])],base,group,surface,library)
                if name=='light':
                    for m in unpack(info['instances'],19):
                        if m[13]>5:
                            data['streetlights'].append((m[12],-m[14],m[13]-.6))
                continue
            group=collections['Traffic and pedestrians' if parent!=base or 'motion' in info else 'Road and signs']
            mesh=None
            if name=='Driver camera':
                group=collections['Driver']
                mesh=bpy.data.cameras.new('Driver 40 degrees')
                mesh.sensor_fit='VERTICAL'
                mesh.lens=mesh.sensor_height/(2*math.tan(math.radians(data['fov']/2)))
                mesh.clip_end=260
            elif 'mesh' in info:
                mesh=make_mesh(data['geometries'][str(info['mesh'])],name,'gait' in info)
                mesh.materials.append(surface(info,mesh))
            node=bpy.data.objects.new(name,mesh)
            nodes.append(node)
            group.objects.link(node)
            node.parent=parent
            if name=='Driver camera':
                scene.camera=node
            if 'gait' in info:
                gait(node,info,data)
            if info['parent'] is not None:
                ancestor=data['objects'][info['parent']]
                if 'visible' in ancestor:
                    info['visible']=ancestor['visible']
            animate(node,info)
    traffic.replace(scene,output.parent.parent/'cars.json')
    wildlife.replace(scene,data)
    streets(scene)
    lighting(scene,data,collections['Lighting'])
    verges.plant(scene,collections['Buildings and planting'],data)
    breeze(scene)
    precipitation(scene,data,collections['Driver'])
    scene.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=18
            space.overlay.show_overlays=False
            space.shading.color_type='TEXTURE'
            space.clip_end=320
    print('Built',scene.name,len(scene.objects),'objects',flush=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)


if __name__=='__main__':
    for arg in sys.argv[sys.argv.index('--')+1:]:
        file=Path(arg).resolve()
        target=file.parent/'Scenes'
        target.mkdir(exist_ok=True)
        build(file,target/file.with_suffix('.blend').name)
