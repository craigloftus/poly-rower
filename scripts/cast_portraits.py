"""Portrait-specific sculpting in the turnaround's 460-unit coordinate system."""

import math
import random
import bpy
import bmesh
import numpy as np
from mathutils import Vector

# Width at temples, cheek and jaw, chin length, nose width, projection,
# eye aperture, tilt, mouth width and upper lip volume.
PROPORTIONS = {
    "kai": (1.03, 1.03, 1.28, 1, 1.39, -8, 0.97, -1, 1.09, 0.93),
    "sol": (0.98, 1.02, 0.95, -3, 0.94, -4, 0.76, 2.4, 0.98, 0.95),
    "ada": (1.02, 1.10, 1.18, -7, 1.41, -9, 1.01, 0.3, 1.34, 0.55),
    "finn": (1.04, 1.03, 1.34, 4, 1.16, 1, 0.91, 0, 1.07, 0.85),
}
BROWS = {
    "kai": ("#261b16", 1.75, 3),
    "ada": ("#38241f", 1.14, -2),
    "sol": ("#262122", 1.34, 0),
    "finn": ("#714021", 1.39, 3),
}


def sculpt(character, x, depth, row):
    temple, cheek, jaw, chin, nose, reach, lid, tilt, mouth, volume = PROPORTIONS[character]

    def fade(a, b, t):
        t = max(0, min(1, (t - a) / (b - a)))
        return t * t * (3 - 2 * t)

    # Let the face return to the common neck section below the ears.
    front = fade(250, 184, depth)
    lower = fade(246, 302, row) * fade(340, 324, row)
    width = temple + (cheek - temple) * fade(186, 242, row)
    width += (jaw - cheek) * lower * fade(261, 207, depth)
    xscale = 1 + (width - 1) * fade(330, 288, row) + (jaw - 1) * lower * front * fade(276, 325, row)
    lip = fade(41, 23, abs(x)) * fade(268, 276, row) * fade(300, 289, row) * front
    muzzle = fade(45, 24, abs(x)) * fade(265, 277, row) * fade(313, 292, row) * front
    nostril = fade(33, 12, abs(x)) * fade(203, 248, row) * fade(272, 259, row) * front
    orbit = fade(8, 19, abs(x)) * fade(64, 51, abs(x)) * fade(191, 205, row) * fade(235, 225, row) * front
    xscale += (nose - 1) * nostril + (mouth - cheek) * muzzle
    d = depth - reach * nostril
    if character in ("kai", "ada"):
        # Shorter bridge, a rounded tip, and more forward jaw angles.
        d += 8 * fade(203, 156, depth) * fade(149, 192, row) * fade(244, 218, row)
        d -= 4 * nostril * fade(4, 13, abs(x))
        d += (6 if character == "kai" else 3) * muzzle
        d -= 7 * lower * fade(257, 190, depth) * fade(18, 43, abs(x))
    if character == "sol":
        d += 5 * front * fade(157, 188, row) * fade(236, 216, row)
    if character == "finn":
        d -= 5 * lower * fade(260, 204, depth) * fade(12, 45, abs(x))
    d -= lower * front * (6 if character in ("kai", "finn") else 2)
    if character == "ada":
        d -= 5 * math.exp(-(((abs(x) - 47) / 19) ** 2) - ((row - 246) / 16) ** 2) * front
    if character == "finn":
        d -= 4 * fade(134, 182, row) * fade(227, 192, row) * front
    y = row + chin * lower * front
    y += ((lid - 1) * (row - 216) - tilt * (abs(x) - 34) / 18) * orbit
    if character in ("kai", "finn"):
        y += 6 * lower * fade(273, 222, depth) * fade(22, 49, abs(x))
        y -= 2 * fade(268, 282, row) * fade(294, 282, row) * fade(37, 23, abs(x)) * front
    if character == "ada":
        y += 3.6 * fade(281, 287, row) * fade(302, 292, row) * fade(33, 14, abs(x)) * front
        y -= 1.6 * fade(269, 276, row) * fade(287, 279, row) * fade(20, 34, abs(x)) * front
    y += lip * (volume - 1) * (row - 282)
    if character in ("ada", "kai"):
        y -= 2.5 * muzzle * fade(13, 30, abs(x))
    if character == "finn":
        y += 1.4 * muzzle * x / 30
    return x * xscale, d, y


def sculpt_mesh(character, objects, unit):
    # Deform the welded lid and cornea together after unwrapping. Pigment
    # stays registered to the individual planes of the nose, mouth and ears.
    for obj in objects:
        mesh = obj.data
        for v in mesh.vertices:
            p = v.co * unit
            x, d, y = sculpt(character, p.x, p.y + 262, 258 - p.z)
            v.co = Vector((x, d - 262, 258 - y)) / unit
        mesh.update()
        if obj.name == "JuneSkin":
            mesh.normals_split_custom_set(
                [
                    f.normal.lerp(mesh.vertices[i].normal, 0.445).normalized()
                    for f in mesh.polygons
                    for i in f.vertices
                ]
            )
        obj.name = obj.name.replace("June", character.title())


