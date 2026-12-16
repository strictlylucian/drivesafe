"""Convert Three geometry and linked instance batches to native Blender meshes."""
import bpy
import numpy as np
from animation import unpack, transform


def transfer(points, faces, uv, rgb, normals, name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.tolist(), [], faces.tolist())
    if uv is not None:
        layer = mesh.uv_layers.new(name='UVMap', do_init=False)
        layer.data.foreach_set('uv', np.ascontiguousarray(uv[faces.ravel()], dtype='f').ravel())
    if rgb is not None:
        rgba = np.ones((len(points), 4), dtype='f')
        rgba[:, :3] = rgb
        color = mesh.color_attributes.new(name='Tint', type='FLOAT_COLOR', domain='POINT')
        color.data.foreach_set('color', rgba.ravel())
    # Some simplified GLB meshes contain degenerate triangles. Sanitize
    # topology before Blender computes its corner-normal space.
    mesh.validate(clean_customdata=False)
    mesh.update()
    if normals is not None:
        mesh.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
        mesh.normals_split_custom_set_from_vertices(normals.tolist())
    mesh.update()
    return mesh


def arrays(data, name):
    points = unpack(data['points'], 3)
    faces = unpack(data['faces'], 3, '<u4') if data.get('faces') else np.arange(len(points)).reshape(-1, 3)
    normals = unpack(data['normal'], 3) if 'normal' in data else None
    uv = unpack(data['uv'], 2) if 'uv' in data else None
    if name in ['Grass', 'Road']:
        uv = uv*.25
    rgb = unpack(data['rgb'], 3) if 'rgb' in data else None
    return points, faces, uv, rgb, normals


def architecture(data, instances, name):
    # Group roadside components in short editable sections. Map tiled
    # surfaces in metres so different-sized walls share a brick scale.
    p, f, uv, _, normal = arrays(data, name)
    matrices = instances[:, :16].reshape(-1, 4, 4).transpose(0, 2, 1)
    size = np.linalg.norm(matrices[:, :3, :3], axis=1)
    local = p[None, :, :]*size[:, None, :]
    world = p @ matrices[:, :3, :3].transpose(0, 2, 1) + matrices[:, None, :3, 3]
    faces = f[None, :, :]+np.arange(len(matrices))[:, None, None]*len(p)
    colours = np.repeat(instances[:, 16:], len(p), axis=0)
    coords = None
    if name in ('brick','render'):
        coords = np.stack((local[:, :, 0]+local[:, :, 2], -local[:, :, 1]), axis=2)*.5
    if name=='glass':
        coords=np.broadcast_to(uv,(len(instances),len(p),2))
    if name == 'roof':
        along = np.where(abs(normal[None, :, 2]) > .8, local[:, :, 0], local[:, :, 2])
        coords = np.stack((along, -local[:, :, 1]*1.72), axis=2)*.5
    if name == 'paving':
        coords = world[:, :, [0, 2]]*.5
    if coords is not None:
        coords = coords.reshape(-1, 2)
    return transfer(world.reshape(-1, 3), faces.reshape(-1, 3), coords, colours, None, name)


def make_mesh(data, name, skin=False):
    p, faces, uv, rgb, normals = arrays(data, name)
    return transfer(p, faces, uv, rgb, None if skin else normals, name)


def linked_instances(info, data, parent, group, surface, library):
    name = info['name']
    instances = unpack(info['instances'], 19)
    if name in ['brick','render','block','glass','roof','light','paving']:
        mesh = architecture(data, instances, name)
        mesh.materials.append(surface(info, mesh))
        obj = bpy.data.objects.new(name, mesh)
        group.objects.link(obj)
        obj.parent = parent
        return
    if info['mesh'] not in library:
        mesh = make_mesh(data, name)
        mesh.materials.append(surface(info, mesh))
        library[info['mesh']] = mesh
    mesh = library[info['mesh']]
    for row in instances:
        obj = bpy.data.objects.new(name, mesh)
        group.objects.link(obj)
        obj.parent = parent
        obj.matrix_basis = transform(row[:16])
        obj.color = (*row[16:], 1)
