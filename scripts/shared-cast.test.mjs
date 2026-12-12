import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {CHARACTERS} from '../src/characters.js';

async function load(path) {
  const bytes=await readFile(path);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'GeometryValidation',loadTexture:()=>Promise.resolve(new Texture())}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
}

async function rig(path) {
  const gltf=await load(path);
  const bones=[];
  gltf.scene.traverse(node=>{
    if(node.isBone) bones.push({name:node.name,position:node.position.toArray(),
      quaternion:node.quaternion.toArray(),scale:node.scale.toArray()});
  });
  return {bones:bones.sort((a,b)=>a.name.localeCompare(b.name)),clips:gltf.animations.map(clip=>({
    name:clip.name,duration:clip.duration,tracks:clip.tracks.map(track=>({
      name:track.name,type:track.ValueTypeName,interpolation:track.getInterpolation(),
      times:Array.from(track.times),values:Array.from(track.values),
    })).sort((a,b)=>a.name.localeCompare(b.name)),
  }))};
}

test('every delivered character retains the exact approved June skeleton and rowing clip',async()=>{
  const approved=await rig('validation/reconstruction/fresh-rig/june.glb');
  for(const {id} of CHARACTERS) {
    assert.deepEqual(await rig(`public/characters/${id}.glb`),approved,`${id} changed the approved rig or motion`);
  }
});

test('June keeps the textured head and the full nape curl after neck fairing',async()=>{
  const root='art/characters/shared-cast';
  const {characters}=JSON.parse(await readFile(`${root}/cast.json`));
  const {scale}=JSON.parse(await readFile('validation/reconstruction/fresh-rig/layout.json'));
  const donor=await load(`${root}/june-head.glb`);
  const installed=await load('public/characters/june.glb');
  function hairSize({scene}) {
    const bounds=new Box3();
    scene.updateMatrixWorld(true);
    scene.traverse(node=>{
      if (node.material?.name!=='june · Copper hair') return;
      assert.ok(node.geometry.attributes.color);
      bounds.union(new Box3().setFromBufferAttribute(node.geometry.attributes.position).applyMatrix4(node.matrixWorld));
    });
    assert.ok(!bounds.isEmpty());
    return bounds.getSize(new Vector3());
  }
  const {x,y,z}=hairSize(donor);
  const expected=new Vector3(z,y,x).multiplyScalar(scale*characters.find(c=>c.id==='june').headScale);
  assert.ok(hairSize(installed).distanceTo(expected)<1e-6);
  let skin;
  installed.scene.traverse(node=>{if (node.material?.name==='june · Head Skin') skin=node;});
  assert.ok(skin.geometry.attributes.uv && skin.material.map && skin.material.aoMap);
});

test('the delivered neck tapers from shoulder to nape and keeps a separate kit atlas',async()=>{
  for (const {id} of CHARACTERS) {
    const {scene,parser}=await load(`public/characters/${id}.glb`);
    const {materials,textures,images}=parser.json;
    const kit=materials.filter(m=>m.pbrMetallicRoughness.baseColorTexture &&
      images[textures[m.pbrMetallicRoughness.baseColorTexture.index].source].name===id+' · Race kit');
    assert.equal(kit.length,7,`${id} lost a kit material`);
    const sections=new Map();
    scene.traverse(node=>{
      if (node.material?.name!==id+' · Body Skin') return;
      const {position,uv}=node.geometry.attributes;
      for (let i=0;i<position.count;i++) {
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
        // Elbows share the waistband's height and must stay on plain skin.
        if (Math.abs(z)>.19 && y>.35 && y<.59) {
          assert.ok(uv.getX(i)<.30 && uv.getY(i)>.625,`${id} fabric on forearm`);
        }
        if (y<.92799) continue;
        const height=Math.round(y*1000);
        const row=sections.get(height) ?? {rear:-Infinity,width:0};
        row.rear=Math.max(row.rear,x);
        row.width=Math.max(row.width,Math.abs(z));
        sections.set(height,row);
      }
    });
    const rows=[...sections].sort(([a],[b])=>a-b);
    assert.ok(rows.length>=4,`${id} neck sections`);
    for (let i=1;i<rows.length;i++) {
      const prev=rows[i-1][1],next=rows[i][1];
      assert.ok(next.rear<prev.rear && next.width<prev.width,`${id} nape shelf at ${rows[i][0]} mm`);
    }
  }
});

test('the two bind meshes keep their distinct shoulder and hip widths after delivery',async()=>{
  const {characters}=JSON.parse(await readFile('art/characters/shared-cast/cast.json'));
  for (const {id,body} of characters) {
    const male=['kai','finn'].includes(id);
    assert.equal(body,male?'male':'female');
    const {scene}=await load(`public/characters/${id}.glb`);
    let shoulders=0,hips=0;
    scene.traverse(mesh=>{
      if (!mesh.isSkinnedMesh) return;
      const p=mesh.geometry.attributes.position;
      for (let i=0;i<p.count;i++) {
        const y=p.getY(i),z=Math.abs(p.getZ(i));
        if (y>.81 && y<.90) shoulders=Math.max(shoulders,z*2);
        if (y>.39 && y<.44 && z<.22) hips=Math.max(hips,z*2);
      }
    });
    assert.ok(Math.abs(shoulders-(male ? .486 : .415))<.003,id+' shoulders');
    assert.ok(Math.abs(hips-(male ? .315 : .365))<.003,id+' hips');
  }
});
