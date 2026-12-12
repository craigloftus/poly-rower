"""Build June from hand-placed turnaround landmarks in Blender.

blender -b --factory-startup --python-exit-code 1 --python scripts/build-june-head.py
Use -- --character=kai (or sol, ada, finn) for another portrait.
Append -- output.glb --bust for a standalone portrait with review shoulders.
"""

import hashlib
import itertools
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import cast_portraits as portraits

raw_args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
bust_mode = "--bust" in raw_args
pos_args = [a for a in raw_args if not a.startswith("--")]
character = next((a.split("=")[1] for a in raw_args if a.startswith("--character=")), "june")
master = ROOT / "art/characters/shared-cast"
settings = next(c for c in json.loads((master / "cast.json").read_text())["characters"] if c["id"] == character)
donor = master / f"{character}-head.glb"
dst_glb = Path(pos_args[0]).resolve() if pos_args else donor
dst_glb.parent.mkdir(parents=True, exist_ok=True)
DONOR_SCALE = 0.300
HEAD_CUT = settings["headCut"]


def srgb_to_lin_scalar(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_lin(h):
    h = h.lstrip("#")
    return tuple(srgb_to_lin_scalar(int(h[i : i + 2], 16) / 255.0) for i in (0, 2, 4)) + (1.0,)


def hex_to_srgb_arr(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)], dtype=np.float32)


def np_smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def make_mat(name, hex_col, roughness=0.82, metallic=0.0, use_vcol=False):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if use_vcol:
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Col"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = hex_to_lin(hex_col)
    return m


# Coordinates are (distance from front centreline, left-profile column, row)
# on the 512 px crops. Keep the original donor's scale and neck plane.
UNIT = 460
CUT_LOCAL_Z = (258 - 340) / UNIT


def point(x, depth, row):
    return Vector((x, depth - 262, 258 - row)) / UNIT


def mirror(row):
    return [(-x, d, y) for x, d, y in row]


def circle(row):
    return row + row[:1]


class Surface:
    """Weld adjacent patches by their shared landmarks, including the midline."""

    def __init__(self):
        self.bm = bmesh.new()
        self.vertices = {}
        self.tones = []

    def face(self, corners, tone=1):
        verts = []
        for p in dict.fromkeys(corners):
            if p not in self.vertices:
                self.vertices[p] = self.bm.verts.new(point(*p))
            verts.append(self.vertices[p])
        if len(verts) >= 3:
            self.bm.faces.new(verts)
            self.tones.append(tone)

    def strip(self, a, b, tone=1):
        # Unequal rows let the lip and lid loops end at broad cheek planes.
        i = j = 0
        while i < len(a) - 1 or j < len(b) - 1:
            u, v = (i + 1) * (len(b) - 1), (j + 1) * (len(a) - 1)
            if i == len(a) - 1 or (
                j < len(b) - 1 and (v < u or (u == v and math.dist(a[i], b[j + 1]) < math.dist(a[i + 1], b[j])))
            ):
                self.face([a[i], b[j], b[j + 1]], tone)
                j += 1
            else:
                self.face([a[i], b[j], a[i + 1]], tone)
                i += 1

    def rows(self, *rows, tone=1):
        for a, b in itertools.pairwise(rows):
            self.strip(a, b, tone)

    def finish(self, name, material, smooth=0):
        bm = self.bm
        if not name.startswith(("Eye_", "JuneSkin")):
            assert all(e.is_manifold for e in bm.edges), name
        tree = BVHTree.FromBMesh(bm)
        bm.faces.ensure_lookup_table()
        crossings = [
            (i, j)
            for i, j in tree.overlap(tree)
            if i < j and not set(bm.faces[i].verts).intersection(bm.faces[j].verts)
        ]
        assert not crossings, (name, crossings[:3])
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        mesh.materials.append(material)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        mesh.update()
        if smooth:
            for f in mesh.polygons:
                f.use_smooth = True
            normals = [
                f.normal.lerp(mesh.vertices[mesh.loops[i].vertex_index].normal, smooth).normalized()
                for f in mesh.polygons
                for i in f.loop_indices
            ]
            mesh.normals_split_custom_set(normals)
        return obj


# The eyes share their contour with the skin. The convex centre sits behind
# the upper lash, with the outside corner receding around the temple.
upper = [
    (17.4, 164.6, 222.7),
    (20.4, 164, 215.6),
    (23.9, 163.6, 210),
    (28.6, 165.7, 207.9),
    (35, 168, 206.55),
    (41, 171.1, 207.2),
    (46.5, 175.2, 209.15),
    (50.8, 180.5, 212.1),
    (53, 185, 214.6),
]
lower = [
    upper[0],
    (20.2, 164.8, 223.6),
    (25.5, 166, 224.4),
    (30, 167.3, 224.9),
    (36, 169.1, 225.2),
    (42, 173.8, 224.5),
    (47, 178.5, 221.6),
    (50.7, 182.4, 218.4),
    upper[-1],
]
brow = [(0, 138.4, 187), (17, 148, 185), (31, 154.5, 182.6), (45, 166, 183.5), (59, 184, 191), (68, 195, 196)]
cheek = [
    (0, 146.9, 217.5),
    (6, 147.8, 219.5),
    (16, 157, 229),
    (33, 165, 235),
    (52, 176, 235),
    (65, 189, 229),
    (71, 202, 220),
]
side = [(76, 213, 204), (79, 229, 192), (76, 251, 181), (65, 278, 178), (40, 301, 177), (0, 307, 175)]
temple = [(75, 215, 237), (77, 231, 230), (75, 261, 222), (64, 284, 217), (39, 303, 212), (0, 309, 211)]
forehead = [
    (0, 145.2, 158),
    (24, 149, 157),
    (45, 158.5, 157),
    (57, 174, 151),
    (69, 188, 154),
    (79, 212, 152),
    (78, 237, 150),
    (66, 266, 145),
    (44, 285, 142),
    (0, 295, 140),
]
scalp = [
    (0, 155, 135),
    (29, 160, 131),
    (51, 170, 127),
    (64, 190, 123),
    (67, 216, 120),
    (59, 243, 118),
    (36, 265, 118),
    (0, 272, 116),
]
ridge = [(0, 141, 197), (13, 147, 196), (26, 157, 196.7), (41, 166.7, 196), (56, 181, 199), (65, 192, 204)]
sill = [
    (13, 156, 224),
    (23, 164.4, 229.3),
    (35, 169.3, 231),
    (47, 176.5, 228.7),
    (56, 184, 222),
    (61, 191, 214),
]
bridge = [(0, 145, 211), (7, 148.5, 212), (16, 158.5, 209)]
# The tip breaks at the two small high points either side of the midline.
# The return under the septum is a separate plane from the nostril wings.
nose = [(0, 133, 235.5), (6, 135.3, 236.4), (12, 145, 238.5), (15.3, 151, 241)]
tip = [(0, 121.3, 250.2), (5.5, 123.4, 249), (11.3, 134.6, 251), (16.4, 147.6, 251.8)]
ala = [(0, 122.8, 254.4), (5, 125.5, 253.5), (11.7, 136.4, 254.4), (16.7, 146.5, 255.5)]
nostril = [(0, 125.2, 257), (4.7, 132, 260.7), (9.3, 137.6, 259.4), (13.2, 144, 259.5), (15.8, 148, 258.3)]
base = [(0, 137.8, 264.7), (4.4, 138.9, 264.4), (10.5, 144, 261.7), (14.4, 147, 260.8)]
crease = [(17.7, 152.1, 248), (17.9, 152.1, 255.7), (17.3, 151, 260), (17, 150, 262.4)]
apple = [(34, 163.5, 249), (51, 174, 258), (64.5, 201, 261), (72, 222, 250)]
# Two matching edge paths define the long mandibular bevel. Its front
# plane runs from the chin to the angle below the ear, then turns up.
mandible = [
    (0, 146.6, 320.3),
    (11, 150.7, 320.6),
    (18, 163, 320.5),
    (44, 201, 299),
    (55.5, 216, 288),
    (60, 236.5, 281.5),
    (68.5, 244, 254.8),
]
jaw = [
    (0, 160, 324.7),
    (10, 158, 324),
    (18, 166, 322.8),
    (39, 207, 304.7),
    (48, 224, 296),
    (54.5, 242, 286.5),
    (65, 250, 257),
    (61, 270, 255),
    (37, 288, 254),
    (0, 294, 253),
]
corner = (32, 168, 274.9)
smile = [
    (0, 141.65, 283.3),
    (7, 142.4, 282.6),
    (16, 148.5, 281.2),
    (25, 159.5, 279),
    (29, 165.5, 277.1),
    corner,
]
bow = [(0, 136.5, 278.1), (6.4, 136, 276.4), (16, 144.2, 277.4), (25, 156.9, 278.7), (29, 164.6, 276.6), corner]
pillow = [(0, 139.1, 290.8), (8, 141, 290.2), (16, 148, 287), (24, 158.5, 281.5), (29, 165, 277.8), corner]
chin = [(0, 146.1, 298.8), (9, 149, 298.8), (21, 159, 296.4), (33, 174, 292.8), (46.8, 182, 271.3)]
pad = [(0, 144.2, 315.6), (11, 148, 315.6), (23, 165, 312.5), (35, 186, 304.5)]
throat = [
    (0, 202, 315.5),
    (14, 204.5, 315.5),
    (28, 213, 311),
    (37, 225, 303),
    (42, 241, 293),
    (45, 253, 280),
    (43, 267, 274),
    (35, 277, 271),
    (21, 284, 269),
    (0, 287, 268),
]


