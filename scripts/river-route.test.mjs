import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Course, frame, buildChunk, START, CHUNK } from '../src/course.js';
import { RiverLife } from '../src/river-life.js';
import { RiverLog, landmark, sitesBetween } from '../src/river-route.js';

test('river legs interpolate crossings, include the final partial leg and never duplicate a line',()=>{
  const log=new RiverLog();
  log.update(249,59);
  log.update(251,61);
  log.update(500,120);
  log.update(500,120);
  assert.deepEqual(log.intervals(),Array(2).fill({dist:250,time:60,split:120}));
  log.update(1050,230);
  assert.equal(log.rows.length,4);
  assert.deepEqual(log.intervals().at(-1),{dist:50,time:10,split:100});
});

test('5 km has 20 unique stops, then mirrors the route, with sightings between gates',()=>{
  const sites=sitesBetween(0,5000);
  assert.equal(new Set(sites.map(site=>site.at)).size,40);
  assert.equal(new Set(sites.filter(site=>site.distance!=null).map(site=>site.name)).size,20);
  for(let i=0;i<20;i++) {
    assert.equal(landmark(i+20).id,landmark(i).id);
    assert.equal(landmark(i+20).bank,-landmark(i).bank);
  }
  assert.deepEqual(sitesBetween(0,120).map(site=>site.at),[33,107]);
});

test('moving subjects stay at their own sites across laps and reuse six rigs',()=>{
  const scene=new THREE.Scene();
  const life=new RiverLife(scene,{splash(){},ring(){}});
  const sites=sitesBetween(0,20000).filter(site=>site.motion);
  for (const site of sites) {
    for (const d of [site.at-125, site.at, site.at+62]) {
      life.update(d,d/4);
      const rig=life.rigs.get(site.motion);
      assert.equal(rig.root.visible,true);
      assert.equal(rig.at,site.at);
      const {x,z}=frame(site.at);
      assert.ok(Math.abs(Math.hypot(rig.root.position.x-x,rig.root.position.z-z)-Math.abs(site.bank))<.001);
    }
  }
  assert.equal(scene.children.length,6);
});

test('trout splashes on takeoff and landing, once each even when paused',()=>{
  const splashes=[];
  const life=new RiverLife(new THREE.Scene(),{splash(pos){ splashes.push(pos); },ring(){}});
  life.update(74,10);
  assert.equal(splashes.length,0);
  life.update(75,11);
  life.update(75,11);
  assert.equal(splashes.length,1);
  life.update(80,12.2);
  life.update(80,12.2);
  assert.equal(splashes.length,2);
  assert.ok(Math.abs(splashes[0].distanceTo(splashes[1])-4)<.001);
});

test('crossings trigger once at the correct point, defer to the finish and re-arm on reset',()=>{
  const events=[];
  const course=new Course(new THREE.Scene(),point=>events.push(point),async()=>new THREE.Group());
  for (const d of [0,249.99,250,250,251]) course.update(.01,d,1);
  const {x,z}=frame(250);
  assert.deepEqual(events,[new THREE.Vector3(x,0,z)]);
  course.setFinish(500);
  course.update(.02,499.9,1);
  assert.equal(course.markers.finish.pop,-1);
  course.update(.02,500,1);
  assert.equal(course.markers.finish.pop,0);
  assert.equal(events.length,1);
  course.reset();
  course.update(.02,250,2);
  assert.equal(events.length,2);
});

test('10 km of streamed scenery leaves room for the scull and its chase camera',()=>{
  // Index the centreline by world X (monotone along this course). Project
  // nearby vertices on the local bank normal to measure lateral clearance.
  const path=[];
  for(let m=-START; m<=10000+3*CHUNK; m++) {
    const point=frame(m);
    path[Math.round(point.x)]=point;
  }
  for(let index=Math.floor(START/CHUNK);index*CHUNK<=10000+START;index++) {
    for(const mesh of buildChunk(index).children) {
      if (mesh.isInstancedMesh) continue;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++) {
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        if(y<0 || y>3.3) continue;
        const c=path[Math.round(x)];
        if (!c || Math.abs(z-c.z)>10) continue;
        const lateral=Math.abs((x-c.x)*Math.sin(c.th)+(z-c.z)*Math.cos(c.th));
        if (y<1.3 && Math.abs(lateral-5)<.4) continue; // paired buoys
        assert.ok(lateral>7.5,`scenery ${lateral} m from centre in chunk ${index}`);
      }
    }
  }
});
