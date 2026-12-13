import * as THREE from 'three';
import { batchScenery } from './static-batch.js';
import { mat, rng } from './util.js';
import { LEG, sitesBetween } from './river-route.js';
import { makeLandmark } from './landmarks.js';
import { jitterGeo, makeTree, makePine, cmat, GREENS, DARKGREENS } from './scenery.js';

// The river: a meandering centreline parameterised by distance rowed (s).
// The boat travels through a static world; bank scenery is generated in
// deterministic chunks around the visible stretch and discarded behind.

export const RIVER_HALF = 15;   // centreline to bank waterline, metres
export const CHUNK = 120;
const VIEW_AHEAD = 540;
const VIEW_BEHIND = 160;
const MARKER_EVERY = 50;
export const START = 300;              // river behind the start line, so 0 m isn't a lake edge

// ----------------------------------------------------------- centreline ----
// gentle heading meanders; min turn radius ~180 m so an 8 m shell looks fine
const heading = (s) => 0.38 * Math.sin(s * 0.012 + 1.3) + 0.20 * Math.sin(s * 0.0047);

const STEP = 2;
const lut = [{ x: 0, z: 0 }];
function extend(toS) {
  while ((lut.length - 1) * STEP < toS + STEP) {
    const s = (lut.length - 1) * STEP;
    const th = heading(s + STEP / 2); // midpoint integration
    const p = lut[lut.length - 1];
    lut.push({ x: p.x + Math.cos(th) * STEP, z: p.z - Math.sin(th) * STEP });
  }
}

// position + heading at raw course parameter sw (metres from river source)
function rawFrame(sw, out = {}) {
  if (sw < 0) sw = 0;
  extend(sw);
  const i = Math.min(Math.floor(sw / STEP), lut.length - 2);
  const t = sw / STEP - i;
  const a = lut[i], b = lut[i + 1];
  out.x = a.x + (b.x - a.x) * t;
  out.z = a.z + (b.z - a.z) * t;
  out.th = heading(sw);
  return out;
}

// position + heading at distance rowed; heading is yaw about +Y
export function frame(s, out = {}) {
  return rawFrame(s + START, out);
}

const _f = {};
// lat: signed lateral offset, + to the boat's port side at that point
function place(obj, sw, lat, yaw = 0) {
  rawFrame(sw, _f);
  obj.position.x = _f.x + Math.sin(_f.th) * lat;
  obj.position.z = _f.z + Math.cos(_f.th) * lat;
  obj.rotation.y = _f.th + yaw;
}

export function placeSite(object, site) {
  place(object, START + site.at, site.bank, site.bank > 0 ? Math.PI : 0);
  return object;
}

// deterministic relief noise keyed on position, so chunk edges always match
const hash = (s, k) => {
  const v = Math.sin(s * 0.137 + k * 7.31) * 437.5853;
  return v - Math.floor(v);
};