def ellipse(width, front, back, row):
    return [
        (width * math.sin(t) if i not in (0, 9) else 0, (front + back - (back - front) * math.cos(t)) / 2, row)
        for i, t in enumerate(np.linspace(0, math.pi, 10))
    ]


neck = ellipse(43, 209, 299, 340)
# The eyelid crease and the lip just inside it turn around the orbital rim.
upper_lid = [
    (21, 161.5, 206),
    (27, 163, 203.6),
    (35, 168, 202.4),
    (44, 175.8, 203.5),
    (52, 183, 207.6),
    sill[-1],
]
lid_roll = [
    (22, 161.9, 208),
    (27, 162, 205.1),
    (35, 165.7, 204.2),
    (42, 170.8, 204.4),
    (49, 178.5, 207.9),
    (54, 185.7, 212.3),
]
waterline = [
    lower[0],
    (24, 164.6, 225.6),
    (34, 168.5, 226.9),
    (42, 173.1, 226.2),
    (48, 178.4, 223.4),
    (52, 183, 219.7),
    lower[-1],
]
philtrum = [(0, 138, 270.5), (7, 139, 269), (17, 148, 267), (27, 158, 268), corner]
skin = Surface()
neck_faces = []
for sign in (1, -1):

    def patch(*rows, sign=sign):
        skin.rows(*(rows if sign == 1 else map(mirror, rows)))

    patch([(0, 210, 105)], scalp, forehead, brow + side)
    patch(brow, ridge)
    patch(ridge[:3], bridge, cheek[:2] + [sill[0]])
    patch(ridge[2:], upper_lid, lid_roll, upper[2:])
    patch([sill[-1]], [lid_roll[-1], upper[-1]])
    patch([ridge[2], bridge[-1]], [upper_lid[0], lid_roll[0], upper[2]])
    patch([bridge[-1], sill[0]], upper[2::-1])
    patch(lower, waterline, sill)
    patch(sill, cheek[2:-1])
    patch([ridge[-1], sill[-1], cheek[-2]], [cheek[-1]])
    patch([ridge[-1], brow[-1]], [cheek[-1]])
    patch(brow[-1:] + side[:2], cheek[-1:] + temple[:2])
    patch(side[3:], temple[3:])
    patch(cheek[:2] + [sill[0], cheek[2]], nose, tip, ala, nostril)
    patch(nostril[:2], [(0, 130.2, 260.4), (4.3, 135.3, 262.1)], base[:2])
    patch([nostril[1], (4.3, 135.3, 262.1), base[1]], [nostril[2]])
    patch(nostril[2:], base[1:])
    patch(cheek[2:] + [temple[0]], [nose[-1]] + apple)
    patch([nose[-1], tip[-1], ala[-1], nostril[-1], base[-1]], [nose[-1]] + crease)
    patch([nose[-1]] + crease, [apple[0], (32, 164, 264.5)])
    patch([apple[0], (32, 164, 264.5), corner], [apple[1]])
    patch(
        base + [crease[-1], (32, 164, 264.5)],
        philtrum,
    )
    patch(philtrum, bow, smile)
    patch(
        smile,
        [(0, 140.4, 286.5), (8, 141.25, 286.2), (16, 149, 284), (24, 158.4, 280.5), corner],
        pillow,
        chin[:4],
    )
    patch([corner, chin[3]], [apple[1], chin[-1]])
    patch(temple[:2], [apple[-1]])
    patch(apple[1:], [chin[-1]] + mandible[4:6])
    patch([apple[-1], temple[1]], mandible[5:])
    patch(temple[3:], jaw[7:])
    patch(chin[:4], pad, mandible[:4])
    patch([chin[-1], chin[3], pad[-1]], mandible[4:2:-1])
    patch(mandible, jaw[:7])
    first = len(skin.bm.faces)
    patch(jaw, throat, neck)
    neck_faces.extend(range(first, len(skin.bm.faces)))
    if bust_mode:
        patch(
            neck,
            ellipse(49, 208, 301, 356),
            [
                (0, 191, 383),
                (20, 193, 375),
                (39, 202, 368),
                (61, 214, 364),
                (78, 236, 369),
                (76, 265, 370),
                (65, 287, 364),
                (48, 303, 363),
                (29, 313, 366),
                (0, 316, 365),
            ],
            [
                (0, 169, 413),
                (18, 167, 402),
                (48, 176, 398),
                (89, 198, 400),
                (129, 225, 393),
                (117, 271, 389),
                (97, 307, 380),
                (67, 322, 379),
                (34, 331, 377),
                (0, 334, 374),
            ],
            [
                (0, 166, 421),
                (21, 164, 407),
                (57, 172, 402),
                (102, 197, 405),
                (131, 224, 410),
                (121, 275, 397),
                (98, 317, 395),
                (69, 337, 389),
                (39, 343, 387),
                (0, 347, 386),
            ],
            ellipse(106, 152, 343, 429),
            ellipse(57, 155, 254, 460),
            [(0, 170, 469)],
        )

