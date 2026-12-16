"""Blender 5 action curves and cyclic pedestrian vertex poses."""
from base64 import b64decode
import bpy
import numpy as np
from mathutils import Matrix


def unpack(s, columns, dtype='<f4'):
    return np.frombuffer(b64decode(s), dtype=dtype).reshape(-1, columns)


def transform(values):
    return Matrix(np.asarray(values).reshape(4, 4).T.tolist())


def curve(owner, path, index, values, step=False):
    samples = np.asarray(values, dtype=np.float32)
    if len(samples) < 2:
        return
    data = owner.animation_data_create()
    if data.action is None:
        data.action = bpy.data.actions.new(owner.name + ' | DriveSafe')
    fc = data.action.fcurve_ensure_for_datablock(owner, path, index=index)
    # Preserve both ends of a hold, e.g. the pause before the hazard.
    changes = np.abs(np.diff(samples)) > 1e-7
    use = np.r_[True, changes] | np.r_[changes, True]
    points = np.column_stack((np.flatnonzero(use)+1, samples[use])).astype('f')
    fc.keyframe_points.add(len(points))
    fc.keyframe_points.foreach_set('co', points.ravel())
    for k in fc.keyframe_points:
        k.interpolation = 'CONSTANT' if step else 'LINEAR'
    fc.update()


def animate(obj, info):
    obj.rotation_mode = 'QUATERNION'
    obj.matrix_basis = transform(info['transform'])
    if 'motion' in info:
        keys = []
        previous = None
        for values in unpack(info['motion'], 16):
            pos, q, scale = transform(values).decompose()
            if previous is not None and previous.dot(q) < 0:
                q.negate()
            previous = q
            keys.append([*pos, *q, *scale])
        channels = np.asarray(keys, dtype='f').T
        for path, begin, end in [('location', 0, 3), ('rotation_quaternion', 3, 7), ('scale', 7, 10)]:
            for index, col in enumerate(channels[begin:end]):
                if np.ptp(col) > 1e-6:
                    curve(obj, path, index, col)
    if 'visible' in info:
        for prop in ['hide_render', 'hide_viewport']:
            curve(obj, prop, 0, 1-np.array(info['visible']), True)


def gait(obj, info, project):
    cycle = project['walks'][info['gait']]
    for i, pose in enumerate(cycle['poses']):
        key = obj.shape_key_add(name='Waiting' if not i else f'Stride {i:02}', from_mix=False)
        key.data.foreach_set('co', unpack(pose, 3).ravel())
        key.interpolation = 'KEY_LINEAR'
        if not i:
            obj.data.shape_keys.use_relative = False
    morphs = obj.data.shape_keys
    start = info.get('trigger', 0)
    speed = 1 if 'trigger' in info else .86
    t = np.arange(project['frames']) / project['fps'] - start
    phase = ((t*speed) % cycle['period']) / cycle['period']
    at = np.where(t <= 0, 0, 10 + (len(cycle['poses'])-2)*10*phase)
    curve(morphs, 'eval_time', 0, at)
