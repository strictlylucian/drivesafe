"""Daylight, twilight and street lighting for DriveSafe scenes."""
import bpy
import math
from mathutils import Vector


def lighting(scene, project, group):
    weather = project['weather']
    dark = weather in ('night','dusk')
    warm = weather in ('sunset','dusk')
    cloudy = weather in ('cloud','snow','fog','mist','rain','shower')
    tint = project['horizon']
    world = bpy.data.worlds.new('DriveSafe sky')
    scene.world = world
    world.use_nodes = True
    nodes,link = world.node_tree.nodes, world.node_tree.links.new
    def add(kind,x,y):
        n=nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    bg = nodes.get('Background')
    bg.inputs[1].default_value = .94 if cloudy else .72 if not dark else .42
    coord = add('TexCoord',-1220,440)
    split = add('SeparateXYZ',-1010,440)
    link(coord.outputs['Generated'],split.inputs[0])
    gain = add('Math',-810,440)
    gain.operation='MULTIPLY'
    gain.inputs[1].default_value=4.7
    link(split.outputs[2],gain.inputs[0])
    ramp = add('ValToRGB',-600,470)
    ramp.color_ramp.elements[0].color=(*tint,1)
    top=(.009,.019,.056) if dark else (.32,.38,.54) if warm or cloudy else (.14,.45,.92)
    ramp.color_ramp.elements[1].color=(*top,1)
    link(gain.outputs[0],ramp.inputs[0])
    noise = add('TexNoise',-730,-60)
    noise.inputs['Scale'].default_value=7
    noise.inputs['Detail'].default_value=6
    link(coord.outputs['Generated'],noise.inputs[0])
    clouds = add('ValToRGB',-500,-50)
    clouds.color_ramp.elements[0].position=.41
    clouds.color_ramp.elements[1].position=.71
    clouds.color_ramp.elements[1].color=(.68,.68,.68,1)
    link(noise.outputs[0],clouds.inputs[0])
    mix = add('MixRGB',-200,380)
    link(clouds.outputs[0],mix.inputs[0])
    link(ramp.outputs[0],mix.inputs[1])
    mix.inputs[2].default_value=(*tint,1)
    link(mix.outputs[0],bg.inputs['Color'])

    def light(name,kind,energy,color,where):
        data=bpy.data.lights.new(name,kind)
        obj=bpy.data.objects.new(name,data)
        group.objects.link(obj)
        obj.location=where
        data.energy=energy
        data.color=color
        return obj
    power=.4 if dark else 1.4 if cloudy else 4.5
    sun=light('Sun','SUN',power,(1,.58,.29) if warm else (1,.94,.88),(0,0,45))
    direction=Vector((.73,-.52,-.44)) if warm else Vector((-.78,.36,-1))
    sun.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
    sun.data.angle=math.radians(13 if cloudy else 2.5)
    if dark:
        for start, kind, reason in project['clip']['events']:
            # Soft spill from a streetlight at each crossing.
            from animation import unpack
            poses=unpack(project['objects'][0]['motion'],16)
            i=round(start*project['fps'])
            x,y,z=poses[i,12:15]
            where=(x+1.5,-z+project['clip']['speed']*2.65+9,y+4.6)
            pool=light('Crossing light','POINT',1200,(1,.79,.56),where)
            pool.data.shadow_soft_size=2.1
        for i,point in enumerate(project['streetlights']):
            lamp=light(f'Street lamp {i+1}','POINT',510,(1,.68,.33),point)
            lamp.data.shadow_soft_size=1.1
            lamp.data.use_shadow=False
        for x in (-.72,.72):
            head=light('Dipped beam','SPOT',980,(1,.94,.83),(x,-.53,-1.55))
            head.parent=scene.camera
            head.rotation_euler.x=-.071
            head.data.spot_size=math.radians(56)
            head.data.spot_blend=.83