# Ear in left-profile coordinates. The shell turns in along the upper rim.
# The tragus cuts across the lower opening, leaving a single broad concha.
ear = [
    (73.8, 245.5, 213),
    (78.1, 251, 210),
    (82.5, 259, 202.5),
    (84.2, 269.5, 199.7),
    (88.9, 278.4, 202.3),
    (90.1, 286.1, 213.4),
    (90.8, 286, 231.7),
    (87.1, 279.4, 243.1),
    (83, 273.9, 249.6),
    (77.2, 263.9, 257.7),
    (73.9, 252, 260),
    (71.5, 244, 255),
    (73.2, 245, 245),
    (74.4, 243, 231),
]
rim = [
    (78.6, 246, 213),
    (80.9, 252, 210),
    (84, 259.5, 203.5),
    (88.2, 269.4, 201.2),
    (91.7, 277.9, 203.7),
    (92.7, 284.9, 213.9),
    (91.3, 284.8, 231.2),
    (89.3, 278.9, 242.1),
    (84.5, 272.9, 248.1),
    (80.1, 263.9, 256.2),
    (78.8, 252.5, 257.8),
    (77.1, 244, 254.4),
    (77.9, 246, 243.9),
    (79, 244, 230),
]
# Start at the root of the helix and follow the visible ridge. Each
# corner is shared by the two planes either side of the fold.
ridge_ear = [
    (80.3, 246, 224),
    (82.4, 253, 216),
    (85.1, 258.5, 209),
    (89.3, 267.9, 207.5),
    (90.7, 277.4, 208),
    (91, 283.4, 213.9),
    (88.9, 278.9, 232.2),
    (87.4, 275.4, 238.7),
    (83.3, 269.4, 242.7),
    (82.2, 262.9, 244.8),
    (82.9, 252, 245.4),
    (83.4, 248, 242.9),
    (83.2, 255, 237.4),
    (84.6, 257, 233.9),
    (83.7, 253.5, 225.9),
]
# The crescent beneath the helix, the fork above the bowl and the lobe
# have different edge flows. Triangles terminate at the fold junctions.
notch = (84.2, 257.5, 219.9)
fork = (85.8, 260.5, 214)
upper_fork = (82.8, 264.5, 212)
crease_top = (84.7, 275.9, 211.4)
scapha = (84.9, 277.9, 223.9)
antihelix = [
    (85, 266.4, 220.9),
    (85.3, 271.4, 222.9),
    (83.9, 274.4, 230.3),
    (83.1, 271.9, 237.8),
    (80.8, 265.9, 242.3),
]
floor = [
    (80.0, 259, 227.9),
    (81.5, 269.9, 230.8),
    (79.5, 267.9, 236.8),
    (78.8, 264.9, 241.8),
    (81.3, 252, 243.9),
]
for side_rows in (lambda r: r, mirror):

    def join(*rows, orient=side_rows):
        skin.rows(*map(orient, rows))

    h = ridge_ear
    join(circle(ear), circle(rim))
    join(rim[:6], h[:6])
    join(rim[5:10], h[5:10])
    join(rim[9:13], h[9:12])
    join(rim[12:] + rim[:1], h[11:] + h[:1])
    join([h[0], h[1]], [notch])
    join([h[1], h[2]], [notch, fork])
    join(h[2:4], [fork])
    join(h[3:5], [fork, upper_fork, crease_top])
    join(h[4:7], [crease_top, scapha])
    join([notch, fork, upper_fork, crease_top], [notch, (83.9, 266.9, 216.9)])
    join([notch, (83.9, 266.9, 216.9), crease_top, scapha], [notch] + antihelix[:2])
    join([scapha] + h[6:10], antihelix[1:])
    join([notch] + antihelix, floor[:4])
    join([h[0], h[14]], [notch])
    join([notch, h[14], h[13]], floor[:1])
    join([h[13], h[12], h[11]], floor[:1] + floor[4:])
    join(floor[:2], floor[-1:2:-1])
    join(floor[1:3], floor[3:4])
    join(h[9:12], [antihelix[-1], floor[3], floor[4]])
    socket = [side[1], side[2], side[3], temple[3], jaw[7], jaw[6], mandible[-1], temple[1]]
    root = [
        (75, 241, 210),
        (74, 252, 201),
        (70, 266, 199),
        (66, 273, 212),
        (62, 271, 237),
        (66, 256, 249),
        (70, 243, 249),
        (75, 240, 231),
    ]
    join(circle(socket), circle(root))
    join(root[:3], ear[:4])
    join(root[2:5], ear[3:8])
    join(root[4:7], ear[7:12])
    join(root[6:] + root[:1], ear[11:] + ear[:1])

# Eyelid edges match the lenses exactly. Only the donor has a neck opening.
open_edges = set()
for loop in [upper + lower[-2:0:-1], mirror(upper + lower[-2:0:-1])]:
    for a, b in zip(loop, loop[1:] + loop[:1]):
        open_edges.add(frozenset([skin.vertices[a], skin.vertices[b]]))
if not bust_mode:
    loop = neck + mirror(neck[-2:0:-1])
    for a, b in zip(loop, loop[1:] + loop[:1]):
        open_edges.add(frozenset([skin.vertices[a], skin.vertices[b]]))
assert {frozenset(e.verts) for e in skin.bm.edges if not e.is_manifold} == open_edges

skin_mat = make_mat(f"{character} · Skin", "#F1BD9C")
skin_obj = skin.finish("JuneSkin", skin_mat, 0.445)


def paint(material, pixels, *, occlusion=False):
    size = pixels.shape[0]
    label = " occlusion" if occlusion else " albedo"
    img = bpy.data.images.new(material.name + label, width=size, height=size, alpha=False)
    if occlusion:
        img.colorspace_settings.name = "Non-Color"
    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[:, :, :3] = pixels
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    tree = material.node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = img
    if occlusion:
        output = tree.nodes.new("ShaderNodeGroup")
        group = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        group.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
        output.node_tree = group
        tree.links.new(tex.outputs["Color"], output.inputs["Occlusion"])
    else:
        tree.links.new(tex.outputs["Color"], tree.nodes.get("Principled BSDF").inputs["Base Color"])


def uv_map(obj, project):
    mesh = obj.data
    uv = mesh.uv_layers.new(name="UVMap")
    for f in mesh.polygons:
        for i in f.loop_indices:
            p = mesh.vertices[mesh.loops[i].vertex_index].co * UNIT
            uv.data[i].uv = project(p.x, p.y + 262, 258 - p.z, f.center * UNIT)