def complexion(character, base, x, y, line, upper, lower, smooth):
    colour = np.broadcast_to(base, (*x.shape, 3)).copy()

    def tint(rgb, mask):
        colour[:] += (np.array(rgb) / 255 - colour) * mask[:, :, None]

    def spot(cx, cy, w, h):
        return np.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2)

    def band(a, b, y, soft=0.75):
        return smooth(a - soft, a + soft, y) * smooth(b + soft, b - soft, y)

    shadow = base * 255 * [0.46, 0.30, 0.25]
    blush = base * 255 * [1.02, 0.70, 0.68]
    tint(blush, 0.36 * spot(46, 246, 30, 20) + 0.37 * spot(2, 252, 14, 12))
    tint(shadow, 0.42 * spot(35, 203, 25, 6) + 0.32 * spot(17, 253, 1.7, 7))
    tint(shadow, 0.23 * spot(35, 226, 19, 3) + 0.36 * spot(122, 282, 23, 22))
    tint(shadow, 0.47 * spot(126, 282, 9, 6) + 0.36 * spot(126, 263, 9, 2))
    if character == "ada":
        # Smile folds rise towards the alae. Shorter creases fan from the eye.
        fold = 18 + 0.78 * (y - 258) - 0.013 * (y - 267) ** 2
        tint(shadow, 0.31 * np.exp(-(((x - fold) / 1.7) ** 2)) * band(257, 284, y, 6))
        tint(shadow, 0.27 * np.exp(-(((y - 220 - 0.45 * (x - 49)) / 1.2) ** 2)) * spot(52, 221, 10, 8))
        for level in (163, 171):
            tint(shadow, 0.13 * spot(10, level, 27, 1))
    if character == "finn":
        # Wrap the beard under the chin using the jaw strip on the neck UV island.
        edge = np.interp(
            x, [0, 10, 17, 28, 35, 48, 62, 78, 92], [294, 295, 301, 293, 280, 270, 252, 235, 211]
        )
        grain = 0.75 * np.sin(x * 0.66 + y * 0.31) + 0.43 * np.sin(x * 1.74 + y * 0.48)
        beard = smooth(edge - 2, edge + 1, y + grain) * (x < 95) * (y < 331)
        beard += band(110, 122, x) * band(105, 234, y) * smooth(109, 116, x)
        moustache = band(264 + 0.26 * x, 277 + 0.12 * x, y, 1.3) * smooth(39, 33, x)
        tint([145, 78, 35], 0.96 * beard)
        tint([123, 63, 27], 0.48 * band(91, 111, x) * band(30, 111, y))
        tint([155, 87, 37], moustache * (0.95 + 0.03 * grain))
        tint([107, 55, 20], 0.45 * band(275 + 0.08 * x, 278 + 0.09 * x, y) * smooth(33, 26, x))
        tint([187, 111, 53], 0.39 * beard * spot(12, 311, 45, 27))
    tint([48, 20, 13], 0.92 * spot(9.4, 259.4, 4, 1.36))
    top, bottom = {
        "kai": ([102, 54, 30], [166, 97, 57]),
        "sol": ([131, 65, 39], [202, 119, 75]),
        "ada": ([76, 29, 23], [144, 67, 54]),
        "finn": ([115, 57, 28], [209, 129, 91]),
    }[character]
    if character == "ada":
        upper = upper - 1.1
        lower = lower + 1.5
        tint(shadow, 0.22 * spot(48, 232, 17, 5))
    fade = smooth(33, 26, x)
    tint(top, 0.92 * fade * band(upper, line, y))
    tint(bottom, 0.95 * fade * band(line, lower, y))
    tint(
        [55, 23, 13],
        0.94 * np.exp(-(((y - line) / 0.9) ** 2)) * smooth(33, 31, x) + 0.54 * spot(32, 275, 1.6, 1.2),
    )
    return colour