// ---------------------------------------------------------------- banks ----
// a ground ribbon following the curve between two lateral offsets
function ribbon(side, s0, s1, latA, latB, yFn, color) {
  const segs = Math.ceil((s1 - s0) / 12);
  const pos = [];
  for (let k = 0; k <= segs; k++) {
    const s = s0 + (s1 - s0) * (k / segs);
    rawFrame(s, _f);
    for (const [lat, edge] of [[latA, 0], [latB, 1]]) {
      const l = side * lat;
      pos.push(_f.x + Math.sin(_f.th) * l, yFn(s, edge), _f.z + Math.cos(_f.th) * l);
    }
  }
  const idx = [];
  for (let k = 0; k < segs; k++) {
    const i = k * 2;
    idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  let m = ribbonMats.get(color);
  if (!m) { m = mat(color, { side: THREE.DoubleSide }); ribbonMats.set(color, m); }
  return new THREE.Mesh(g, m);
}
const ribbonMats = new Map();

// reeds are instanced: one mesh per chunk keeps draw calls sane
const reedGeo = new THREE.ConeGeometry(0.045, 1, 4);
reedGeo.translate(0, 0.5, 0);
const reedMat = mat(0x87a06b);
const _m4 = new THREE.Matrix4();
const _q4 = new THREE.Quaternion();
const _e4 = new THREE.Euler();
const _s4 = new THREE.Vector3();
const _p4 = new THREE.Vector3();

export function buildChunk(ci) {
  const r = rng(4242 + ci * 131);
  const g = new THREE.Group();
  const s0 = ci * CHUNK, s1 = s0 + CHUNK;
  const W = RIVER_HALF;
  const reedXf = [];
  // Include neighbours in the exclusion zone, even across a chunk seam.
  const sites = sitesBetween(s0-START-40, s1-START+40).filter(site => site.id !== 'fish');
  for (const site of sites) {
    if (site.at+START >= s0 && site.at+START < s1) g.add(placeSite(makeLandmark(site.id), site));
  }
  // Preserve the original kilometre cycle of riverbank vegetation.
  const zone = Math.max(0, Math.round(((s0+s1)/2-START)/LEG)) % 4;
  const meadow = zone === 2, forest = zone === 3;

  for (const side of [-1, 1]) {
    const clear = (s, radius) => sites.every(site =>
      side * site.bank < 0 || Math.abs(START + site.at - s) > radius);
    // shore slope rises out of the water, then the near shelf and far band;
    // shared edge expressions keep everything continuous across chunks
    const shoreTop = (s) => 0.34 + hash(s, side + 2) * 0.22;
    const shelfTop = (s) => 1.5 + hash(s, side) * 1.4;
    const sand = s => .085 + hash(s, side + 7) * .11;
    g.add(ribbon(side, s0, s1, W - 4.5, W - 2.2,
      (s, edge) => edge ? sand(s) : -.55, 0xc7b486));
    g.add(ribbon(side, s0, s1, W - 2.2, W - 1,
      (s, edge) => edge ? shoreTop(s) : sand(s), 0x7da25e));
    g.add(ribbon(side, s0, s1, W - 1, W + 42,
      (s, edge) => edge ? shelfTop(s) : shoreTop(s), 0x86ac63));
    g.add(ribbon(side, s0, s1, W + 42, W + 150,
      (s, edge) => edge ? 4.0 + hash(s, side + 4) * 3.0 : shelfTop(s), 0x6f9d57));

    // bank mounds
    for (let i = 0; i < 4; i++) {
      const mound = new THREE.Mesh(
        jitterGeo(new THREE.IcosahedronGeometry(1, 1), r, 0.18),
        cmat(GREENS[(r() * GREENS.length) | 0]));
      mound.scale.set(9 + r() * 10, 2.2 + r() * 2.6, 5 + r() * 5);
      const along = s0 + (i + r() * .9) * CHUNK/4;
      // Allow for the long axis when a mound turns across the bank.
      const bank = W + (clear(along, 27) ? 5 : 32) + r()*12;
      const yaw = r()*Math.PI;
      const radius = Math.hypot(mound.scale.x*Math.sin(yaw), mound.scale.z*Math.cos(yaw));
      place(mound, along, side * Math.max(bank, W + radius*1.1 - 2), yaw);
      mound.position.y = -0.5;
      g.add(mound);
    }
    // darker band behind for depth
    for (let i = 0; i < 3; i++) {
      const mound = new THREE.Mesh(
        jitterGeo(new THREE.IcosahedronGeometry(1, 1), r, 0.2),
        cmat(DARKGREENS[(r() * DARKGREENS.length) | 0]));
      mound.scale.set(20 + r() * 20, 5 + r() * 6, 12 + r() * 10);
      place(mound, s0 + (i + r()) * (CHUNK / 3), side * (W + 45 + r() * 40));
      mound.position.y = -0.8;
      g.add(mound);
    }
    // trees: a few denser groves plus scattered singles
    const grove = [s0 + r() * CHUNK, s0 + r() * CHUNK, s0 + r() * CHUNK];
    for (let i = 0; i < (meadow ? 12 : forest ? 33 : 24); i++) {
      const pine = forest || (zone === 1 && r() < .25);
      const tree = pine ? makePine(r, 2.2 + r()*2.8) : makeTree(r, 1.6 + r()*2.4);
      const sT = i < 15
        ? grove[i % grove.length] + (r() - 0.5) * 22
        : s0 + r() * CHUNK;
      const bank = (clear(sT, 14) ? 3.5 : 20) + r() * 20;
      place(tree, sT, side * (W + bank), r() * Math.PI * 2);
      tree.position.y = .19 + bank*.024;
      g.add(tree);
    }
    if (meadow) {
      for (let i=0; i<46; i++) {
        const sw = s0 + CHUNK*r();
        if (!clear(sw, 8)) continue;
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cmat(r() < .6 ? 0xe8bc50 : 0xb5bd58));
        bush.scale.set(.7 + 2*r(), .4 + .48*r(), .8);
        place(bush, sw, side * (W + 5*r()));
        bush.position.y = .44;
        g.add(bush);
      }
    }
    // rocks settled into the shore slope, half in the water
    for (let i = 0; i < 4; i++) {
      const rock = new THREE.Mesh(
        jitterGeo(new THREE.IcosahedronGeometry(1, 0), r, 0.3),
        cmat(0x8d8f7e));
      rock.scale.setScalar(0.4 + r() * 1.3);
      const along = s0 + r()*CHUNK;
      place(rock, along, side * (W - 3 + r() * 3.5));
      rock.position.y = -0.12 * rock.scale.x;
      if (clear(along, 9)) g.add(rock);
    }
    // reed beds: broad patches rooted in the shallows
    for (let i = 0; i < 4; i++) {
      const sR = s0 + (i + r()) * (CHUNK / 4);
      const latR = W - 3 + r() * 2.5;
      const along = 2.5 + r() * 4, deep = 1.2 + r() * 1.6;
      const n = 12 + (r() * 10) | 0;
      const open = clear(sR, 10);
      for (let k = 0; k < n; k++) {
        rawFrame(sR + (r() - 0.5) * along, _f);
        const l = side * (latR + (r() - 0.5) * deep);
        _p4.set(_f.x + Math.sin(_f.th) * l, -0.1 + r() * 0.15, _f.z + Math.cos(_f.th) * l);
        _e4.set((r() - 0.5) * 0.22, r() * Math.PI, (r() - 0.5) * 0.22);
        _q4.setFromEuler(_e4);
        _s4.setScalar(1).y = 0.6 + r() * 0.9;
        if (open) reedXf.push(_m4.compose(_p4, _q4, _s4).clone());
      }
    }
  }

  // Regatta buoys stay in the water after passing. A taller striped pair
  // marks every timed crossing. Keep the central 9 m free for the blades.
  for (let sw = Math.ceil(s0/MARKER_EVERY)*MARKER_EVERY; sw < s1; sw += MARKER_EVERY) {
    const gate = (sw-START) % LEG === 0;
    for (const side of [-1,1]) {
      const buoy = new THREE.Mesh(new THREE.IcosahedronGeometry(gate ? .34 : .21, 1),
        cmat(gate ? 0xe97839 : 0xffcd62));
      place(buoy, sw, side * 5);
      buoy.position.y = .035;
      g.add(buoy);
      if (gate) {
        const spar = new THREE.Mesh(new THREE.CylinderGeometry(.09,.15,.93,8),cmat(0xfff4cf));
        place(spar, sw, side*5);
        spar.position.y = .7;
        g.add(spar);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,.24,8),cmat(0xe97839));
        place(cap, sw, side*5);
        cap.position.y = 1.13;
        g.add(cap);
      }
    }
  }
  batchScenery(g, 60, true);
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, reedXf.length);
  for (let i = 0; i < reedXf.length; i++) reeds.setMatrixAt(i, reedXf[i]);
  g.add(reeds);
  return g;
}