def skin_uv(x, d, y, c):
    if abs(c.x) > 70 and c.y + 262 > 240 and 198 < 258 - c.z < 265:
        return ((d - 240 + 195) / 256, (298 - y) / 256)
    if y > 350 or y < 96:
        return (0.04, 0.04)
    if c.y + 262 > 214:
        # Side of the neck between the earlobe, hairline and jaw.
        return ((15 + 0.24 * (d - 214)) / 256, (32 + 0.22 * (260 - y)) / 256)
    # Unwrap the lateral cheek around the skull so freckles remain round
    # in profile without disturbing the central mouth and nose landmarks.
    extra = min(max(0, d - 171) * 0.43, 93 - abs(x)) if abs(x) > 40 else 0
    return ((x + math.copysign(extra, x) + 96) / 256, (350 - y) / 256)


uv_map(skin_obj, skin_uv)
# A separate strip in the skin atlas unwraps the return under the chin.
# Both sides of the neck share this island, away from the ear and cheek.
mesh = skin_obj.data
neck_uv = {
    tuple(round(a, 2) for a in p): ((209 + j * 20) / 256, (122 + i * 14) / 256)
    for j, row in enumerate((jaw, throat, neck))
    for i, p in enumerate(row)
}
for index in neck_faces:
    for i in mesh.polygons[index].loop_indices:
        p = mesh.vertices[mesh.loops[i].vertex_index].co * UNIT
        key = tuple(round(a, 2) for a in (abs(p.x), p.y + 262, 258 - p.z))
        mesh.uv_layers.active.data[i].uv = neck_uv[key]
v, u = np.mgrid[0:1024, 0:1024] / 4
x = abs(u - 96)
y = 350 - v
albedo = np.broadcast_to(hex_to_srgb_arr("#F1BD9C"), (*x.shape, 3)).copy()


def pigment(colour, amount):
    albedo[:] += (hex_to_srgb_arr(colour) - albedo) * amount[:, :, None]


def spot(cx, cy, w, h):
    return np.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2)


def curve(row):
    return np.interp(x, [p[0] for p in row], [p[2] for p in row])


if character == "june":
    pigment("#e57258", 0.57 * spot(46, 246, 36, 24) + 0.30 * spot(0, 245, 18, 20))
    pigment("#cb734f", 0.19 * spot(0, 253, 15, 14))
    pigment("#a74927", 0.33 * spot(16.6, 254.7, 1.25, 6.1))
    pigment("#b97453", 0.30 * spot(35, 225.5, 21, 2.6))
    pigment("#a25436", 0.48 * spot(35, 203, 28, 7))
    pigment("#8d4828", 0.57 * np.exp(-(((y - 202.4 - 0.018 * (x - 35) ** 2) / 0.85) ** 2)) * spot(35, 205, 19, 10))
    pigment("#a04b31", 0.29 * spot(122, 280, 24, 29))
    pigment("#85432b", 0.15 * spot(121, 286, 11.5, 12.5))
    # The warm colour inside the ear follows the opening, clear of the rim.
    ear_d = x + 141
    ear_y = y - 52
    outer = np.interp(ear_y, [220, 223, 230, 238, 242, 245], [257, 271, 274, 271, 266, 252])
    inner = np.interp(ear_y, [220, 226, 234, 238, 243, 245], [257, 253, 257, 255, 248, 252])
    edge = np.minimum(ear_d - inner, outer - ear_d)
    pigment("#a1512b", 0.32 * spot(127, 263.4, 9.2, 1.6))
    pigment("#af5632", 0.35 * np_smoothstep(-1.5, 1.2, edge))
    # Centre, radius and pigment of the distinct freckles measured on the front
    # view. Smaller speckles continue around the cheeks onto the temples.
    freckles = [
        (-0.9, 220.5, 0.56, 0.38),
        (-0.4, 223.0, 0.63, 0.57),
        (4.6, 223.0, 0.4, 0.38),
        (-2.9, 225.5, 0.49, 0.43),
        (2.6, 225.5, 0.75, 0.45),
        (-9.9, 226.0, 0.75, 0.56),
        (-5.4, 226.0, 0.94, 0.35),
        (8.6, 227.5, 0.85, 0.4),
        (11.6, 227.5, 0.49, 0.45),
        (-5.4, 228.0, 1.02, 0.43),
        (6.6, 229.0, 0.75, 0.38),
        (1.6, 229.5, 1.02, 0.7),
        (13.6, 231.5, 0.63, 0.42),
        (54.1, 231.5, 0.69, 0.36),
        (-54.4, 232.5, 0.85, 0.5),
        (-12.4, 232.5, 0.63, 0.51),
        (-0.9, 233.0, 0.69, 0.53),
        (-9.9, 233.5, 0.56, 0.35),
        (23.6, 233.5, 0.69, 0.5),
        (-50.9, 234.0, 0.49, 0.33),
        (8.6, 234.0, 0.56, 0.33),
        (51.6, 234.0, 0.63, 0.33),
        (37.6, 234.5, 0.75, 0.77),
        (46.1, 234.5, 0.85, 0.36),
        (-37.4, 235.5, 0.89, 0.71),
        (11.1, 235.5, 0.63, 0.33),
        (-28.4, 236.0, 0.63, 0.46),
        (-15.9, 236.0, 0.69, 0.57),
        (-3.9, 236.0, 0.69, 0.44),
        (6.1, 236.0, 0.69, 0.5),
        (-59.9, 236.5, 0.56, 0.36),
        (-48.4, 237.5, 0.8, 0.38),
        (19.1, 237.5, 0.63, 0.43),
        (-5.4, 238.0, 1.06, 0.35),
        (30.6, 238.0, 0.75, 0.78),
        (-39.9, 238.5, 0.69, 0.57),
        (-33.4, 238.5, 0.69, 0.41),
        (-24.9, 238.5, 0.75, 0.7),
        (-19.9, 238.5, 0.69, 0.36),
        (-51.9, 239.0, 0.8, 0.66),
        (49.6, 239.0, 0.69, 0.56),
        (2.1, 239.5, 0.69, 0.43),
        (26.1, 239.5, 0.8, 0.47),
        (40.6, 239.5, 0.69, 0.4),
        (24.1, 240.5, 0.69, 0.57),
        (6.6, 241.5, 0.69, 0.37),
        (36.6, 241.5, 0.63, 0.33),
        (-33.9, 243.0, 0.69, 0.38),
        (18.6, 243.0, 0.63, 0.33),
        (41.6, 243.0, 0.49, 0.36),
        (44.1, 243.0, 0.85, 0.4),
        (-42.9, 244.0, 0.75, 0.6),
        (50.1, 244.0, 0.75, 0.44),
        (55.1, 244.0, 0.63, 0.37),
        (22.6, 244.5, 0.63, 0.45),
        (-32.4, 245.0, 0.75, 0.34),
        (-25.4, 245.0, 0.8, 0.78),
        (-8.9, 245.5, 0.63, 0.33),
        (12.1, 246.5, 0.63, 0.32),
        (38.1, 246.5, 0.69, 0.7),
        (46.1, 246.5, 0.63, 0.38),
        (-38.9, 247.5, 0.75, 0.56),
        (31.1, 247.5, 0.75, 0.33),
        (-60.4, 249.0, 0.63, 0.36),
        (47.6, 249.5, 0.69, 0.44),
        (21.6, 250.5, 0.69, 0.49),
        (-55.4, 251.0, 0.69, 0.37),
        (30.1, 251.0, 0.69, 0.53),
        (-46.4, 254.0, 0.69, 0.51),
        (27.1, 254.5, 0.75, 0.32),
        (-29.9, 256.0, 0.69, 0.32),
        (47.1, 256.5, 0.69, 0.42),
        (-50.9, 257.0, 0.63, 0.33),
        (35.1, 259.5, 0.75, 0.33),
        (-40.9, 260.0, 0.75, 0.4),
    ]
    rng = np.random.default_rng(137)
    for _ in range(135):
        fx = rng.uniform(-82, 82)
        fy = rng.uniform(218, 242) + abs(fx) * 0.19
        if fy < min(230, 219 + abs(fx) * 0.8) or abs(fx) < 12:
            continue
        freckles.append((fx, fy, rng.uniform(0.25, 0.6), rng.uniform(0.19, 0.46)))
    for fx, fy, r, weight in freckles:
        cx, cy = round((fx + 96) * 4), round((350 - fy) * 4)
        region = np.s_[cy - 7 : cy + 8, cx - 7 : cx + 8]
        dx = (u[region] - 96 - fx) / r * (1.45 if 5 < abs(fx) < 17 else 1)
        dy = (y[region] - fy) / r
        albedo[region] += (hex_to_srgb_arr("#a74c29") - albedo[region]) * (
            weight * np.exp(-0.92 * (dx**2 + dy**2) ** 1.55)
        )[:, :, None]
    pigment(
        "#5a2b17",
        np.exp(-((((x - 9.4) / 4.05) ** 2 + ((y - 259.4 - 0.055 * (x - 10.5) ** 2) / 1.14) ** 2) ** 1.55)),
    )
    pigment("#9f4c31", 0.13 * spot(0, 260.5, 14, 3.3))


    line = curve(smile)
    fade = 1 - np_smoothstep(26, 33, x)
    pigment("#b45e46", 0.8 * fade * np_smoothstep(-0.4, 0.4, y - curve(bow)) * (y < line))
    pigment("#e68e73", 0.80 * fade * np_smoothstep(-0.4, 0.4, curve(pillow) - y) * (y >= line))
    pigment("#592617", 0.88 * np.exp(-(((y - line) / 0.76) ** 2)) * (1 - np_smoothstep(31, 33, x)))
    pigment("#a56040", 0.24 * spot(0, 291.2, 14, 3))
    pigment("#703019", 0.62 * spot(31.4, 275.1, 1.58, 0.93) + 0.25 * spot(32, 274, 3, 2.8))
