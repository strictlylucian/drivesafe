"""Check the self-contained Blender projects against sampled scene positions."""
from pathlib import Path
from base64 import b64decode
import json
import sys
import bpy
import numpy as np


def check(source, path, production):
    project = json.loads(source.read_text(encoding='utf-8'))
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    scene = bpy.context.scene
    assert scene.render.engine=='BLENDER_EEVEE'
    if production:
        weather=project['weather']
        samples=4 if weather in ('rain','shower') else 2 if weather in ('night','dusk') else 1
        assert scene.eevee.taa_render_samples==scene.eevee.taa_samples==samples
        assert (scene['Capture width'],scene['Capture height'])==((1920,1080) if samples==1 else (1280,720))
        assert all('Breeze' not in keys.key_blocks for keys in bpy.data.shape_keys)
        pivots=[o for o in scene.objects if o.name.startswith('Wind pivot')]
        assert all(pivot.animation_data.action and pivot.children for pivot in pivots)
    else:
        assert scene.eevee.taa_render_samples==16
    assert scene.eevee.use_raytracing==(project['weather'] in ('night','dusk','rain','shower'))
    assert any('asphalt_' in img.name for img in bpy.data.images)
    assert scene.camera and scene.render.fps == project['fps'] == 25
    assert scene.frame_end == project['frames']
    assert scene.render.resolution_x == 1280 and scene.render.resolution_y == 720
    assert all(img.packed_file for img in bpy.data.images if img.source=='FILE' and img.type=='IMAGE')
    assert {m.frame for m in scene.timeline_markers} == {1+25*event[0] for event in project['clip']['events']}
    actors = [o for o in project['objects'] if o['name'].startswith('Hazard ')]
    assert len(actors) == len(project['clip']['events'])
    for obj in [project['objects'][0], *actors]:
        matrices = np.frombuffer(b64decode(obj['motion']),dtype='<f4').reshape(-1,16)
        assert len(matrices) == scene.frame_end
        target = scene.objects[obj['name']]
        assert target.animation_data.action
        for at,kind,_ in project['clip']['events']:
            for delta in [-1,0,1,10,25,55]:
                i = 25*at + delta
                scene.frame_set(1+i)
                x,y,z = matrices[i,12:15]
                actual = target.matrix_world.translation
                assert np.linalg.norm(np.array(actual)-[x,-z,y]) < .001, (path, i, obj['name'])
                if obj['name']=='Driver camera':
                    forward = np.array(target.matrix_world.col[2][:3])
                    xx,yy,zz = matrices[i,8:11]
                    assert np.linalg.norm(forward-[xx,-zz,yy]) < .0001
    for obj in scene.objects:
        if obj.type=='MESH' and obj.name.startswith('casual-walker'):
            assert obj.data.shape_keys.animation_data.action
        if obj.name.split('.')[0] in ('hatchback-sports','suv','van','sedan'):
            wheels=[child for child in obj.children_recursive if child.name.startswith('wheel-')]
            assert len(wheels)==4 and all(wheel.data.name.startswith('Tevy ') for wheel in wheels)
            body,=[child for child in obj.children if child.name.startswith('body')]
            assert body.data.name.startswith('Tevy ')
            assert body.location.length<.0001 and all(abs(x-1)<.0001 for x in body.scale)
            for wheel in wheels:
                assert wheel.parent.parent==obj
                p=wheel.parent.location
                assert .23<p.y<.45 and .57<abs(p.x)<.94 and 1.<abs(p.z)<2.
    for actor in actors:
        root=scene.objects[actor['name']]
        if actor['name'].endswith(('deer','sheep')):
            animal,=root.children
            assert animal.data.shape_keys.animation_data.action
            assert len(animal.data.shape_keys.key_blocks)==18
            assert len(animal.data.polygons)>10000
            start=scene.timeline_markers[0].frame
            phases=[]
            for frame in range(start,start+42):
                scene.frame_set(frame)
                assert not animal.hide_render
                phases.append(animal.data.shape_keys.eval_time)
            assert np.ptp(phases)>120
        if actor['name'].endswith(('reverse','pull')):
            assert any(obj.type=='MESH' and obj.active_material.node_tree.animation_data
                       for obj in root.children)
    print('VERIFIED',path.name,scene.frame_end,len(actors),flush=True)


args=sys.argv[sys.argv.index('--')+1:]
base=Path(args[0]).resolve()
production='--production' in args
sources=Path(args[args.index('--production')+1]).resolve() if production else base.parent
files=sorted(base.glob('*.blend'))
assert files, 'No projects found'
for file in files:
    check(sources/(file.stem+'.json'), file, production)