def short_hair(character, material, unit):
    """Closed, irregular crop, with separate swept locks or clustered curls."""
    rng = random.Random(17)
    bm = bmesh.new()
    palette = {"kai": (34, 26, 20), "ada": (164, 155, 155), "sol": (43, 39, 40), "finn": (140, 80, 38)}
    tones = []

    def vertex(p):
        x, d, y = p
        return bm.verts.new(Vector((x, d - 262, 258 - y)) / unit)

    def face(v, tone):
        bm.faces.new(v)
        tones.append(tone * rng.uniform(0.91, 1.08))

    def join(a, b, tone):
        for i in range(len(a)):
            face([a[i - 1], a[i], b[i - 1]], tone)
            face([a[i], b[i], b[i - 1]], tone)

    def cap(ring, centre, tone):
        c = vertex(centre)
        for i in range(len(ring)):
            face([ring[i - 1], ring[i], c], tone)

    # Points run from the forehead, over the ear and down around the nape.
    line = [
        (0, 139, 150),
        (31, 146, 148),
        (56, 163, 151),
        (68, 181, 160),
        (71, 193, 185),
        (76, 211, 214),
        (80, 227, 199),
        (82, 245, 195),
        (77, 268, 209),
        (67, 286, 242),
        (52, 296, 257),
        (29, 298, 261),
        (0, 296, 264),
    ]
    if character == "finn":
        line[3:6] = [(71, 180, 159), (74, 191, 186), (80, 210, 222)]
    if character == "sol":
        line[-4:] = [(71, 290, 251), (57, 295, 269), (28, 298, 281), (0, 295, 283)]
    rim = line + [(-x, d, y) for x, d, y in line[-2:0:-1]]
    angles = [math.atan2(x, 226 - d) for x, d, y in rim]
    last = [vertex((0.87 * x, 226 + (d - 226) * 0.86, y - 8)) for x, d, y in rim]
    cap(last, (0, 221, 177), 0.72)
    row = [vertex(p) for p in rim]
    join(last, row, 0.81)
    last = row
    for t, w, h, level in [
        (0.28, 99, 124, 125),
        (0.48, 95, 112, 114),
        (0.71, 86, 98, 107),
        (1, 65, 75, 98),
        (1, 34, 43, 87),
    ]:
        row = []
        for (x, d, y), a in zip(rim, angles):
            r = rng.uniform(0.995, 1.045)
            if d < 195:
                r *= 0.945
            if d > 285:
                r = max(r, 1.012)
            if d > 194 and character in ("sol", "finn"):
                a += 0.155 * math.sin(t * math.pi)
                r += rng.uniform(-0.026, 0.034)
            row.append(
                vertex(
                    (
                        x * (1 - t) + w * r * math.sin(a) * t,
                        d * (1 - t) + (226 - h * r * math.cos(a)) * t,
                        y * (1 - t) + level * t + rng.uniform(-5, 5),
                    )
                )
            )
        join(last, row, 0.88 if t < 0.5 else 1)
        last = row
    cap(last, (0, 220, 84), 1.03)

    def lock(path, tone):
        # Transport each cross-section along the curve of the lock.
        points = [Vector(p[:3]) for p in path]
        width_axis = Vector((0, 1, 0))
        last = None
        for i, (_, _, _, width, thickness) in enumerate(path):
            tangent = (points[min(i + 1, len(path) - 1)] - points[max(i - 1, 0)]).normalized()
            wide = tangent.cross(width_axis).normalized()
            width_axis = wide.cross(tangent).normalized()
            row = [
                vertex(points[i] + wide * width * math.cos(a) + width_axis * thickness * math.sin(a))
                for a in (j * math.tau / 7 for j in range(7))
            ]
            if last is None:
                cap(row, points[i] - tangent * 2, tone * 0.8)
            else:
                join(last, row, tone)
            last = row
        cap(last, points[-1] + tangent * 3, tone)

    curly = character in ("kai", "ada")
    if curly:
        # Stagger the curl clusters and vary their lengths along the hairline.
        for ring, (n, rx, rd, level, size) in enumerate(
            [
                (14, 79, 89, 136, 22),
                (12, 68, 82, 115, 22),
                (10, 54, 62, 98, 21),
                (6, 27, 30, 89, 20),
                (1, 0, 0, 87, 18),
            ]
        ):
            for i in range(n):
                a = math.tau * (i + 0.43 * ring + rng.uniform(-0.11, 0.11)) / n
                radius = size * rng.uniform(0.82, 1.16)
                z = level + (1 - math.cos(a)) * (17 if ring == 0 else 6) + rng.uniform(-5, 5)
                if character == "ada":
                    radius *= 0.79
                    z += 3
                    rx, rd = [(79, 89), (74, 83), (59, 62), (32, 30), (0, 0)][ring]
                    if ring == 0:
                        z -= (1 - math.cos(a)) * 3
                        rd += 6
                    if ring == 1:
                        rd += 4
                else:
                    z -= 5
                    if ring == 0:
                        z -= (1 - math.cos(a)) * 7
                center = Vector((rx * math.sin(a), 224 - rd * math.cos(a), z))
                rows = []
                for j, dy in enumerate((-0.72, -0.12, 0.63)):
                    rows.append(
                        [
                            vertex(center + radius * Vector((math.cos(b) * r, math.sin(b) * r, dy * 0.94)))
                            for b, r in [
                                (
                                    k * math.tau / 6 + 0.26 * j - i * 0.18,
                                    rng.uniform(0.87, 1.19) * math.sqrt(1 - dy * dy),
                                )
                                for k in range(6)
                            ]
                        ]
                    )
                tone = rng.uniform(0.90, 1.13)
                cap(rows[0], center - Vector((0, 0, radius * 0.93)), tone)
                for a, b in zip(rows, rows[1:]):
                    join(a, b, tone)
                cap(rows[-1], center + Vector((0, 0, radius * 0.93)), tone * 0.87)
    elif character == "sol":
        lock(
            [(-5, 152, 116, 21, 14), (-41, 153, 121, 27, 22), (-72, 184, 134, 22, 19), (-99, 207, 168, 1, 1)],
            1.04,
        )
        lock(
            [(2, 217, 103, 18, 17), (-47, 223, 112, 20, 20), (-81, 250, 155, 13, 17), (-79, 264, 215, 2, 2)],
            0.97,
        )
        lock(
            [
                (43, 167, 116, 12, 14),
                (18, 141, 110, 24, 19),
                (-28, 137, 127, 29, 19),
                (-67, 162, 161, 21, 19),
                (-92, 193, 187, 2, 3),
            ],
            1.09,
        )
        lock(
            [(38, 150, 129, 10, 11), (11, 124, 141, 16, 10), (-16, 134, 163, 10, 13), (-45, 152, 183, 1, 1)],
            0.93,
        )
        lock(
            [(58, 167, 124, 12, 8), (74, 180, 141, 19, 14), (84, 195, 172, 11, 14), (76, 213, 224, 1, 1)],
            1.03,
        )
        lock([(47, 166, 141, 11, 8), (60, 152, 126, 8, 7), (78, 158, 112, 1, 1)], 0.94)
        lock([(-60, 178, 147, 9, 10), (-81, 193, 176, 15, 10), (-80, 216, 222, 1, 2)], 0.91)
    else:
        lock(
            [
                (39, 158, 142, 11, 12),
                (30, 134, 113, 20, 18),
                (1, 122, 102, 24, 17),
                (-35, 123, 119, 19, 17),
                (-66, 141, 125, 11, 12),
                (-87, 172, 122, 1, 1),
            ],
            1.17,
        )
        lock(
            [
                (23, 142, 133, 9, 10),
                (7, 116, 123, 13, 11),
                (-12, 117, 132, 13, 10),
                (-30, 139, 151, 8, 12),
                (-40, 153, 159, 2, 3),
            ],
            1.26,
        )
        lock(
            [
                (53, 160, 133, 8, 9),
                (37, 146, 104, 20, 17),
                (9, 151, 88, 17, 18),
                (-27, 157, 94, 17, 15),
                (-65, 173, 102, 1, 1),
            ],
            1.11,
        )
        lock(
            [(-27, 144, 128, 9, 10), (-55, 158, 133, 19, 14), (-80, 186, 129, 13, 15), (-94, 209, 145, 1, 2)],
            1.01,
        )
        lock(
            [(39, 166, 137, 8, 9), (57, 166, 133, 14, 13), (76, 192, 153, 12, 13), (79, 209, 188, 2, 3)], 1.05
        )
        lock(
            [
                (-29, 152, 108, 12, 15),
                (-61, 178, 114, 18, 19),
                (-77, 219, 142, 16, 16),
                (-86, 256, 174, 2, 2),
            ],
            1.09,
        )
        lock(
            [
                (-39, 208, 105, 10, 15),
                (-57, 235, 116, 20, 19),
                (-62, 264, 147, 13, 14),
                (-49, 287, 143, 1, 1),
            ],
            1.05,
        )
    assert all(e.is_manifold for e in bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    mesh = bpy.data.meshes.new(character + " hair")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if curly:
        bpy.context.view_layer.objects.active = obj
        mesh.remesh_voxel_size = 3.4 / unit
        bpy.ops.object.voxel_remesh()
        smooth = obj.modifiers.new("Blend curls", "SMOOTH")
        smooth.factor = 0.87
        smooth.iterations = 4
        bpy.ops.object.modifier_apply(modifier=smooth.name)
        reduce = obj.modifiers.new("Curl planes", "DECIMATE")
        reduce.ratio = 1550 / sum(len(f.vertices) - 2 for f in obj.data.polygons)
        bpy.ops.object.modifier_apply(modifier=reduce.name)
        mesh = obj.data
        tones = [rng.uniform(0.95, 1.05) * (0.83 if f.center.z * unit < 72 else 1) for f in mesh.polygons]
    colors = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    for f, tone in zip(mesh.polygons, tones, strict=True):
        for i in f.loop_indices:
            colors.data[i].color_srgb = [min(1, c * tone / 255) for c in palette[character]] + [1]
    return obj
