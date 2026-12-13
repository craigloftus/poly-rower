"""Build the split pollard willow. Blender -b -P scripts/fen-willow.py"""
import bpy
from math import sin, cos, tau
from mathutils import Vector
from random import Random, seed, uniform as rand
from pathlib import Path

seed(439)
spray = Random(247)
bpy.ops.wm.read_factory_settings(use_empty=True)
verts, faces, paint = [], [], []


# Work in metres, y up, with the backlit side of the crown facing -z.
def rgb(c):
    return Vector(((c >> 16)/255, ((c >> 8) & 255)/255, (c & 255)/255))


def tri(a, b, c, colour, flex=0):
    i = len(verts)
    verts.extend((v.x, -v.z, v.y) for v in (a, b, c))
    faces.append((i, i+1, i+2))
    paint.extend([(*colour, flex)]*3)


def radial(angle, r, y):
    return Vector((cos(angle)*r, y, sin(angle)*r))


def limb(nodes, n=7):
    last = []
    bark = rgb(0x594449)
    for j, (x, y, z, r) in enumerate(nodes):
        p = Vector((x, y, z))
        axis = (Vector(nodes[min(j+1, len(nodes)-1)][:3]) -
                Vector(nodes[max(0, j-1)][:3])).normalized()
        u = axis.cross(Vector((1, 0, 0))).normalized()
        v = axis.cross(u)
        ring = []
        for i in range(n):
            a = tau*i/n
            ring.append(p + (u*cos(a) + v*sin(a))*r*rand(.87, 1.14))
        if last:
            for i in range(n):
                tint = max(0, (last[i]-Vector(nodes[j-1][:3])).normalized().dot(Vector((.32, .58, -.75))))
                col = bark.lerp(rgb(0xffca83), tint**2*.8)
                tri(last[i-1], ring[i-1], ring[i], col*.92)
                tri(last[i-1], last[i], ring[i], col)
        last = ring


def crown(x, y, z, r, drop):
    origin = Vector((x, y, z))
    # A scalloped umbrella. Strands have individual shoulders, bends and torn tips.
    for j in range(31):
        a = j*2.39996
        radius = r*(.34+.78*(j/31)**.5)
        light = .5-.5*sin(a)
        lit = min(1, max(0, (x*.28-z*.77+y*.76-1.9)/4.8))
        base = rgb(0x245255).lerp(rgb(0x99b553), min(1, lit*.58+rand(0,.27)))
        tip = base.lerp(rgb(0x174451), .55)
        top = base.lerp(rgb(0xffeb62), min(1, lit*(light**2)*2.55))
        length = drop*rand(.4,1.18)
        width = r*rand(.115,.25)
        h = r*rand(.35,.78)
        curl = rand(-.31,.31)
        last = []
        for k,(d,dy,w) in enumerate([(.02,h*.54,.17),(.46,h,1.1),(.86,h*.77,1),
                                    (1,h*.25,1.14),(1.07,-length*.39,.94),
                                    (1,-length*.66,.68),(1.1,-length*.81,.72),(1.06,-length,0)]):
            center = origin+radial(a+curl*d, radius*d, dy)
            center.z += sin(k*2+j)*.06
            side = radial(a+tau/4, width*w, 0)
            ring = [center-side, center+radial(a,width*w*.45,.06*w), center+side]
            if last:
                c = top.lerp(tip, (k-1)/10) if k < 4 else base.lerp(tip, (k-4)/4)
                if k == 4 and light > .77:
                    c = c.lerp(top, .64)
                for i in (0,1):
                    col = c*(.96 if i else 1.03)
                    tri(last[i],last[i+1],ring[i],col,k*.12)
                    if w:
                        tri(ring[i],ring[i+1],last[i+1],col,k*.12)
            # On the outer curtains, let a few folded sprays hang free
            # below the main mass. They catch the light edge-on in profile.
            if k == 6 and j >= 15 and j % 2:
                root = ring[0]
                for side_sign in [-1, 1]:
                    stem = root.copy()
                    sag = spray.uniform(.53, 1.08) * length
                    for step in range(4):
                        point = stem + radial(a+.6*side_sign, .074, -sag*.14)
                        edge = point + radial(a+side_sign*1.57, .055, .056)
                        colour = base.lerp(tip, step*.22)
                        tri(stem, edge, point, colour, .86)
                        blade = edge + radial(a+side_sign*.88, .112, -.214)
                        tri(point, edge, blade, colour.lerp(top, .33), .94)
                        stem = point
            last = ring


limb([(0,-.3,0,1),(0,.35,.04,.69),(.08,1,-.31,.55),(.12,1.72,-1.21,.48),
      (.23,2.3,-1.52,.4),(.17,3.18,-1.39,.32),(.02,4.3,-.74,.2),(-.2,5.3,-.47,.075)], 10)
for i in range(9):
    a = tau*i/9
    limb([(*radial(a, .23,.88), .31), (*radial(a+.18,1,.16),.25), (*radial(a,1.9,-.09),.04)])
for start, bend, end, radius, drop in [
    ((.1,1,-.51),(-.4,2.3,1.1),(-.5,4.3,2.4),1.6,3.95),
    ((0,1.6,-1.14),(0,2.1,-2.7),(-.2,3.3,-3.9),1.26,2.31),
    ((0,1.7,-1.21),(-.4,3.1,-2.3),(-1,4.1,-2.73),1.17,2.58),
    ((0,2,-1.41),(-1,2.8,-1.19),(-2.1,4.7,-.9),1.32,3.41),
    ((0,2.35,-1.48),(1.35,3.1,-2.2),(1.88,4.6,-2.7),1.65,2.93),
    ((0,2.14,-1.47),(1.4,2.84,.3),(1.8,4.9,1.6),1.56,3.28),
    ((0,2.86,-1.45),(-.2,3.23,.44),(-1.4,5.25,1.43),1.71,3.51),
    ((0,3,-1.4),(.43,4.5,-.89),(.3,6,.03),1.83,2.95)]:
    mid = (Vector(bend)+Vector(end))*.5+Vector((.04,-.1,.16))
    limb([(*start,.29),(*bend,.215),(*mid,.14),(*end,.045)])
    crown(*end,radius,drop)

mesh = bpy.data.meshes.new('Pollard')
mesh.from_pydata(verts, [], faces)
attr = mesh.color_attributes.new(name='Colour',type='FLOAT_COLOR',domain='POINT')
attr.data.foreach_set('color',[v for c in paint for v in c])
tree = bpy.data.objects.new('Willow',mesh)
bpy.context.scene.collection.objects.link(tree)
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'public/fen/willow.glb'),
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_materials='NONE',export_normals=False)