// all chunk materials are shared module-level caches; only geometry (and
// instance buffers) belong to the chunk
function disposeGroup(g) {
  g.traverse((m) => {
    if (!m.isMesh) return;
    if (m.isInstancedMesh) m.dispose();
    if (m.geometry !== reedGeo) m.geometry.dispose();
  });
}

// -------------------------------------------------------------- markers ----
class Markers {
  constructor(parent, onPop) {
    this.parent = parent;
    this.onPop = onPop;
    this.next = LEG;
    this.finish = null;
  }

  // Distance goals have their own flags and a line across the lane.
  setFinish(s) {
    if (this.finish) this.disposeFinish();
    if (s == null) return;
    const g = new THREE.Group();
    const fade = [];
    const poleM = new THREE.MeshStandardMaterial({
      color: 0xf2efe4, roughness: 0.9, flatShading: true, transparent: true,
    });
    const flagM = new THREE.MeshStandardMaterial({
      color: 0xffb23d, roughness: 0.8, flatShading: true, transparent: true,
    });
    const flags = [];
    for (const sd of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 2.32, 6), poleM);
      pole.position.set(0, 1.12, sd * 4.1);
      g.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.43, 0.87), flagM);
      flag.position.set(0, 2.02, sd * 3.65);
      g.add(flag);
      flags.push(flag);
    }
    const lineM = new THREE.MeshBasicMaterial({
      color: 0xffb23d, transparent: true, opacity: 0.68, depthWrite: false,
    });
    const lineGeo = new THREE.PlaneGeometry(.28, 8.2);
    lineGeo.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeo, lineM);
    line.position.y = 0.05;
    g.add(line);
    fade.push({ m: poleM, base: 1 }, { m: flagM, base: 1 }, { m: lineM, base: 0.68 });
    place(g, s + START, 0);
    this.parent.add(g);
    this.finish = { g, s, flags, fade, pop: -1 };
  }

  disposeFinish() {
    this.parent.remove(this.finish.g);
    this.finish.g.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
    for (const f of this.finish.fade) f.m.dispose();
    this.finish = null;
  }

  update(dt, dist, time) {
    if (dist >= this.next) {
      const line = Math.floor(dist / LEG) * LEG;
      this.next = line + LEG;
      if (!this.finish || Math.abs(this.finish.s - line) > 1) {
        const {x,z} = frame(line);
        this.onPop?.(new THREE.Vector3(x, 0, z));
      }
    }
    if (this.finish) {
      const f = this.finish;
      if (f.pop < 0) {
        for (const fl of f.flags) fl.rotation.x = Math.sin(time * 2.2 + fl.position.z) * 0.14;
        if (dist >= f.s) f.pop = 0;
      } else {
        f.pop += dt;
        const k = f.pop / 0.9;
        if (k >= 1) this.disposeFinish();
        else {
          f.g.position.y = k * 0.8;
          for (const fd of f.fade) fd.m.opacity = fd.base * (1 - k);
        }
      }
    }
  }

  reset() {
    this.next = LEG;
    if (this.finish) this.disposeFinish();
  }
}

