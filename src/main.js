import * as THREE from 'three';
import { createFramePacer } from './render-budget.js';
import { createPerformanceMonitor } from './performance-monitor.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { World, createRiverScene } from './world.js';
import { RiverLife } from './river-life.js';
import { Course, frame as courseFrame } from './course.js';
import { createCourseBuilder } from './course-builder.js';
import { Boat } from './boat.js';
import { Rower } from './rower.js';
import { G } from './stroke.js';
import { SEAT_CATCH } from './rowing-fit.js';
import { landmark } from './river-route.js';
import { Sounds } from './audio.js';
import { lerp } from './util.js';
import { createSession } from './row-session.js';

// ------------------------------------------------------------ renderer -----
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
let resolutionOverride = null;
const resizeResolution = () => renderer.setPixelRatio(resolutionOverride ?? devicePixelRatio);
resizeResolution();
renderer.info.autoReset = false; // count the reflection and scene together
renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('app').appendChild(renderer.domElement);

const { scene, sun, sunDir } = createRiverScene();

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 1500);

// the course start is not at the world origin: build the camera rig there
const f0 = courseFrame(0, {});
const _yaw0 = new THREE.Matrix4().makeRotationY(f0.th);
const startRel = (x, y, z) =>
  new THREE.Vector3(x, y, z).applyMatrix4(_yaw0).add(new THREE.Vector3(f0.x, 0, f0.z));
camera.position.copy(startRel(0, 3.9, 1.4));

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(startRel(10, 1.7, 0));
controls.enableDamping = true;
controls.dampingFactor = 0.07;

controls.maxDistance = 60;
controls.maxPolarAngle = 1.52;

// ------------------------------------------------------------- lights ------
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left:-1.4, right:1.4, bottom:-1.4, top:1.4, near:.2, far:6 });
sun.shadow.normalBias = .003;
sun.shadow.radius = 3;
sun.shadow.intensity = .68;

// -------------------------------------------------------------- actors -----
const sounds = new Sounds();
const world = new World(scene);
const life = new RiverLife(scene, world.fx);
const course = new Course(scene, (pos) => {
  sounds.pop();
  world.fx.ring(pos, 0.5, 1.1, 1.4);
}, createCourseBuilder());

const boatGroup = new THREE.Group();
boatGroup.rotation.order = 'YXZ';
scene.add(boatGroup);
const boat = new Boat(boatGroup);
boat.group.traverse(mesh => { if (mesh.isMesh) mesh.receiveShadow = true; });
const rower = new Rower(boatGroup);

// soft contact shadow under the hull
const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(1, 24),
  new THREE.MeshBasicMaterial({ color: 0x1c3a40, transparent: true, opacity: 0.16, depthWrite: false }));
shadow.rotation.order = 'YXZ';
shadow.rotation.set(-Math.PI / 2, 0, 0);
shadow.scale.set(4.4, 0.55, 1);
shadow.position.y = 0.035;
scene.add(shadow);

let prevBlade = .2, dripT = 0;
const session = createSession({
  camera, controls, heading: f0.th, rower, sounds, landmark,
  onReset() { prevBlade = .2; course.reset(); },
  setFinish: distance => course.setFinish(distance),
});
const { stroke, input, views, ftms, screenWakeLock, beginWorkout } = session;

// --------------------------------------------------------------- loop ------
let last = performance.now();
const _w = new THREE.Vector3();
const _frame = {};

function bladeWorld(tipLocal) {
  return _w.copy(tipLocal).applyMatrix4(boatGroup.matrix);
}

// dev handle for poking the sim from the console
window.__sim = Object.assign(session.debug, {
  camera, controls, scene, boat, course, world, renderer,
  step(ms = 16) { last -= ms; renderFrame(performance.now()); }, // manual frame, e.g. for hidden tabs
});

const perf = createPerformanceMonitor(renderer, () => ({
  character: rower.character, characterReady: rower.ready, characterVisible: rower.group.visible,
  targetFps: session.active ? 120 : 30, visibility: document.visibilityState, viewport: [innerWidth, innerHeight], distance: Math.round(stroke.dist),
  wakeLock: screenWakeLock.status,
}));
if (perf) {
  perf.onCaptureStart = () => { if (!rower.ready || ftms.connected) return false; beginWorkout(); input.held = true; };
  perf.onCaptureEnd = () => { input.held = false; };
  perf.onCharacter = visible => { rower.group.visible = visible; };
  perf.onResolution = value => { resolutionOverride = value === 'auto' ? null : Number(value); resizeResolution(); };
}

