"""Packed textures, physical surface finishes and lens-distance haze."""
import bpy
import math
from base64 import b64decode
from animation import curve


def inputs(node, **values):
    for key, val in values.items():
        node.inputs[key.replace('_',' ')].default_value = val


def load_images(project, directory):
    images = {}
    for key, text in project['images'].items():
        path = directory / f'texture-{key}.png'
        path.write_bytes(b64decode(text))
        image = bpy.data.images.load(str(path))
        image.pack()
        image.filepath = '//textures/'+path.name
        images[key] = image
    return images


def surface_factory(project, directory):
    images = load_images(project, directory)
    cache = {}
    weather = project['weather']
    wet = weather in ('rain','shower')
    dark = weather in ('night','dusk')
    horizon = project['horizon']

    def surface(info, mesh):
        name = info['name']
        key = (info['material'], name, bool(mesh.color_attributes))
        if key in cache and 'lamps' not in info:
            return cache[key]
        src = project['materials'][str(info['material'])]
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        tree = mat.node_tree
        tree.nodes.clear()
        wire = tree.links.new
        def node(kind, x, y):
            item = tree.nodes.new('ShaderNode'+kind)
            item.location = (x, y)
            return item
        def multiply(a,b,x):
            mix = node('MixRGB', x, 300)
            mix.blend_type = 'MULTIPLY'
            mix.inputs[0].default_value = 1
            wire(a,mix.inputs[1])
            wire(b,mix.inputs[2])
            return mix.outputs[0]
        out = node('OutputMaterial', 880, 170)
        bsdf = node('BsdfPrincipled', 210, 300)
        base = node('RGB',-1210,270)
        base.outputs[0].default_value = (*src['color'],1)
        color = base.outputs[0]
        rough = src.get('rough',.72)
        if name in ('glass','Road','paving'):
            rough = .12 if name=='glass' else .23 if wet else .78
        inputs(bsdf,Roughness=rough)
        if name=='glass':
            inputs(bsdf, Metallic=.4, Coat_Weight=.32)
        if mesh.color_attributes:
            vertex = node('VertexColor',-1210,90)
            vertex.layer_name = 'Tint'
            color = multiply(color, vertex.outputs['Color'], -980)
        if src.get('image') is not None:
            texture = node('TexImage',-1050,-120)
            texture.image = images[str(src['image'])]
            color = multiply(color,texture.outputs[0],-720)
            if src['alpha'] > 0:
                alpha = node('Math',-500,-200)
                alpha.operation = 'GREATER_THAN'
                alpha.inputs[1].default_value = src['alpha']
                wire(texture.outputs['Alpha'],alpha.inputs[0])
            if name in ('brick','render','Road','roof','paving','Grass'):
                bump = node('Bump',-190,-90)
                inputs(bump,Strength=.31,Distance=.025 if name!='Road' else .006)
                wire(texture.outputs[0],bump.inputs['Height'])
                wire(bump.outputs['Normal'],bsdf.inputs['Normal'])
        if name=='Road' and weather=='snow':
            coord = node('TexCoord',-1630,800)
            separate = node('SeparateXYZ',-1430,800)
            wire(coord.outputs['UV'],separate.inputs[0])
            bands = separate.outputs[0]
            for i,(op,c) in enumerate([('ABSOLUTE',0),('SUBTRACT',.41875),('ABSOLUTE',0),('SUBTRACT',.1975),('ABSOLUTE',0)]):
                m = node('Math',-1250+i*175,800)
                m.operation=op
                wire(bands,m.inputs[0])
                m.inputs[1].default_value=c
                bands=m.outputs[0]
            ramp = node('MapRange',-360,820)
            inputs(ramp,From_Min=.026,From_Max=.122)
            wire(bands,ramp.inputs[0])
            snow = node('MixRGB',-110,680)
            wire(ramp.outputs[0],snow.inputs[0])
            wire(color,snow.inputs[1])
            snow.inputs[2].default_value=(.72,.8,.93,1)
            color=snow.outputs[0]
        if 'jacket' in info:
            rgb=info['jacket']
            tint=[((rgb>>shift & 255)/255)**2.2*2.6 for shift in [16,8,0]]
            mask=node('SeparateColor',-620,660)
            mask.mode='HSV'
            wire(color,mask.inputs[0])
            strength=node('MapRange',-420,660)
            inputs(strength,From_Min=.15,From_Max=.38,To_Min=1,To_Max=0)
            wire(mask.outputs[1],strength.inputs[0])
            coat=node('MixRGB',-190,650)
            coat.blend_type='MULTIPLY'
            wire(strength.outputs[0],coat.inputs[0])
            wire(color,coat.inputs[1])
            coat.inputs[2].default_value=(*tint,1)
            color=coat.outputs[0]
        wire(color,bsdf.inputs['Base Color'])
        if 'lamps' in info:
            lamp = node('RGB',-100,-440)
            values = [((c>>16)/255, ((c>>8)&255)/255, (c&255)/255) for c in info['lamps']]
            for index in range(3):
                curve(tree,lamp.outputs[0].path_from_id('default_value'),index,[v[index]**2.2 for v in values],True)
            wire(lamp.outputs[0],bsdf.inputs['Emission Color'])
            inputs(bsdf,Emission_Strength=5.)
        elif 'gait' in info or src['alpha']>0:
            wire(color,bsdf.inputs['Emission Color'])
            inputs(bsdf,Emission_Strength=.32 if 'gait' in info else .12 if dark else .45)
        elif src['lit'] or name in ('light','glass'):
            wire(color,bsdf.inputs['Emission Color'])
            inputs(bsdf,Emission_Strength=(5 if name=='light' else .72) if dark else .14)
        elif 'emission' in src and any(src['emission']):
            inputs(bsdf,Emission_Color=(*src['emission'],1),Emission_Strength=1.3 if dark else .04)
        depth = node('CameraData',-40,-760)
        fade = node('MapRange',210,-720)
        fade.interpolation_type='SMOOTHSTEP'
        inputs(fade,From_Min=project['fog']*.14,From_Max=project['fog'])
        wire(depth.outputs['View Distance'],fade.inputs['Value'])
        haze = node('Emission',440,-330)
        inputs(haze,Color=(*horizon,1),Strength=.86)
        mix = node('MixShader',650,160)
        wire(fade.outputs[0],mix.inputs[0])
        wire(bsdf.outputs[0],mix.inputs[1])
        wire(haze.outputs[0],mix.inputs[2])
        if src['alpha'] > 0:
            mask=node('MixShader',890,150)
            clear=node('BsdfTransparent',650,-190)
            wire(alpha.outputs[0],mask.inputs[0])
            wire(clear.outputs[0],mask.inputs[1])
            wire(mix.outputs[0],mask.inputs[2])
            out.location.x=1110
            wire(mask.outputs[0],out.inputs[0])
        else:
            wire(mix.outputs[0],out.inputs[0])
        if 'lamps' not in info:
            cache[key]=mat
        return mat
    return surface