else:
    albedo = portraits.complexion(
        character, np.array(settings["skinColour"]) / 255, x, y,
        curve(smile), curve(bow), curve(pillow), np_smoothstep
    )
paint(skin_mat, albedo)

mat_eye = make_mat(f"{character} · Eye ivory", "#fff4dc", roughness=0.22)
v, u = np.mgrid[0:512, 0:512] / 256 - 1
r = np.hypot(u, v)
inner_iris = hex_to_srgb_arr({"finn": "#63989a", "kai": "#40291c", "sol": "#37271e", "ada": "#462419", "june": "#583d25"}[character])
iris = inner_iris + np.clip(r / 0.51, 0, 1)[:, :, None] * (
    hex_to_srgb_arr("#211407") - inner_iris
)
iris[r < 0.239] = hex_to_srgb_arr("#0d0701")
iris[r > 0.5] = hex_to_srgb_arr("#f4e1cc")
iris *= (1 - 0.42 * np_smoothstep(0.02, 0.46, v))[:, :, None]
paint(mat_eye, iris)
mat_lash = make_mat(f"{character} · Upper lash", "#1b0a02", roughness=0.82)
brow_colour, thickness, drop = ("#853c18", 1, 0) if character == "june" else portraits.BROWS[character]
mat_brow = make_mat(character + (" · Copper brows" if character == "june" else " · Brows"), brow_colour)
eye_objs = []


def ribbon(name, material, path):
    obj = Surface()
    rings = []
    for x, d, y, h in path:
        rings.append(
            circle(
                [
                    (x, d, y - h),
                    (x, d - 1.15, y - 0.23 * h),
                    (x, d, y + h),
                    (x, d + 2, y + h),
                    (x, d + 2, y - h),
                ]
            )
        )
    obj.rows(*rings)
    obj.face(rings[0])
    obj.face(rings[-1])
    return obj.finish(name, material)


for sign in (-1, 1):
    eye = Surface()
    rows = []
    for t in np.linspace(0, 1, 9):
        row = []
        for i, (a, b) in enumerate(zip(upper, lower)):
            x, d, y = Vector(a).lerp(Vector(b), t)
            d -= 1.28 * math.sin(math.pi * t) * math.sin(math.pi * i / 8)
            row.append((sign * x, d, y))
        rows.append(row)
    eye.rows(*rows)
    obj = eye.finish(f"Eye_{sign}", mat_eye, 1)
    uv_map(
        obj,
        lambda x, d, y, c, sign=sign: (
            (x - 34.65 * sign + 1.65 - (217 - y) * 0.075) / (36.2 + sign * 1.45) + 0.5,
            (216.95 - y) / 41.8 + 0.5,
        ),
    )
    # A corneal normal field keeps specular highlights round across the
    # sloping eyelid aperture. Both eyes use the same optical axis.
    normals = []
    for loop in obj.data.loops:
        p = obj.data.vertices[loop.vertex_index].co * UNIT
        slope = (p.x - sign * 34.55 - 1.62) / 13.6
        normals.append(Vector((max(-0.69, min(0.69, slope)), -1, (p.z - 40.6) / 10.8)).normalized())
    obj.data.normals_split_custom_set(normals)
    eye_objs.append(obj)
    lash = [
        (sign * x, d - (0.87 if x > 22 else (0.30 if x > 19 else -1.3)), y + 0.52, h)
        for (x, d, y), h in zip(upper, [0.08, 0.87, 1.26, 1.51, 1.75, 1.92, 2.15, 2.15, 1.72])
    ]
    if character in ("kai", "finn"):
        lash = [(x,d,y,h*.47) for x,d,y,h in lash]
    else:
        lash.append((sign * 57.4, 189.3, 214.65, 0.12))
    eye_objs.append(ribbon(f"Lash_{sign}", mat_lash, lash))
    arch = [
        (16.5, 146.8, 188.95, 4.22),
        (29, 151.6, 187.45, 4.28),
        (40, 159.4, 186.35, 3.90),
        (47.1, 167.5, 186.45, 3.40),
        (55, 177.2, 190.5, 1.95),
        (62.7, 189.5, 196.75, 0.12),
    ]
    eye_objs.append(ribbon(f"Brow_{sign}", mat_brow, [(x * sign, d, y + drop, h * thickness) for x, d, y, h in arch]))

hair_mat = make_mat(character + (" · Copper hair" if character == "june" else " · Hair"), "#9A4A23", roughness=0.82, use_vcol=True)


