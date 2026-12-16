"""World scale, weathering and scanned finishes for the Eevee scenes."""
import bpy
from pathlib import Path
from surfaces import inputs

ASSETS=Path(__file__).parent/'assets'
SCANS={
    'brick':('brick_wall_001',.88,.38),
    'roof':('grey_roof_tiles',.85,.55),
    'render':('white_rough_plaster',1.5,.28),
    'timber':('weathered_plank_siding',1.25,.46),
    'paving':('concrete_pavement_02',1.12,.46),
    'Road':('asphalt_02',1.0,.31),
    'snow':('asphalt_snow',.88,.43),
}


def weather_surface(mat,kind,wet):
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    def make(t,x,y):
        n=nodes.new('ShaderNode'+t)
        n.location=(x,y)
        return n
    def mix(a,b,value,mode,x,y):
        n=make('MixRGB',x,y)
        n.blend_type=mode
        for i,socket in enumerate([value,a,b]):
            if isinstance(socket,(float,tuple)):
                n.inputs[i].default_value=socket
            else:
                link(socket,n.inputs[i])
        return n.outputs[0]
    def noise(position,scale,detail,x,y):
        n=make('TexNoise',x,y)
        link(position,n.inputs[0])
        inputs(n,Scale=scale,Detail=detail,Roughness=.63)
        return n.outputs[0]
    def spread(src,low,high,x,y):
        t=make('MapRange',x,y)
        inputs(t,From_Min=.24,From_Max=.74,To_Min=low,To_Max=high)
        link(src,t.inputs[0])
        return t.outputs[0]

    bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    original=bs.inputs['Base Color'].links[0].from_socket
    world=make('NewGeometry',-2100,1500).outputs['Position']
    long=noise(world,.52,4.,-1890,1580)
    if kind in SCANS:
        asset,rate,strength=SCANS[kind]
        coord=make('TexCoord',-2200,2500)
        mapping=make('VectorMath',-1950,2500)
        mapping.operation='MULTIPLY'
        mapping.inputs[1].default_value=(rate,-rate,rate)
        link(coord.outputs['UV'],mapping.inputs[0])
        def texture(channel,y):
            path=ASSETS/(asset+'_'+channel+'.jpg')
            img=bpy.data.images.load(str(path),check_existing=True)
            if channel!='Diffuse':
                img.colorspace_settings.name='Non-Color'
            img.pack()
            img.filepath='//textures/'+path.name
            n=make('TexImage',-1630,y)
            n.image=img
            link(mapping.outputs[0],n.inputs[0])
            return n.outputs[0]
        diff=texture('Diffuse',2650)
        normal=make('NormalMap',-1210,2330)
        inputs(normal,Strength=strength)
        link(texture('nor_gl',2300),normal.inputs['Color'])
        link(normal.outputs[0],bs.inputs['Normal'])
        rough=texture('Rough',1960)
        if kind in ('Road','snow'):
            if kind=='snow':
                # Keep the existing tyre paths and vary compacted snow along them.
                original=mix(original,diff,.31,'MULTIPLY',-950,1630)
            else:
                original=mix(original,diff,spread(long,.06,.61,-1310,1830),'MIX',-950,1630)
                if wet:
                    rough=mix(rough,spread(long,.065,.38,-1220,1360),.91,'MIX',-680,2110)
                    original=mix(original,(.32,.37,.39,1),.68,'MULTIPLY',-690,1580)
                else:
                    rough=mix(rough,(.79,.79,.79,1),.62,'MIX',-680,2110)
        else:
            tint=next(n for n in nodes if n.type=='VERTEX_COLOR')
            original=mix(diff,tint.outputs[0],.5,'MULTIPLY',-950,1630)
            if kind=='render':
                original=mix(original,tint.outputs[0],.59,'MIX',-690,1540)
            if kind=='paving' and wet:
                rough=spread(long,.23,.45,-650,1910)
        link(rough,bs.inputs['Roughness'])
    if kind=='glass':
        inputs(bs,Metallic=.62,Roughness=.14,Coat_Weight=.5)
        coord=make('TexCoord',-2100,2240)
        edge=make('VectorMath',-1850,2240)
        edge.operation='SUBTRACT'
        edge.inputs[1].default_value=(.5,.5,0)
        link(coord.outputs['UV'],edge.inputs[0])
        axes=make('SeparateXYZ',-1630,2240)
        link(edge.outputs[0],axes.inputs[0])
        dist=make('Math',-1420,2240)
        dist.operation='ABSOLUTE'
        link(axes.outputs[0],dist.inputs[0])
        curtain=make('MapRange',-1120,2240)
        inputs(curtain,From_Min=.285,From_Max=.34,To_Max=.68)
        link(dist.outputs[0],curtain.inputs[0])
        grain=noise(world,15.,2.,-1400,1770)
        drape=mix(original,spread(grain,.07,.3,-1100,1850),curtain.outputs[0],'MIX',-680,1750)
        original=mix(drape,spread(axes.outputs[1],.03,.22,-720,2070),.19,'ADD',-408,1920)
    if kind=='block':
        grain=noise(world,8.,4.,-1550,1220)
        original=mix(original,spread(grain,.34,1.,-1020,1320),.82,'MULTIPLY',-550,1250)
    if kind=='Grass':
        original=mix(original,(.76,.85,.46,1),.75,'MULTIPLY',-700,1400)
    # Dirt accumulates on the lower wall, in addition to the broader damp patches.
    if kind in ('brick','render','timber'):
        coord=make('TexCoord',-1300,3420)
        axes=make('SeparateXYZ',-1100,3420)
        link(coord.outputs['UV'],axes.inputs[0])
        damp=make('MapRange',-880,3300)
        inputs(damp,From_Min=.58,From_Max=1.27,To_Min=1.,To_Max=.52)
        link(axes.outputs['Y'],damp.inputs['Value'])
        original=mix(original,damp.outputs[0],.88,'MULTIPLY',-460,2470)
    amplitude=.58 if kind in ('Road','Grass','snow') else .71
    colour=mix(original,spread(long,amplitude,1.08,-1070,1010),.9,'MULTIPLY',-90,1200)
    link(colour,bs.inputs['Base Color'])


def streets(scene):
    wet=scene['Weather'] in ('rain','shower')
    for mat in list(bpy.data.materials):
        kind=mat.name.split('.')[0]
        if kind not in ('brick','render','Road','paving','block','glass','Grass','roof'):
            continue
        if kind=='render':
            siding=mat.copy()
            siding.name='Timber siding'
            weather_surface(siding,'timber',wet)
            for obj in scene.objects:
                if obj.type=='MESH' and obj.active_material==mat:
                    # Each box has 12 triangles. Choose a finish per house, never per triangle.
                    obj.data.materials.append(siding)
                    for face in obj.data.polygons:
                        if ((face.index//12)+int(obj.name[-1] if obj.name[-1].isdigit() else 0))%4==1:
                            face.material_index=1
        weather_surface(mat,'snow' if kind=='Road' and scene['Weather']=='snow' else kind,wet)
