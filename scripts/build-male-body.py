"""Sculpt the men's bind mesh while retaining the approved action and contact surfaces."""
from pathlib import Path
import json
import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / "art/characters/shared-cast"
config = json.loads((MASTER / "cast.json").read_text())


def fade(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t*t*(3-2*t)


def sculpt(points):
    # Millimetres, with the chest facing negative X. The scalar fields use
    # rest coordinates so coincident vertices on different seams move together.
    x, y, z = points.T * 1000
    w = abs(y)
    upper = fade(445, 580, z) * fade(928, 885, z)
    arm = fade(127, 161, w)
    shoulder = fade(610, 813, z)
    rib = fade(522, 758, z)

    # A wider clavicular arch, lats and deltoids with a gradual return
    # through the elbow to the fixed wrist. Keep the inner arm clear.
    lateral = w * (.166 + .036*rib) * (1-arm)
    lateral += arm * (11 + 19*shoulder + .18*(w-191)*shoulder)
    dy = upper * lateral
    dx = upper * arm * (x-6) * (.12 + .09*shoulder)
    dz = upper * fade(114, 182, w) * shoulder * 14

    # Blend pectorals into the sternum and reduce the forward arc of the
    # abdomen without flattening the ribs or pushing the back into the seat.
    front = fade(-52, -153, x)
    pec = np.exp(-((z-734)/89)**2)
    dx += upper * front * (25 + 25*pec - 3*pec*np.exp(-((w-64)/37)**2))
    dx -= front * np.exp(-((z-816)/44)**2) * (1-arm) * 16
    dx += upper * fade(-15, 60, x) * (1-arm) * (13 + 4*shoulder)

    # Taper the iliac crest and outside of the thigh. Anchor the inner
    # seat patch, knees, shoes and hands at the original rest positions.
    hip = fade(30, 305, z) * fade(573, 442, z) * fade(99, 192, w) * fade(248, 211, w)
    dy -= 26 * hip
    calf = fade(-354, -195, z) * fade(-50, -123, z)
    dx += calf * (x-24)*.09
    dy += calf * (w-164)*.07
    return points + np.stack((dx, np.sign(y)*dy, dz), axis=1) / 1000


bpy.ops.wm.open_mainfile(filepath=str(ROOT / config["sourceBlend"]))
body = bpy.data.objects["june"]
mesh = body.data
rest = np.array([v.co[:] for v in mesh.vertices])
positions = sculpt(rest)
# Transport the authored facet normals by the inverse transpose of the local
# deformation gradient. No bone transforms or weights are part of this edit.
step = .0001
jacobian = np.stack([(sculpt(rest+axis)-sculpt(rest-axis))/(2*step) for axis in np.eye(3)*step], axis=2)
assert np.min(np.linalg.det(jacobian)) > .1, "Folded bind mesh"
indices = np.array([loop.vertex_index for loop in mesh.loops])
normals = np.array([n.vector[:] for n in mesh.corner_normals])
normals = np.einsum('nji,nj->ni', np.linalg.inv(jacobian)[indices], normals)
normals /= np.linalg.norm(normals, axis=1, keepdims=True)
# Retain the original pattern coordinates for garment mapping and independent
# grip/collision region selection on either body.
pattern = mesh.attributes.new("pattern", "FLOAT_VECTOR", "POINT")
pattern.data.foreach_set("vector", rest.astype(np.float32).ravel())
mesh.vertices.foreach_set("co", positions.astype(np.float32).ravel())
mesh.update()
mesh.normals_split_custom_set(normals.tolist())
# A compact table of pairs in GLB axes lets the independent export check
# replay the sculpt on the approved GLB, even without the build directory.
def gltf(coords):
    return coords[:, [0, 2, 1]].astype('<f4') * np.array([1, 1, -1], dtype='<f4')


before, after = gltf(rest), gltf(positions)
changed = np.any(before != after, axis=1)
pairs = np.column_stack((before[changed], after[changed]))
np.unique(pairs, axis=0).tofile(MASTER / 'male-bind-map.bin')
mesh.name = "Male rowing body"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(MASTER / "male-body.blend"))
