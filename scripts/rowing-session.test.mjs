import { PLAN } from '../src/plan.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Stroke, G } from '../src/stroke.js';
import { Workout } from '../src/workout.js';
import { fmtTime } from '../src/util.js';

function near(a, b, tolerance = 1e-8) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} should be close to ${b}`);
}

test('a single tap completes one drive and rests at hands-away', () => {
  const s = new Stroke(), tap = { queued:true };
  s.update(5, tap);
  assert.equal(tap.queued, false);
  assert.equal(s.mode, 'rec');
  assert.equal(s.p, G.restPoint);
  assert.equal(s.spm, 0);
  assert.ok(s.dist > 0);
  s.reset();
  assert.deepEqual(s, new Stroke());
});

test('releasing mid-slide completes the catch, then stops', () => {
  const s = new Stroke();
  s.update(.3, { held:true });
  assert.ok(s.p > G.restPoint);
  s.update(3, {});
  assert.ok(s.lastCatch > 0);
  assert.equal(s.p, G.restPoint);
  assert.equal(s.spm, 0);
});

test('manual cadence and hull travel stay consistent across display rates', () => {
  for (const rate of [18,24,32]) {
    const distances = [30,59,120].map(fps => {
      const s = new Stroke();
      s.rate = rate;
      for (let i = 0; i < fps * 30; i++) s.update(1 / fps, { held:true });
      near(s.spm, rate);
      return s.dist;
    });
    near(distances[0], distances[1], .02);
    near(distances[0], distances[2]);
  }
});

test('monitor pace drives distance once, with no invented catches between pulses or on disconnect', () => {
  const s = new Stroke(), monitor = { live:true, pace:125, spm:24 };
  s.update(1, {}, monitor);
  assert.equal(s.dist, 0);
  s.catchNow();
  s.update(2.5, {}, monitor);
  near(s.dist, 10);
  near(s.p, 1);
  assert.equal(s.mode, 'rec');
  s.catchNow();
  near(s.spm, 24);
  s.update(3, {}, monitor);
  const last = s.lastCatch;
  s.update(1, {});
  assert.equal(s.lastCatch, last);
  s.update(.1, { queued:true });
  assert.equal(s.mode, 'drive');
});

test('time and distance intervals credit the correct fractions of boundary frames and exclude rest', () => {
  const w = new Workout([
    { type:'row', by:'time', amount:10 },
    { type:'rest', by:'time', amount:5 },
    { type:'row', by:'distance', amount:20 },
  ]);
  assert.equal(w.update(1, 0, false, false), null);
  assert.equal(w.update(0, 0, true, true), 'start');
  assert.equal(w.update(10.05, 40.2, true, false), 'stage');
  near(w.elapsed, .05);
  near(w.summary().dist, 40);
  assert.equal(w.update(5, 60.2, false, true), 'stage');
  near(w.summary().dist, 40.2);
  near(w.summary().time, 10.05);
  assert.equal(w.update(5, 80.2, true, true), 'done');
  const summary = w.summary();
  near(summary.dist, 60);
  near(summary.time, 15);
  near(summary.split, 125);
  assert.equal(w.workStrokes, 2);
  assert.equal(summary.intervals.length, 2);
  near(summary.intervals[1].time, 5);
});

test('a stage finishing on the burst threshold takes priority', () => {
  const w = new Workout([{ type:'row', by:'distance', amount:100,
    burst:{ first:25, every:60, strokes:10, intensity:'high' } }]);
  w.update(0, 0, true, true);
  assert.equal(w.update(25, 100, true, false), 'done');
});

test('tenths round across minute and digit boundaries without displaying 60 seconds', () => {
  assert.equal(fmtTime(59.99, 1), '1:00.0');
  assert.equal(fmtTime(9.98, 1), '0:10.0');
  assert.equal(fmtTime(59.99), '0:59');
});

test('the first partial drive frame counts, and a stroke stage ends on release',()=>{
  const w = new Workout([{type:'row',by:'strokes',amount:1},{type:'row',by:'strokes',amount:1}]);
  assert.equal(w.update(.02,.1,true,true),'start');
  assert.equal(w.remaining(.1),1);
  assert.equal(w.update(.83,2,false,false),'stage');
  near(w.intervals[0].time,.85);
  near(w.intervals[0].dist,2);
  assert.equal(w.update(1.65,6,true,true),null);
  assert.equal(w.update(.85,9,false,false),'done');
  near(w.summary().dist,9);
  near(w.summary().time,3.35);
  assert.equal(w.workStrokes,2);
});

test('a burst counts only drives started after the cue, through their release',()=>{
  const w = new Workout([{type:'row',by:'time',amount:60,burst:{first:.2,every:45,strokes:1}}]);
  w.update(0,0,true,true);
  assert.equal(w.update(.2,1,true,false),'burst');
  assert.equal(w.update(.65,2,false,false),null);
  assert.equal(w.update(1.65,5,true,true),null);
  assert.equal(w.update(.85,7,false,false),'burstEnd');
});

test('every training session finishes with the prescribed work intervals and no rest time',()=>{
  for (const {stages} of PLAN.flatMap(week=>week.sessions)) {
    const stroke = new Stroke(), workout = new Workout(stages);
    for (let i=0; i<120000 && workout.state!=='done'; i++) {
      const previous = stroke.mode;
      stroke.update(.05, {held:workout.stage.type==='row'});
      const driving = stroke.mode==='drive';
      const dt = workout.state==='waiting' ? stroke.time - (stroke.lastCatch ?? stroke.time) : .05;
      workout.update(dt, stroke.dist, driving, driving && previous==='rec');
    }
    assert.equal(workout.state,'done');
    const {intervals,time} = workout.summary();
    assert.equal(intervals.length,workout.rowCount);
    near(intervals.reduce((total,row)=>total+row.time,0),time,1e-7);
    stages.filter(s=>s.type==='row').forEach(({by,amount},i)=>{
      if (by==='distance') near(intervals[i].dist,amount);
      if (by==='time') near(intervals[i].time,amount);
    });
  }
});

test('coarse monitor metres count once while the hull glides between packets', () => {
  const s = new Stroke(), monitor = {live:true, deviceDist:590, pace:0, spm:19};
  s.update(1, {}, monitor);
  assert.equal(s.dist, 0);
  // A distance packet can arrive just before the matching stroke count.
  monitor.deviceDist = 600;
  s.update(.01, {}, monitor);
  s.catchNow();
  s.update(.01, {}, monitor);
  assert.equal(s.dist, 10);
  assert.ok(s.riverDist > 0 && s.riverDist < .01);
  for (let i = 0; i < 3; i++) {
    s.update(6, {}, monitor);
    monitor.deviceDist += 10;
    s.update(.01, {}, monitor);
  }
  s.update(15, {}, monitor);
  assert.equal(s.dist, 40);
  near(s.riverDist, 40, .002);
  monitor.deviceDist = 0;
  s.update(.1, {}, monitor);
  assert.equal(s.dist, 40);
});
