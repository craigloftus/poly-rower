import test from 'node:test';
import assert from 'node:assert/strict';
import { bank, centre, cuts, eyot, places, metres, finish, heading, riverX, islandBank, islandStart, islandEnd } from '../src/fen/river.js';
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

test('All named stops load on the 5 km route and release their scenery on departure', async () => {
  const { Group,MeshBasicMaterial }=await import('three/webgpu');
  const { settlements }=await import('../src/fen/places.js');
  const scene=new Group(), material=new MeshBasicMaterial();
  const update=settlements(scene,material);
  assert.equal(finish,5000);
  assert.equal(new Set(places.map(p=>p.id)).size,places.length);
  for(const {x,side} of places){
    assert.ok(metres(x)<=finish);
    update(x,10);
    const here=scene.children.find(child=>child.position.x===x);
    assert.equal(here.position.z,bank(x,side));
    for(const mesh of here.children){
      const pos=mesh.geometry.attributes.position;
      assert.ok(pos.count>0 && pos.array.every(Number.isFinite));
      assert.equal(pos.count,mesh.geometry.attributes.pigment.count);
    }
    update(0,12);
    assert.equal(scene.children.length,0);
  }
  material.dispose();
});