// --------------------------------------------------------------- course ----
export class Course {
  constructor(scene, onMarker, requestChunk) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.chunks = new Map();
    this.pending = new Set();
    this.requestChunk = requestChunk;
    this.range = [0, 0];
    this.markers = new Markers(this.group, onMarker);
  }

  update(dt, dist, time) {
    const sw = dist + START;
    const lo = Math.max(0, Math.floor((sw - VIEW_BEHIND) / CHUNK));
    // Prepare one full chunk beyond visibility, before the boat needs it.
    const hi = Math.floor((sw + VIEW_AHEAD) / CHUNK) + 1;
    this.range = [lo, hi];
    for (let i = lo; i <= hi; i++) {
      if (!this.chunks.has(i) && !this.pending.has(i)) {
        this.pending.add(i);
        this.requestChunk(i).then(c => {
          if (i < this.range[0] || i > this.range[1]) { this.pending.delete(i); disposeGroup(c); return; }
          this.chunks.set(i, c);
          this.group.add(c);
          this.pending.delete(i);
        }).catch(error => console.error('River scenery failed to load', error));
      }
    }
    for (const [i, c] of this.chunks) {
      if (i < lo || i > hi) {
        this.group.remove(c);
        disposeGroup(c);
        this.chunks.delete(i);
      }
    }
    this.markers.update(dt, dist, time);
  }

  // place (or clear, with null) the goal-line marker at a distance rowed
  setFinish(dist) {
    this.markers.setFinish(dist);
  }

  reset() {
    this.markers.reset();
  }
}