def june_hair():
    def copper(surface, name):
        obj = surface.finish(name, hair_mat, 0.125)
        mesh = obj.data
        colours = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        for f, tone in zip(mesh.polygons, surface.tones, strict=True):
            rgb = [srgb_to_lin_scalar(c * tone) for c in (0.618, 0.292, 0.116)]
            for i in f.loop_indices:
                colours.data[i].color = rgb + [1]
        return obj


    # Rows follow the sweep from the part and temple into the bun. Alternate
    # high and low ridges so the changes in plane continue around the skull.
    sweeps = [
        [
            (0, 149.5, 142.5),
            (0, 148, 141.5),
            (0, 165.5, 120),
            (0, 195.5, 105.5),
            (0, 225, 96.5),
            (0, 263, 96),
            (0, 287, 106.5),
            (0, 303, 119),
        ],
        [
            (1, 149.5, 142),
            (1, 147.5, 141),
            (2, 164.5, 118),
            (2, 195.5, 104.5),
            (2, 222, 93.5),
            (6, 258, 91),
            (6, 286, 104.5),
            (4, 301, 118),
        ],
        [
            (15, 150.5, 139.5),
            (16, 143.5, 138),
            (25, 155, 120),
            (24, 177.5, 102.5),
            (24.5, 220.5, 87.5),
            (19, 257, 84),
            (17, 280, 96),
            (11, 299, 116),
        ],
        [
            (32, 154.5, 136.5),
            (34, 150.5, 130.5),
            (40.5, 164, 121.5),
            (43.5, 181, 108.5),
            (45.5, 198, 100.5),
            (42.5, 250, 94),
            (31, 280, 103.5),
            (24, 301, 120),
        ],
        [
            (44, 163, 136),
            (52.5, 156, 127),
            (56, 169, 120),
            (60, 182.5, 113.5),
            (62, 203, 106),
            (61.5, 251.5, 108.5),
            (46, 282, 105.5),
            (30, 303, 125),
        ],
        [
            (59.5, 172, 143.5),
            (66.5, 173, 136),
            (69.5, 188.5, 127),
            (73.5, 206.5, 122),
            (71, 231.5, 116),
            (67.5, 262.5, 113.5),
            (54, 288, 110),
            (33, 304, 128),
        ],
        [
            (69, 187, 155),
            (73, 192.5, 137.5),
            (79, 213.5, 132.5),
            (81, 237.5, 135),
            (79.5, 265.5, 137),
            (67.5, 292, 127.5),
            (58, 308, 123.5),
            (38, 301, 126.5),
        ],
        [
            (75.5, 201, 172),
            (79, 209, 150),
            (83.5, 223.5, 143.5),
            (87, 240.5, 145),
            (87.5, 271.5, 151.5),
            (77.5, 298, 140),
            (62.5, 316, 137.5),
            (40, 303.5, 130.5),
        ],
        [
            (79.5, 209, 179),
            (82.5, 219.5, 159),
            (85.5, 237.5, 155),
            (91, 254.5, 162),
            (92, 275.5, 176.5),
            (81, 306.5, 165.5),
            (60, 322, 148.5),
            (41.5, 305.5, 131.5),
        ],
        [
            (82, 225, 195),
            (86, 220, 187),
            (89, 238.5, 181),
            (91.5, 254.5, 185),
            (90, 281, 186),
            (84.5, 301, 180.5),
            (61, 326, 153.5),
            (40.5, 308.5, 134.5),
        ],
        [
            (83, 245.5, 213),
            (83, 246, 210),
            (83, 250, 206),
            (85.5, 266.5, 196),
            (86, 283, 202),
            (82.5, 303.5, 195),
            (57, 326, 154.5),
            (38.5, 310.5, 136.5),
        ],
        [
            (77, 269, 210),
            (79.5, 280.5, 215),
            (79.5, 286.5, 210),
            (77, 312.5, 220),
            (72.5, 329.5, 199.5),
            (60.5, 338, 183.5),
            (51, 334.5, 159),
            (36.5, 314.5, 138.5),
        ],
        [
            (69, 280.5, 243.5),
            (74, 290.5, 235),
            (70, 307, 243.5),
            (63.5, 327.5, 240.5),
            (55, 345, 220.5),
            (51, 347.5, 189.5),
            (44.5, 340, 169),
            (31.5, 316.5, 138.5),
        ],
        [
            (52.5, 283, 264),
            (52.5, 295, 264),
            (52, 313.5, 259.5),
            (47.5, 332.5, 236),
            (43.5, 346.5, 211),
            (39.5, 349.5, 191.5),
            (35.5, 342.5, 164.5),
            (25, 317.5, 140),
        ],
        [
            (33.5, 285, 276),
            (36.5, 305, 277),
            (35.5, 322, 266),
            (32.5, 340.5, 246),
            (31.5, 349, 216.5),
            (28.5, 347.5, 182),
            (24.5, 343, 164),
            (19, 320, 139),
        ],
        [
            (22.5, 283.5, 284.5),
            (22.5, 307, 285),
            (21.5, 324, 266.5),
            (20, 337.5, 236.5),
            (21, 348, 200),
            (17, 352, 182),
            (16, 357, 156),
            (13, 323, 138),
        ],
        [
            (11, 286.5, 279.5),
            (11.5, 309.5, 281),
            (10, 326.5, 255.5),
            (9, 339.5, 233.5),
            (10, 347.5, 212),
            (10, 353.5, 183),
            (7, 365, 164),
            (6, 324, 137),
        ],
        [
            (0, 284, 289),
            (0, 304, 290),
            (0, 328.5, 252),
            (0, 342, 237.5),
            (0, 351.5, 219),
            (0, 354, 185),
            (0, 372, 164.5),
            (0, 325, 137),
        ],
    ]
    hair = Surface()
    for sign in (1, -1):
        paths = []
        for row in sweeps:
            # The heavier sweep on her right fills the hollow behind the ear.
            path = [(x * sign - (3 if d >= 280 and x > 66 and sign < 0 else 0), d, y) for x, d, y in row]
            x, d, y = path[0]
            path.insert(0, (x * 0.83, d + (238 - d) * 0.21, y + (178 - y) * 0.22))
            paths.append(path)
        shades = [
            0.85,
            1.09,
            1.05,
            0.99,
            1.02,
            1.03,
            1.01,
            1.02,
            1.04,
            0.96,
            0.97,
            1.04,
            1.02,
            1.02,
            1,
            1.01,
            0.995,
        ]
        for k, (a, b, t) in enumerate(zip(paths[:-1], paths[1:], shades, strict=True)):
            hair.strip(a[:2], b[:2], 0.75)
            hair.strip(a[1:3], b[1:3], t * (0.9 if 2 <= k <= 6 else 0.97))
            for j in range(2, len(a) - 1):
                tone = t + 0.035 * math.sin(11 * k + 7 * j + sign)
                if (j + k) % 2:
                    hair.face([a[j], b[j], a[j + 1]], tone)
                    hair.face([a[j + 1], b[j], b[j + 1]], tone * 0.955)
                else:
                    hair.face([a[j], b[j], b[j + 1]], tone * 0.955)
                    hair.face([a[j], b[j + 1], a[j + 1]], tone)
        hair.strip([p[-1] for p in paths], [(0, 304, 135)], 0.76)
        hair.strip([p[0] for p in paths], [(0, 230, 171)], 0.78)
    hcap_obj = copper(hair, "JuneHairCap")

    # Rear crease, outer folds, crown and underside. Each column follows the
    # same lock around the knot, including the offset split above the left ear.
    bun = Surface()
    folds = [
        [(-13.5, 380.5, 135)] * 16,
        [
            (-14, 372, 101),
            (-3, 384, 115),
            (11, 383.5, 118),
            (20, 373, 114.5),
            (27, 369.5, 121.5),
            (42, 368, 120.5),
            (32, 368, 133.5),
            (20, 368.5, 146.5),
            (5, 374, 159),
            (-14, 375, 157.5),
            (-27.5, 378, 147.5),
            (-48.5, 381.5, 143.5),
            (-52, 389, 131.5),
            (-62, 390, 125.5),
            (-33.5, 387.5, 117),
            (-22, 387, 104),
        ],
        [
            (-15, 367, 80.5),
            (-4, 376, 91),
            (16, 374, 90),
            (24.5, 359, 79.5),
            (37.5, 376, 97),
            (51, 363.5, 107),
            (43, 355.5, 125.5),
            (32, 353, 141.5),
            (10, 372, 166),
            (-12, 370, 166.5),
            (-38.5, 356, 153),
            (-65, 356.5, 138.5),
            (-63.5, 368, 130),
            (-69, 372.5, 107),
            (-47, 372, 90.5),
            (-28.5, 379, 94),
        ],
        [
            (-16, 344.5, 65),
            (-1, 355.5, 62.5),
            (15.5, 348, 61.5),
            (25.5, 333.5, 71.5),
            (37.5, 356, 74),
            (50.5, 343.5, 99),
            (44.5, 330.5, 111.5),
            (47, 336, 129.5),
            (21, 339.5, 154),
            (-9, 344, 156),
            (-43.5, 335, 149.5),
            (-70, 338, 139.5),
            (-86, 332, 111),
            (-81, 335.5, 78),
            (-56, 347, 74.5),
            (-26.5, 354.5, 63.5),
        ],
        [
            (-18, 315, 44),
            (-11.5, 319, 42),
            (15.5, 321, 46.5),
            (27.5, 311, 57),
            (39.5, 316.5, 68),
            (43.5, 312, 95.5),
            (38.5, 311, 111),
            (39.5, 315.5, 126.5),
            (19.5, 310.5, 139),
            (-13.5, 309, 145),
            (-38, 307, 141),
            (-63.5, 307, 132.5),
            (-74.5, 312, 121.5),
            (-79, 316.5, 100),
            (-61, 318, 58.5),
            (-44, 316, 46),
        ],
        [
            (-22, 288.5, 60),
            (-10.5, 285.5, 49.5),
            (10.5, 290.5, 52),
            (22.5, 298, 64.5),
            (32, 294.5, 81),
            (34.5, 294.5, 95.5),
            (30.5, 297, 109.5),
            (23.5, 293.5, 122),
            (8.5, 292.5, 132),
            (-18, 291, 137),
            (-45.5, 289, 131.5),
            (-57.5, 289.5, 119),
            (-69, 291.5, 105.5),
            (-67, 296, 103.5),
            (-53.5, 291, 62),
            (-42, 290, 53),
        ],
        [
            (-19, 280, 77),
            (-3.5, 268.5, 72),
            (5.5, 273, 76.5),
            (8.5, 279.5, 85),
            (20.5, 277, 90.5),
            (21.5, 275.5, 103),
            (16.5, 278.5, 110),
            (9.5, 276.5, 118.5),
            (-3.5, 276, 120),
            (-21, 274.5, 123),
            (-36, 274.5, 119),
            (-44.5, 275.5, 110.5),
            (-53.5, 274.5, 100.5),
            (-56.5, 270, 92),
            (-51.5, 268, 76.5),
            (-32, 270, 71),
        ],
        [(-18, 269, 98)] * 16,
    ]
    for a, b in itertools.pairwise(folds):
        for k, t in enumerate(
            [1.03, 1.09, 0.98, 0.89, 1.04, 1.02, 0.91, 1.05, 0.97, 0.92, 1.04, 1.02, 0.95, 1.06, 0.96, 0.89]
        ):
            n = (k + 1) % len(a)
            bun.strip([a[k], a[n]], [b[k], b[n]], t)
    bun_obj = copper(bun, "JuneBun")


    def lock(path):
        rings = []
        for x, d, y, w, h in path:
            s = 1 if x > 0 else -1
            rings.append(
                circle(
                    [
                        (x - s * w, d - h * 0.35, y),
                        (x - s * w * 0.25, d - h, y),
                        (x + s * w, d - h * 0.44, y),
                        (x + s * w * 0.8, d + h * 0.5, y),
                        (x - s * w * 0.5, d + h, y),
                    ]
                )
            )
        strands.face(rings[0])
        for a, b in itertools.pairwise(rings):
            for k, t in enumerate([1.16, 1.08, 0.97, 0.82, 0.86]):
                strands.strip(a[k : k + 2], b[k : k + 2], t)


    strands = Surface()
    # The temples have a broad triangular root and a fine point in front of the ear.
    for sign in (1, -1):
        short = 18 if sign < 0 else 0
        lock(
            [
                (sign * 78, 236, 181, 6, 15),
                (sign * 79, 236, 195, 6, 11),
                (sign * 80, 236, 211 - short * 0.25, 5.5, 10.2),
                (sign * 80, 238, 233 - short * 0.65, 3.5, 5.3),
                (sign * 79, 248, 246 - short, 0, 0),
            ]
        )
    lock(
        [
            (-42, 171, 123, 8, 9),
            (-53, 166, 134.2, 13.5, 14.3),
            (-63, 171, 150, 10, 12),
            (-70.5, 177, 166, 9, 11),
            (-75, 186, 193, 7.2, 10),
            (-78, 195, 214, 5.5, 8),
            (-80, 204, 241, 4.4, 7),
            (-81, 213, 262, 3.6, 5),
            (-83, 217, 278, 2.9, 4),
            (-85, 219, 286, 1.8, 2.4),
            (-80.5, 216, 297, 0, 0),
        ]
    )
    lock(
        [
            (44, 171, 125, 14, 14),
            (62, 180, 137, 13.5, 14),
            (78, 195, 157, 10.4, 14),
            (83, 202, 196, 7.8, 9),
            (87, 218, 232, 5.3, 6),
            (83, 220.8, 258, 4, 3.6),
            (76, 220, 281, 2.4, 2.4),
            (67.5, 215.5, 303, 0, 0),
        ]
    )
    lock(
        [
            (13, 300, 265, 12, 12),
            (17, 301, 283, 7, 8),
            (19, 305, 292, 6.3, 7),
            (16, 310, 301, 4, 3.6),
            (6, 311, 317.5, 0, 0),
        ]
    )
    str_obj = copper(strands, "JuneTendrils")


    return [hcap_obj, bun_obj, str_obj]


