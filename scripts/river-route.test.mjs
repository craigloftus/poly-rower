import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Course, frame, buildChunk, START, CHUNK } from '../src/course.js';
import { RiverLog, landmark } from '../src/river-route.js';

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
  assert.equal(landmark(4).name,landmark(0).name);
  assert.equal(landmark(4).side,-landmark(0).side);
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
