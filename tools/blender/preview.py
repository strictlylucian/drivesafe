"""Render hazard stills or a short animated contact reel in Blender 5."""
import bpy
import sys
from pathlib import Path

args=sys.argv[sys.argv.index('--')+1:]
base=Path(args[0]).resolve()
reel='--reel' in args

paths=sorted(base.glob('*.blend'))
dest=base.parent/('Reel' if reel else 'Previews')
dest.mkdir(exist_ok=True)
for path in paths:
    index=14 if path.stem=='tutorial' else int(path.stem.split('-')[1])
    if '--only' in args and str(index) not in args[args.index('--only')+1:]:
        continue
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False)
    scene=bpy.context.scene
    assert scene.render.engine=='BLENDER_EEVEE'
    if reel:
        scene.eevee.taa_render_samples=5
    scene.render.resolution_percentage=50 if reel else 100
    scene.render.image_settings.compression=7
    scene.render.use_persistent_data=True
    assert scene.render.fps==25 and scene.camera is not None
    assert all(img.packed_file for img in bpy.data.images if img.source=='FILE' and img.type=='IMAGE')
    for j,marker in enumerate(sorted(scene.timeline_markers, key=lambda m:m.frame)):
        name=path.stem+('-2' if j else '')
        # Stills are deliberately inside the development window.
        frames=range(3,53,2) if reel else [34 if marker.name.startswith(('deer','sheep')) else 44]
        for number,offset in enumerate(frames):
            scene.frame_set(marker.frame+offset)
            filename=f'{name}-{number:03}' if reel else name
            scene.render.filepath=str(dest/(filename+'.png'))
            bpy.ops.render.render(write_still=True)
        print('PREVIEW',name,scene.name,scene.frame_end,len(scene.objects),flush=True)