def occlusion_samples(objects):
    vertices, faces = [], []
    for obj in objects:
        offset = len(vertices)
        vertices.extend(v.co for v in obj.data.vertices)
        faces.extend([i + offset for i in f.vertices] for f in obj.data.polygons)
    tree = BVHTree.FromPolygons(vertices, faces)
    # Evenly distributed directions on a Fibonacci sphere.
    dirs = []
    for i in range(128):
        z = (i + 0.5) / 64 - 1
        r = math.sqrt(1 - z * z)
        dirs.append(Vector((r * math.cos(i * 2.4), r * math.sin(i * 2.4), z)))

    def occlusion(p, normal):
        origin = p + normal * (0.45 / UNIT)
        blocked = 0
        for ray in dirs:
            cosine = ray.dot(normal)
            if cosine <= 0:
                continue
            distance = tree.ray_cast(origin, ray, 50 / UNIT)[3]
            if distance is not None:
                blocked += cosine * (1 - distance * UNIT / 50)
        return blocked / 32

    return occlusion


def shade_hair(objects):
    sample = occlusion_samples(objects)
    for obj in objects:
        mesh = obj.data
        colours = mesh.color_attributes["Col"].data
        weights = [1 - 0.93 * sample(v.co, v.normal) for v in mesh.vertices]
        for loop in mesh.loops:
            c = colours[loop.index]
            c.color = [value * weights[loop.vertex_index] for value in c.color[:3]] + [1]