const shouldRender = createFramePacer();
function tick(now) {
  perf?.animationFrame(now);
  if (document.hidden || !shouldRender(now, session.active ? 120 : 30)) return;
  renderFrame(now);
  session.frameRendered(now);
}

function renderFrame(now) {
  perf?.begin(now);
  const frameDt = Math.max(0, Math.min((now - last) / 1000, .1));
  last = now;
  const { moving, dt, pose, caught } = session.advance(now, frameDt);
  const t = world.time;

  // follow the river: position + heading from the course centreline
  courseFrame(stroke.riverDist, _frame);
  const c = (G.seatFinish - pose.seat) / (G.seatFinish - SEAT_CATCH);
  boatGroup.position.set(
    _frame.x,
    0.02 * Math.sin(t * 1.1) + 0.012 * Math.sin(t * 1.7) - 0.012 * pose.thrust,
    _frame.z);
  boatGroup.rotation.set(
    .007 * Math.sin(t * .74) + .004 * Math.sin(pose.p * Math.PI) * (pose.mode === 'rec' ? 1 : -1),
    _frame.th,
    0.012 * Math.sin(t * 0.9) + lerp(-0.008, 0.010, c));
  boatGroup.updateMatrix();

  shadow.position.set(_frame.x, 0.035, _frame.z);
  shadow.rotation.y = _frame.th;

  sun.target.position.set(_frame.x, .65, _frame.z);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 3);
  boatGroup.visible = shadow.visible = rower.ready;
  views.update(_frame, frameDt, rower.ready);

  perf?.mark('simulation');
  boat.setPose(pose);
  rower.update(pose);
  perf?.mark('animation');

  // blade water events: entry / exit splashes, release puddles
  if (caught) {
    for (const tip of [boat.bladeL, boat.bladeR]) {
      world.fx.splash(bladeWorld(tip), 7, 0.9);
      world.fx.ring(bladeWorld(tip), 0.22, 0.5, 1.0);
    }
  }
  if (moving && stroke.lastCatch !== null && prevBlade <= -0.02 && pose.blade > -0.02) {
    for (const tip of [boat.bladeL, boat.bladeR]) {
      world.fx.splash(bladeWorld(tip), 9, 1.15);
      world.fx.ring(bladeWorld(tip), 0.40, 0.7, 1.8); // the puddles
    }
  }
  // drips off the blades early in the recovery
  if (moving && stroke.lastCatch !== null && pose.mode === 'rec' && pose.p > 0.05 && pose.p < G.restPoint) {
    dripT -= dt;
    if (dripT <= 0) {
      dripT = 0.08;
      const tip = Math.random() < 0.5 ? boat.bladeL : boat.bladeR;
      world.fx.splash(bladeWorld(tip), 1, 0.15);
    }
  }
  // gentle bow ripple while moving
  if (stroke.v > 0.8 && Math.random() < dt * 3.5) {
    _w.set(4.0, 0, (Math.random() - 0.5) * 0.3).applyMatrix4(boatGroup.matrix);
    world.fx.ring(_w, 0.18, 0.35 + stroke.v * 0.06, 1.3);
  }

  prevBlade = pose.blade;

  const environmentDt = session.paused ? 0 : frameDt;
  world.update(environmentDt, boatGroup.position, _frame.th, session.running ? stroke.v : 0);
  course.update(environmentDt, stroke.riverDist, t);
  life.update(stroke.riverDist, world.time);

  perf?.mark('world');

  perf?.mark('hud');
  perf?.beforeRender();
  renderer.info.reset();
  world.mirror.draw(renderer, scene, camera, now);
  renderer.render(scene, camera);
  perf?.mark('render');
  perf?.end(now);
}

renderer.setAnimationLoop(tick);
document.addEventListener('visibilitychange', () => {
  session.resetInput();
  last = performance.now();
  renderer.setAnimationLoop(document.hidden ? null : tick);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  resizeResolution();
  renderer.setSize(innerWidth, innerHeight);
});
