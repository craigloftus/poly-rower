"""Assemble the two bind meshes on the approved rowing rig."""
from pathlib import Path
import bpy,json,hashlib,math,shutil,bisect
from mathutils import Matrix,Vector
ROOT=Path(__file__).resolve().parents[1];MASTER=ROOT/'art/characters/shared-cast';OUT=ROOT/'validation/characters/shared-cast'
MASTER.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True)
config=json.loads((MASTER/'cast.json').read_text());provenance=json.loads((MASTER/'head-provenance.json').read_text())
layout=json.loads((ROOT/'validation/reconstruction/fresh-rig/layout.json').read_text())
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));B=Matrix(((0,0,-1,0),(0,1,0,0),(1,0,0,0),(0,0,0,1)))
P=C@Matrix.Translation(Vector(layout['hipRest']))@Matrix.Scale(layout['scale'],4)@Matrix.Translation(-(B@Vector(layout['hipSource'])))@B
PI=P.inverted();cut=(P@Vector((0,config['neckCut'],0))).z
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
def ramp(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def colour(rgb):
 return [v/3294.6 if v<=10.31475 else ((v/255+.055)/1.055)**2.4 for v in rgb]+[1]
def blend(a,b,t):
 uv=(a[4][0]*(1-t)+b[4][0]*t,a[4][1]*(1-t)+b[4][1]*t)
 col=tuple(a[5][k]*(1-t)+b[5][k]*t for k in range(4))
 return (a[0].lerp(b[0],t),a[1].lerp(b[1],t).normalized(),{k:a[2].get(k,0)*(1-t)+b[2].get(k,0)*t for k in a[2].keys()|b[2].keys()},None,uv,col)
def triangles(obj,rigid=False):
 obj.data.calc_loop_triangles();names={g.index:g.name for g in obj.vertex_groups}
 weights=[{'head':1.} if rigid else {names[g.group]:g.weight for g in v.groups} for v in obj.data.vertices]
 normals=obj.data.corner_normals
 uv_layer=obj.data.uv_layers.active.data if obj.data.uv_layers.active else None
 col_attr=obj.data.color_attributes.get('Col') or (obj.data.color_attributes[0] if len(obj.data.color_attributes) else None)
 col_data=col_attr.data if (col_attr and col_attr.domain=='CORNER') else None
 return [([ (v.co.copy(),normals[loop].vector.copy(),weights[v.index],v.index if not rigid else None,(uv_layer[loop].uv.x,uv_layer[loop].uv.y) if uv_layer else (0.,0.),tuple(col_data[loop].color) if col_data else (1.,1.,1.,1.)) for v,loop in zip([obj.data.vertices[i] for i in f.vertices],f.loops)],f.material_index) for f in obj.data.loop_triangles]
def clip(tris,height):
 result=[];boundary=[];points={};segments=[]
 for face,material in tris:
  inside=[v[0].z<=height for v in face]
  if all(inside):result.append((face,material));continue
  if not any(inside):continue
  poly=[];edge=[]
  for i,a in enumerate(face):
   b=face[(i+1)%3]
   if inside[i]:poly.append(a)
   if inside[i]!=inside[(i+1)%3]:
    r=blend(a,b,(height-a[0].z)/(b[0].z-a[0].z));r[0].z=height
    key=tuple(round(v,7) for v in r[0]);r=points.setdefault(key,r)
    poly.append(r);edge.append(r)
  result.extend(([poly[0],poly[i],poly[i+1]],material) for i in range(1,len(poly)-1));boundary.extend(edge);segments.append(edge)
 return result,boundary_loop(segments)
def boundary_loop(segments):
 points={};neighbors={}
 for edge in segments:
  keys=[tuple(round(v,6) for v in r[0]) for r in edge]
  if keys[0]==keys[1]:continue
  for k,r in zip(keys,edge):points.setdefault(k,r)
  for a,b in [keys,keys[::-1]]:neighbors.setdefault(a,set()).add(b)
 assert all(len(v)==2 for v in neighbors.values()),f'Neck section degree defects: {[(k,len(v)) for k,v in neighbors.items() if len(v)!=2]}'
 first=min(neighbors);current=first;previous=None;order=[]
 while current not in order:
  order.append(current);n=neighbors[current]-{previous};previous,current=current,sorted(n)[0]
 assert current==first and len(order)==len(neighbors),'Disconnected neck boundary loops'
 return [points[k] for k in order]
def ordered(records,centre):
 data=[(math.atan2(r[0].y-centre.y,r[0].x-centre.x)%(2*math.pi),r) for r in records]
 area=sum(r[1][0].x*data[(i+1)%len(data)][1][0].y-data[(i+1)%len(data)][1][0].x*r[1][0].y for i,r in enumerate(data))
 if area<0:data.reverse()
 start=min(range(len(data)),key=lambda i:data[i][0]);return data[start:]+data[:start]
def sample(loop,angle):
 angles=[v[0] for v in loop];j=bisect.bisect_right(angles,angle);i=(j-1)%len(loop);j%=len(loop)
 a,b=angles[i],angles[j]
 if b<a:b+=2*math.pi
 if angle<a:angle+=2*math.pi
 return blend(loop[i][1],loop[j][1],(angle-a)/(b-a))
# June's profile is placed relative to the head pivot. The cut also crosses
# the shoulder straps, so its vertex average is biased towards the back.
def neck_sections(lower, upper):
 lo = ordered(lower, Vector((.0054, 0, cut)))
 hi = ordered(upper, Vector((-.011, 0, cut)))
 rings = [lo]
 # height fraction, throat, nape, half width. Flare laterally into the
 # trapezius before widening in profile at the base of the throat.
 for t, front, back, width in [(.18,-.046,.052,.070),(.41,-.048,.046,.056),
                                (.67,-.0525,.041,.050),(.86,-.055,.038,.047)]:
  row = []
  for i in range(28):
   a = i * math.tau / 28
   r = blend(sample(lo,a), sample(hi,a), t)
   # The paired planes run diagonally from below the ears to the clavicles.
   ridge = math.exp(-((abs(a-math.pi)-(.55+.85*t))/.26)**2)
   radius = .0025 * math.sin(t*math.pi) * ridge
   x = (front+back)/2 + ((back-front)/2+radius)*math.cos(a)
   y = (width+radius)*math.sin(a)
   row.append((a, (Vector((x,y,r[0].z)), *r[1:])))
  rings.append(row)
 rings.append(hi)
 return rings

def bridge(lower,upper):
 rings=neck_sections(lower,upper)
 faces=[]
 for low,high in zip(rings,rings[1:]):
  i=j=0
  while i<len(low) or j<len(high):
   a=low[i%len(low)][1];b=high[j%len(high)][1]
   na=low[(i+1)%len(low)][0]+(2*math.pi if i+1>=len(low) else 0)
   nb=high[(j+1)%len(high)][0]+(2*math.pi if j+1>=len(high) else 0)
   if i<len(low) and (j==len(high) or na<nb):face=[a,low[(i+1)%len(low)][1],b];i+=1
   else:face=[a,high[(j+1)%len(high)][1],b];j+=1
   faces.append((face,0))
 return faces

def shade_neck(faces, floor, head_skin):
 # Follow the elliptical sections across the cut. The tiny triangles where
 # the straps cross the cut would otherwise give the collar a sawtooth edge.
 for face,mat in faces:
  if mat not in (0,2,3,head_skin):continue
  for i,r in enumerate(face):
   x,y,z=r[0]
   if not cut-.016 < z < floor+.016:continue
   t=ramp(cut,floor,z)
   side=Vector(((x-.0054+.0164*t)/.048,y/(.080-.035*t),0)).normalized()
   slope=(.55-.3*t)*side.x + (.82-.81*t)*side.y**2
   side.z=slope+.73*(1-ramp(cut-.01,cut+.014,z))
   weight=ramp(cut-.016,cut,z)*(1-ramp(floor,floor+.016,z))
   normal=r[1].lerp(side.normalized(),weight).normalized()
   face[i]=(r[0],normal,*r[2:])

def tailor(faces, materials, setting, pattern):
 """Map the kit in the bind pose so its edges travel with the skin."""
 import numpy as np
 # Material slots from the approved source remain intact for contact tests.
 # Three small pattern pieces. Dimensions below are in millimetres.
 pixel = np.ones((1024,512,4),dtype=np.float32)
 skin = setting['skinColour']
 top = np.array(setting['topColour'])
 panel = [62,59,56]
 pixel[:,:,:3] = skin
 vest = pixel[:384,:,:3]
 edge = np.arange(512)-160
 vest[:,edge>=0] = top
 vest[:,(edge>=0)&(edge<7)] = top*.83
 vest[:,(edge>=6)&(edge<7)] = top*1.05
 vest[177:207,edge>=14] = [249,222,187]
 # Shorts edge, cuff, and the side panel running into the waistband.
 shorts = pixel[384:768,:,:3]
 shorts[48:] = panel
 shorts[48:,220:292] = [53,51,49]
 shorts[48:,220:222] = [73,69,65]
 shorts[48:60] = [47,45,43]
 shorts[58:60] = [77,72,66]
 shorts[288:312] = [49,47,46]
 shorts[312:321] = top*.82
 shorts[321:] = top
 # The shoe has an inset heel counter and two light straps over a darker tongue.
 shoe = pixel[768:,:,:3]
 y,x = np.mgrid[:256,:512]
 shoe[:] = [233,222,203]
 shoe[x>275] = [197,179,156]
 shoe[(x>=270)&(x<=275)] = [246,235,215]
 shoe[(y<60)|(x<92)] = [214,199,180]
 tongue = (x>119)&(x<228)&(y>78)
 shoe[tongue] = [183,163,141]
 for u in (132,180):
  band = x-u-.22*(y-85)
  shoe[(band>=0)&(band<34)&(y>78)] = [248,239,218]
  shoe[(band>=0)&(band<4)&(y>78)] = [206,188,164]
 img = bpy.data.images.new(setting['id']+' · Race kit',width=512,height=1024,alpha=False)
 pixel[:,:,:3] /= 255
 img.pixels.foreach_set(pixel.ravel())
 img.pack()
 for i in (0,2,3,4,5,6,8):
  tree=materials[i].node_tree
  tex=tree.nodes.new('ShaderNodeTexImage')
  tex.image=img
  tree.links.new(tex.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
 materials[7].node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=colour([69,63,59])

 def uv(p,mat,chart):
  x,y,z=p*1000
  y=abs(y)
  if mat in (6,8):
   return ((x+244)/512,(768+z+548)/1024)
  if chart=='skin':
   return (.04,.25)
  if chart=='shorts':
   level=z-246-.14*y
   hem=z-503-26*ramp(0,140,y)
   v=48+level*(1-ramp(330,460,z))+(264+hem)*ramp(330,460,z)
   u=448-1.45*y+.26*x
   return (min(490,u)/512,(384+max(8,min(375,v)))/1024)
  # Scoop inwards below the deltoid. Wrap the binding down under the arm.
  front=ramp(35,-25,x)
  width=125-14*math.exp(-((z-843)/60)**2)
  sleeve=width-y+max(0,784-z)*.1
  if z<770:
   # The shirt and inner arm almost touch below the armpit.
   sleeve=min(sleeve,(131.3-y)*3)
   if mat!=0:sleeve=max(sleeve,(727-z)*.62)
  collar=math.hypot(y,max(0,935-z)*(2.12-1.30*front))-(77+4*front)
  d=min(collar,sleeve)
  stripe=(z-761) if chart=="front" else -120
  return ((160+max(-140,min(310,d)))/512,(192+max(-175,min(175,stripe)))/1024)
 for face,mat in faces:
  if mat not in (0,2,3,4,5,6,8):continue
  points=[pattern[r[3]] if pattern and r[3] is not None else r[0] for r in face]
  x,y,z=sum(points,Vector())*(1000/3)
  if mat==5 or (160<z<600 and any('thigh' in bone for r in face for bone in r[2])):chart='shorts'
  elif (mat==0 and (z<685 or abs(y)>182)):chart='skin'
  elif x< -72:chart='front'
  else:chart='back'
  a,b,c=[r[0] for r in face]
  flat=(b-a).cross(c-a)
  strength=.34*ramp(.0002,.001,flat.length)*(1-ramp(.87,.91,z*.001))
  flat.normalize()
  for i,r in enumerate(face):
   normal=r[1].lerp(flat,strength*ramp(.84,.95,flat.dot(r[1]))).normalized()
   face[i]=(r[0],normal,r[2],r[3],uv(points[i],mat,chart),r[5])


def sculpt_chest(p,weights):
 s=PI@p;x,y,z=s
 if weights.get('torso',0)+weights.get('spine',0)<.999:return p.copy()
 w=ramp(.115,.145,y)*(1-ramp(.230,.270,y))*(1-ramp(.060,.087,abs(x)))*ramp(.018,.045,z)
 envelope=.070+.010*math.exp(-((y-.188)/.054)**2)-.012*(x/.085)**2
 s.z-=.8*w*max(0,z-envelope)
 return P@s if w>0 and z>envelope else p.copy()

shutil.copy2(ROOT/config['sourceBlend'],MASTER/'shared-body.blend')
entries=[]
for setting in config['characters']:
 character=setting['id'];folder=OUT/character;folder.mkdir(parents=True,exist_ok=True)
 male=setting['body']=='male'
 source=MASTER/('male-body.blend' if male else 'shared-body.blend')
 bpy.ops.wm.open_mainfile(filepath=str(source))
 body=bpy.data.objects['june'];arm=bpy.data.objects['june_rig'];materials=list(body.data.materials);original=triangles(body)
 eyeids={i for f in body.data.polygons if 'Eye ivory' in materials[f.material_index].name for i in f.vertices}
 eyeheight=(min(body.data.vertices[i].co.z for i in eyeids)+max(body.data.vertices[i].co.z for i in eyeids))/2
 bodyfaces,lower=clip(original,cut)
 original_positions={v.index:v.co.copy() for v in body.data.vertices};original_weights={v.index:{body.vertex_groups[g.group].name:g.weight for g in v.groups} for v in body.data.vertices}
 pattern=None
 if male:
  pattern={i:p.vector.copy() for i,p in enumerate(body.data.attributes['pattern'].data)}
 bpy.ops.object.select_all(action='DESELECT');before=set(bpy.context.scene.objects)
 bpy.ops.import_scene.gltf(filepath=str(MASTER/f'{character}-head.glb'))
 heads=[o for o in bpy.context.scene.objects if o not in before and o.type=='MESH']
 eye=[v.co.z for o in heads if 'Eye ivory' in o.data.materials[0].name for v in o.data.vertices]
 donorEye=(min(eye)+max(eye))/2
 # Uniform head scale and eye/chin/neck placement never use June's bun height.
 factor=setting['headScale'];heightShift=eyeheight+setting['headLift']-(P@Vector((0,donorEye*factor,0))).z
 for o in heads:
  transform=P@Matrix.Scale(factor,4)@C.inverted();o.data.transform(transform)
  for v in o.data.vertices:v.co.z+=heightShift
 headfloor=min(v.co.z for o in heads for v in o.data.vertices)
 edges={};edgeRecords={}
 for o in heads:
  for face,_ in triangles(o,True):
   for a,b in zip(face,face[1:]+face[:1]):
    if abs(a[0].z-headfloor)<1e-6 and abs(b[0].z-headfloor)<1e-6:
     key=tuple(sorted(tuple(round(v,6) for v in r[0]) for r in [a,b]))
     if key[0]==key[1]:continue
     edges[key]=edges.get(key,0)+1;edgeRecords[key]=[a,b]
 upper=boundary_loop([edgeRecords[k] for k,n in edges.items() if n==1])
 mid_x=(min(r[0].x for r in upper)+max(r[0].x for r in upper))/2
 shift=Vector((-.011-mid_x,0,0))
 for o in heads:
  for v in o.data.vertices:v.co+=shift
  o.data.update()
 for r in upper:
  r[0].x+=shift.x;r[0].y+=shift.y
 # Keep portrait detail on its own UV atlas. The kit uses the same skin base.
 skin=next(o.data.materials[0] for o in heads if o.data.materials[0].name.split('.')[0].endswith(' · Skin'))
 skin_bsdf=skin.node_tree.nodes.get('Principled BSDF')
 skin.name=f'{character} · Head Skin'
 materials[0]=materials[0].copy()
 materials[0].name=f'{character} · Body Skin'
 materials[0].node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=skin_bsdf.inputs['Roughness'].default_value
 material_index={m.name:i for i,m in enumerate(materials)};headfaces=[]
 for o in heads:
  local={}
  for i,m in enumerate(o.data.materials):
   if m.name not in material_index:material_index[m.name]=len(materials);materials.append(m)
   local[i]=material_index[m.name]
  headfaces.extend((face,local[mat]) for face,mat in triangles(o,True))
 # A fixed authoring variant, never a morph target or animated body scale.
 changed=set();maxdelta=0.;protected=0
 if setting['chestVariant']=='flat':
  for face,_ in bodyfaces:
   for i,r in enumerate(face):
    p=sculpt_chest(r[0],r[2]);delta=(p-r[0]).length
    if delta>0:
     if r[3] is not None:changed.add(r[3])
     maxdelta=max(maxdelta,delta)
     eps=.0001;columns=[]
     for axis in range(3):
      step=Vector();step[axis]=eps
      columns.append((sculpt_chest(r[0]+step,r[2])-sculpt_chest(r[0]-step,r[2]))/(2*eps))
     jacobian=Matrix(columns).transposed()
     assert jacobian.determinant()>.1,'Chest compression must retain positive local depth'
     normal=(jacobian.inverted().transposed()@r[1]).normalized()
     face[i]=(p,normal,r[2],r[3],r[4],r[5])
 for face,_ in bodyfaces:
  for r in face:
   if r[3] is not None:
    assert r[2]==original_weights[r[3]],'Approved body weights changed'
    if r[3] not in changed:assert r[0]==original_positions[r[3]];protected+=1
 allfaces=bodyfaces+bridge(lower,upper)+headfaces
 shade_neck(allfaces,headfloor,material_index[skin.name])
 tailor(allfaces,materials,setting,pattern)
 has_uvs=any(bool(o.data.uv_layers.active) for o in heads)
 has_vcols=any(any(ca.domain=='CORNER' for ca in o.data.color_attributes) for o in heads)
 positions=[];pattern_positions=[];weights=[];faces=[];normalvalues=[];uvvalues=[];colvalues=[];matids=[];weld={};facekeys=set()
 for face,mat in allfaces:
  ids=[]
  for r in face:
   key=tuple(round(v,6) for v in r[0]) if cut-1e-7<=r[0].z<=headfloor+.001 else None
   index=weld.get(key) if key is not None else None
   if index is None:
    if male:pattern_positions.append(tuple(pattern[r[3]] if r[3] is not None else r[0]))
    index=len(positions);positions.append(tuple(r[0]));weights.append(r[2])
    if key is not None:weld[key]=index
   ids.append(index)
  if len(set(ids))<3 or tuple(sorted(ids)) in facekeys:continue
  facekeys.add(tuple(sorted(ids)))
  faces.append(ids);matids.append(mat);normalvalues.extend(tuple(r[1]) for r in face)
  if has_uvs:uvvalues.extend(r[4] for r in face)
  if has_vcols:colvalues.extend(r[5] for r in face)
 from collections import Counter
 edgecounts=Counter();winding=Counter()
 for face in faces:
  keys=[tuple(round(v,6) for v in positions[i]) for i in face]
  if len(set(keys))<3:continue
  for a,b in zip(keys,keys[1:]+keys[:1]):
   edgecounts[tuple(sorted((a,b)))]+=1
   winding[a,b]+=1
 neckedges={edge:n for edge,n in edgecounts.items() if all(cut-1e-6<=p[2]<=headfloor+1e-6 for p in edge)}
 defects=[(edge,n) for edge,n in neckedges.items() if n!=2]
 assert all(winding[a,b]==winding[b,a] for a,b in neckedges),'Inconsistent winding at neck'
 assert not defects,f'Neck boundary/nonmanifold edges: {defects[:8]}'
 mesh=bpy.data.meshes.new(f'{character} male body' if male else f'{character} shared June body');mesh.from_pydata(positions,[],faces);mesh.update()
 if male:
  ref=mesh.attributes.new("pattern","FLOAT_VECTOR","POINT")
  for i,p in enumerate(pattern_positions):ref.data[i].vector=p
 for m in materials:mesh.materials.append(m)
 for face,mat in zip(mesh.polygons,matids):face.material_index=mat;face.use_smooth=True
 assert len(normalvalues)==len(mesh.loops)
 if has_uvs:
  uv_layer=mesh.uv_layers.new(name='UVMap')
  for li,uv in enumerate(uvvalues):uv_layer.data[li].uv=uv
 if has_vcols:
  col_layer=mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='CORNER')
  for li,col in enumerate(colvalues):col_layer.data[li].color=col
 assert not mesh.validate(verbose=True,clean_customdata=False),'Invalid assembled topology'
 mesh.normals_split_custom_set(normalvalues)
 obj=bpy.data.objects.new(character,mesh);bpy.context.collection.objects.link(obj)
 for name in [g.name for g in body.vertex_groups]:obj.vertex_groups.new(name=name)
 for i,ws in enumerate(weights):
  for name,w in sorted(ws.items()):
   if w>1e-8:obj.vertex_groups[name].add([i],w,'REPLACE')
 modifier=obj.modifiers.new('Approved June Preserve Volume','ARMATURE');modifier.object=arm;modifier.use_deform_preserve_volume=True;obj.parent=arm
 obj['skinning']='dualQuaternion';obj['chestVariant']=setting['chestVariant'];obj['source']='Approved June body/rig with fixed donor head and palette'
 if male:obj['source']='Male rowing body on June rig with fixed donor head and palette'
 for o in [body]+heads:bpy.data.objects.remove(o,do_unlink=True)
 obj.name=character
 scene=bpy.context.scene;scene.frame_set(1)
 bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);arm.select_set(True);bpy.context.view_layer.objects.active=obj
 bpy.ops.export_scene.gltf(filepath=str(MASTER/f'{character}.glb'),export_format='GLB',use_selection=True,export_animations=True,export_frame_range=True,export_force_sampling=True,export_animation_mode='ACTIVE_ACTIONS',export_nla_strips_merged_animation_name='RowingCycle',export_anim_slide_to_zero=True,export_skins=True,export_yup=True,export_vertex_color='MATERIAL',export_all_vertex_colors=False,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(MASTER/f'{character}.blend'))
 report={'passed':True,'protectedBodyCorners':protected,'maximumProtectedPositionDelta':0,'maximumBodyWeightDelta':0,'changedChestVertices':len(changed),'maximumChestDisplacement':maxdelta,'neckCutSourceHeight':config['neckCut'],'eyeHeight':eyeheight+setting['headLift'],'headUniformScale':factor,'headTranslation':list(shift),'verticalHeadShift':heightShift,'neckBridgeTriangles':len(allfaces)-len(bodyfaces)-len(headfaces),'neckTopologyCheck':{'passed':True,'edges':len(neckedges),'boundaryEdges':0,'nonManifoldEdges':0}}
 (folder/'source-identity.json').write_text(json.dumps(report,indent=2)+'\n')
 entries.append({**setting,'bodySource':source.name,'bodySha256':sha(source),'file':f'{character}.glb','editableBlend':f'{character}.blend','sha256':sha(MASTER/f'{character}.glb'),'triangles':len(faces),'bodyIdentityCheck':report,'clipIdentityCheck':{'passed':False,'reason':'Awaiting exact exported track comparison'},'donor':provenance[character]})
manifest={'sourceBlend':config['sourceBlend'],'sourceBlendSha256':sha(ROOT/config['sourceBlend']),'sourceGLB':config['sourceGLB'],'sourceGLBSha256':sha(ROOT/config['sourceGLB']),'boatFit':config['boatFit'],'characters':entries}
(MASTER/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