def skin_occlusion(objects):
    """Trace the nearby surfaces into glTF's indirect light channel."""
    sample = occlusion_samples(objects)
    mesh = skin_obj.data
    uv = mesh.uv_layers.active.data
    atlas = np.zeros((256, 256))
    count = np.zeros_like(atlas)
    for f in mesh.polygons:
        a, b, c = [np.array(uv[i].uv) * 256 - 0.5 for i in f.loop_indices]
        basis = np.stack([b - a, c - a], axis=1)
        if abs(np.linalg.det(basis)) < 0.001:
            continue
        x0, y0 = np.maximum(np.floor(np.min([a, b, c], axis=0)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(np.max([a, b, c], axis=0)).astype(int), 255)
        y, x = np.mgrid[y0 : y1 + 1, x0 : x1 + 1].reshape(2, -1)
        u, v = np.linalg.inv(basis) @ (np.stack([x, y]) - a[:, None])
        p, q, r = [mesh.vertices[i].co for i in f.vertices]
        inside = (u >= 0) & (v >= 0) & (u + v <= 1)
        for i in np.flatnonzero(inside):
            pos = p + (q - p) * u[i] + (r - p) * v[i]
            # Fade out at the junction with the shared rig.
            gain = min(1, max(0, (pos.z * UNIT + 82) / 16))
            atlas[y[i], x[i]] += sample(pos, f.normal) * gain
            count[y[i], x[i]] += 1
    # Pad UV islands and average the samples across narrow crease edges.
    for _ in range(3):
        atlas, count = [
            sum(np.roll(a, (dy, dx), (0, 1)) for dx, dy in itertools.product(range(-1, 2), repeat=2))
            for a in (atlas, count)
        ]
    ao = 1 - 0.84 * atlas / np.maximum(count, 1)
    paint(skin_mat, ao[:, :, None], occlusion=True)


if character == "june":
    hair_objects = june_hair()
else:
    portraits.sculpt_mesh(character, [skin_obj] + eye_objs, UNIT)
    hair_objects = [portraits.short_hair(character, hair_mat, UNIT)]
shade_hair(hair_objects)
export_objs = [skin_obj] + hair_objects + eye_objs
skin_occlusion(export_objs)
if not bust_mode:
    z_shift = HEAD_CUT - CUT_LOCAL_Z * DONOR_SCALE
    for o in export_objs:
        for v in o.data.vertices:
            v.co.x *= DONOR_SCALE
            v.co.y *= DONOR_SCALE
            v.co.z = v.co.z * DONOR_SCALE + z_shift
            if o is skin_obj and abs(v.co.z - HEAD_CUT) < 1e-5:
                v.co.z = HEAD_CUT
        o.data.update()
    skin_obj.data.validate(verbose=False)
    min_all_z = min(v.co.z for o in export_objs for v in o.data.vertices)
    assert abs(min_all_z - HEAD_CUT) < 1e-6, f"Expected head floor {HEAD_CUT}, got {min_all_z}"
    for o in export_objs:
        if o is not skin_obj:
            o_min_z = min(v.co.z for v in o.data.vertices)
            assert o_min_z > HEAD_CUT + 0.005, (
                f"Non-skin object {o.name} dips to {o_min_z} near neck cut {HEAD_CUT}"
            )

for o in export_objs:
    print(f"  part {o.name:16s}: {len(o.data.vertices):5d}V {len(o.data.polygons):5d}F")
print(
    f"{character} head: {sum(len(o.data.vertices) for o in export_objs)}V, {sum(len(o.data.polygons) for o in export_objs)}F"
)

bpy.ops.object.select_all(action="DESELECT")
for o in export_objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = skin_obj
bpy.ops.export_scene.gltf(
    filepath=str(dst_glb),
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_normals=True,
    export_texcoords=True,
    export_vertex_color="MATERIAL",
    export_materials="EXPORT",
    export_image_format="AUTO",
)
print("Exported:", dst_glb)

if not bust_mode and dst_glb == donor.resolve():
    eye_pts = [v.co.copy() for o in eye_objs if o.name.startswith("Eye_") for v in o.data.vertices]
    lip_pts = [
        point(*(p if character == "june" else portraits.sculpt(character, *p))) * DONOR_SCALE + Vector((0, 0, z_shift))
        for row in (bow, smile, pillow)
        for p in row + mirror(row)
    ]
    prov_path = ROOT / "art/characters/shared-cast/head-provenance.json"
    prov = json.loads(prov_path.read_text())
    prov[character] = {
        "source": "scripts/build-june-head.py",
        "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        "headSha256": hashlib.sha256(dst_glb.read_bytes()).hexdigest(),
        "cutSourceHeight": HEAD_CUT,
        "eyeBounds": [
            [min(p.x for p in eye_pts), min(p.y for p in eye_pts), min(p.z for p in eye_pts)],
            [max(p.x for p in eye_pts), max(p.y for p in eye_pts), max(p.z for p in eye_pts)],
        ],
        "lipBounds": [
            [min(p.x for p in lip_pts), min(p.y for p in lip_pts), min(p.z for p in lip_pts)],
            [max(p.x for p in lip_pts), max(p.y for p in lip_pts), max(p.z for p in lip_pts)],
        ],
    }
    if character != "june":
        prov[character]["portraitScriptSha256"] = hashlib.sha256(Path(portraits.__file__).read_bytes()).hexdigest()
    prov_path.write_text(json.dumps(prov, indent=2) + "\n")
    print("Updated head-provenance.json for", character)
