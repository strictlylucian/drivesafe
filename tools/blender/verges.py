"""Roadside detail beyond the line of sight to the hazard actors."""
import bpy
import math
import random


def timber(scene,group,road,path):
    """A line of poles following the far side of a rural fence."""
    mat=bpy.data.materials.new('Creosoted timber')
    mat.diffuse_color=(.075,.047,.031,1)
    cable=bpy.data.materials.new('Overhead cable')
    cable.diffuse_color=(.014,.015,.016,1)
    lines=bpy.data.curves.new('Telephone line','CURVE')
    lines.dimensions='3D'
    lines.bevel_depth=.016
    lines.bevel_resolution=0
    lines.materials.append(cable)
    wire=bpy.data.objects.new('Telephone line',lines)
    wire.parent=road.parent
    group.objects.link(wire)
    previous=None
    for x,y,z in path[11::38]:
        px=x-7.75
        top=(px,y+7.05,z)
        bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.106,depth=7.9)
        pole=bpy.context.object
        pole.name='Timber pole'
        pole.data.materials.append(mat)
        pole.parent=road.parent
        pole.rotation_euler.x=math.pi/2
        pole.location=(px,y+3.31,z)
        for col in list(pole.users_collection):
            col.objects.unlink(pole)
        group.objects.link(pole)
        if previous:
            line=lines.splines.new('POLY')
            line.points.add(12)
            for k,point in enumerate(line.points):
                t=k/12
                m=[t*b+(1-t)*a for a,b in zip(previous,top)]
                m[1]-=3.*t*(1-t)
                point.co=(*m,1)
        previous=top


def plant(scene,group,project):
    if project['clip']['id'] not in (1,5,8,12):
        return
    rng=random.Random(290)
    road=scene.objects['Road']
    v=road.data.vertices
    path=[(v[i].co+v[i+1].co)*.5 for i in range(0,len(v),2)]
    if project['clip']['id'] in (8,12):
        timber(scene,group,road,path)
    # Copy whole crowns with their trunks by translating each source group together.
    grove={}
    for obj in list(group.objects):
        if obj.name.split('.')[0] not in ('silver-birch','sugar-maple','snowy-spruce','european-beech'):
            continue
        loc=obj.location
        grove.setdefault((round(loc.x),round(loc.z)),[]).append(obj)
    for (x,z),parts in grove.items():
        centre=path[min(max(30-z,0),len(path)-1)]
        if rng.random()>.53:
            continue
        dx=(1 if x>centre.x else -1)*rng.uniform(8,17)
        dz=rng.uniform(-5.,5.)
        for tree in parts:
            copy=tree.copy()
            group.objects.link(copy)
            copy.location.x+=dx
            copy.location.z+=dz
            copy.location.y-=.36
