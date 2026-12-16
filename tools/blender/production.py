"""Render native Eevee frames into a video pipe. Run in a dedicated Blender process."""
import os
from pathlib import Path
import subprocess
import sys
import time
import traceback

import bpy
import gpu

sys.path.insert(0,str(Path(__file__).parent.resolve()))
from animation import curve
import numpy as np


def optimise_trees(scene):
    """Keep the original linked geometry. Sway stands of trees around ground-level pivots."""
    groves={}
    trees=[obj for obj in scene.objects if obj.type=='MESH' and obj.data.shape_keys
           and 'Breeze' in obj.data.shape_keys.key_blocks]
    timeline=np.arange(scene.frame_end)/scene.render.fps
    for tree in trees:
        if tree.data.shape_keys:
            tree.shape_key_clear()
        x,y,z=tree.location
        cell=(round(x/14),round(z/18))
        if cell not in groves:
            stand=bpy.data.objects.new('Wind pivot',None)
            scene.collection.objects.link(stand)
            stand.parent=tree.parent
            stand.location=(cell[0]*14.,0.,cell[1]*18.)
            phase=cell[0]*.41+cell[1]*.81
            angle=.0023*np.sin(timeline*1.48+phase)+.0013*np.sin(timeline*2.26+phase)
            curve(stand,'rotation_euler',2,angle)
            groves[cell]=stand
        tree.parent=groves[cell]
        tree.location-=tree.parent.location
    print('INSTANCES',len(trees),'PIVOTS',len(groves),flush=True)


def optimise(scene,out,stem):
    assert scene.render.engine=='BLENDER_EEVEE'
    assert scene.frame_start==1 and scene.render.fps==25 and scene.render.fps_base==1
    assert (scene.render.resolution_x,scene.render.resolution_y)==(1280,720)
    assert scene.timeline_markers and scene.camera
    optimise_trees(scene)
    wet=scene['Weather'] in ('rain','shower')
    samples=4 if wet else 2 if scene['Weather'] in ('night','dusk') else 1
    size=(1280,720) if samples>1 else (1920,1080)
    scene.eevee.taa_samples=samples
    scene.eevee.taa_render_samples=samples
    scene.eevee.shadow_ray_count=2
    scene.render.use_persistent_data=True
    scene.frame_set(1)
    dest=out/'Scenes'/(stem+'.blend')
    dest.parent.mkdir(parents=True,exist_ok=True)
    scene['Capture width'],scene['Capture height']=size
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True,copy=True)
    return size


def encoder(ffmpeg,w,h,dest):
    return subprocess.Popen([
        ffmpeg,'-nostdin','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba',
        '-video_size',f'{w}x{h}','-framerate','25','-i','pipe:0','-an',
        '-vf','vflip,scale=1280:720:flags=lanczos:out_color_matrix=bt709,format=yuv420p',
        '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
        '-threads','6','-c:v','libx264','-preset','veryfast','-crf','19','-maxrate','3400k',
        '-bufsize','5100k','-g','50','-movflags','+faststart',str(dest)],
        stdin=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW)


def frames(scene,w,h,pipe):
    area=next(a for a in bpy.context.screen.areas if a.type=='VIEW_3D')
    region=next(r for r in area.regions if r.type=='WINDOW')
    space=area.spaces.active
    space.overlay.show_overlays=False
    space.show_gizmo=False
    space.shading.type='RENDERED'
    space.shading.use_scene_lights_render=True
    space.shading.use_scene_world_render=True
    space.region_3d.view_perspective='CAMERA'
    with bpy.context.temp_override(area=area,region=region):
        target=gpu.types.GPUOffScreen(w,h)
        try:
            cam=scene.camera
            proj=cam.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(),x=w,y=h)
            start=time.perf_counter()
            for frame in range(1,scene.frame_end+1):
                scene.frame_set(frame)
                view=cam.matrix_world.inverted()
                target.draw_view3d(scene,bpy.context.view_layer,space,region,
                                   view,proj,do_color_management=True)
                with target.bind():
                    rgba=gpu.state.active_framebuffer_get().read_color(0,0,w,h,4,0,'UBYTE')
                # gpu.types.Buffer has multidimensional strides. Flatten before taking a view.
                rgba.dimensions=w*h*4
                data=memoryview(rgba)
                if frame==1 or frame%25==0:
                    samples=np.frombuffer(data,dtype=np.uint8).reshape(h,w,4)[::24,::24,:3]
                    if samples.std()<3:
                        raise RuntimeError(f'Blank frame {frame}')
                if pipe.write(data)!=w*h*4:
                    raise IOError(f'Short write at {frame}')
                if frame%100==0 or frame in (1,scene.frame_end):
                    print('FRAME',frame,scene.frame_end,round(time.perf_counter()-start,2),flush=True)
        finally:
            target.free()


def main():
    output,ffmpeg=sys.argv[sys.argv.index('--')+1:]
    out=Path(output).resolve()
    stem=Path(bpy.data.filepath).stem
    scene=bpy.context.scene
    w,h=optimise(scene,out,stem)
    dest=out/'clips'/(stem+'.mp4')
    dest.parent.mkdir(exist_ok=True)
    temp=dest.with_suffix('.pending.mp4')
    with encoder(ffmpeg,w,h,temp) as ff:
        frames(scene,w,h,ff.stdin)
    if ff.returncode:
        raise RuntimeError('Encoding failed')
    temp.replace(dest)
    print('COMPLETE',stem,scene.frame_end,dest.stat().st_size,flush=True)


if __name__=='__main__':
    # Never close an interactive editing session if the script is opened in the text editor.
    if '--' not in sys.argv or '-P' not in sys.argv or sys.argv[sys.argv.index('-P')+1]!='tools/blender/production.py':
        raise RuntimeError('Use render.ps1 in a dedicated process')
    try:
        main()
    except BaseException:
        traceback.print_exc()
        sys.stderr.flush()
        os._exit(1)
    # This is a single-use command-line process. Do not enter Blender's UI loop.
    os._exit(0)
