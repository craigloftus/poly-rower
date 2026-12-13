import test from 'node:test';
import assert from 'node:assert/strict';
import { bank, centre, cuts, eyot, views, metres, finish, heading, riverX, islandBank, islandStart, islandEnd } from '../src/fen/river.js';
import { G } from '../src/stroke.js';

test('Fen route credits true metres through the bends', () => {
  let travelled = 0;
  let prev = riverX(0);
  assert.equal(prev, 0);
  for (let i=1; i<=finish*10; i++) {
    const x = riverX(i/10);
    travelled += Math.hypot(x-prev, centre(x)-centre(prev));
    assert.ok(x > prev);
    assert.ok(Math.abs(i/10 - travelled) < .001);
    prev = x;
  }
});

test('Both outstretched blades clear the main banks and the island', () => {
  for (let i=0; i<=finish*4; i++) {
    const x = riverX(i/4), a = heading(x);
    for (const s of [-1,1]) {
      const span = s*(G.pinZ+G.outboard+.25);
      const tip = x - Math.sin(a)*span;
      const z = centre(x) + Math.cos(a)*span;
      assert.ok(s*(bank(tip,s)-z)>0, 'main bank at '+tip);
      if (tip>=islandStart && tip<=islandEnd) {
        const island = islandBank(tip,-1);
        assert.ok(z<island, 'island at '+tip);
      }
    }
  }
});

test('Fen has shallow margins and a continuous sculling channel over riffles and pools', async () => {
  const { depth } = await import('../src/fen/bed.js');
  let shallow = Infinity, deep = 0;
  for (let i = 0; i <= finish * 8; i++) {
    const x = riverX(i / 8);
    const mid = depth(x, centre(x));
    shallow = Math.min(shallow, mid);
    deep = Math.max(deep, mid);
    assert.ok(mid > .35 && mid < 1.75, 'clear channel at ' + x);
    for (const side of [-1, 1]) {
      assert.ok(depth(x, bank(x, side)) < .2);
    }
    if (x >= islandStart + 3 && x <= islandEnd - 3) {
      assert.ok(depth(x, islandBank(x, -1)) < .2);
    }
  }
  assert.ok(shallow < .55 && deep > 1.25);
});

test('Every island leaves a deep main fairway and an open backwater', async () => {
  const { depth } = await import('../src/fen/bed.js');
  for (const [a,b,s] of cuts) {
    for (let x=a; x<=b; x+=.25) {
      const inner=eyot(x,-s), outer=eyot(x,s);
      assert.ok(s*(inner-centre(x))>G.pinZ+G.outboard+2);
      assert.ok(s*(bank(x,s)-outer)>4);
      assert.ok(depth(x,inner)<.2 && depth(x,outer)<.2);
      assert.ok(depth(x,(outer+bank(x,s))/2)>.35);
    }
  }
});

test('All views lie on the course and the winter crossing clears both blades', async () => {
  const { track, at } = await import('../src/fen/land.js');
  assert.equal(finish,5000);
  assert.equal(new Set(views.map(([id])=>id)).size,views.length);
  for(const [id,,x] of views)assert.ok(metres(x)>=0 && metres(x)<finish,id);
  for(const z of [7,31]){
    const pier=track(z);
    for(let x=pier-6;x<pier+6;x+=.25){
      assert.ok(Math.hypot(x-pier,z-centre(x))>G.pinZ+G.outboard+3);
    }
  }
  // The front court should sit on the dry bench, with no buried doorsteps.
  for(let x=1889;x<1979;x+=1){
    assert.ok(at(x,54,1)>7.5 && at(x,54,1)<8.51);
  }
});

test('A complete row streams finite geometry and releases the previous reaches', async () => {
  const { Group,MeshBasicMaterial }=await import('three/webgpu');
  const { valleyLife }=await import('../src/fen/valley-life.js');
  const scene=new Group(), material=new MeshBasicMaterial();
  const update=valleyLife(scene,material);
  const checked=new WeakSet();
  for(let lap=0;lap<2;lap++)for(let m=0;m<=finish;m+=35){
    update(riverX(m),lap*2100+m/3);
    assert.ok(scene.children.length<=3);
    for(const group of scene.children)for(const mesh of group.children){
      assert.ok(mesh.position.toArray().every(Number.isFinite));
      const geo=mesh.geometry;
      if(checked.has(geo))continue;
      checked.add(geo);
      const pos=geo.attributes.position;
      assert.ok(pos.count>0 && pos.array.every(Number.isFinite));
      assert.equal(pos.count,geo.attributes.pigment.count);
    }
  }
  assert.equal(scene.children.length,0);
  material.dispose();
});
