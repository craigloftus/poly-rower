import * as THREE from 'three';
import { createFramePacer, createFpsCounter } from './render-budget.js';
import { createPerformanceMonitor } from './performance-monitor.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { riverCamera } from './river-camera.js';
import { World, FOG_COLOR } from './world.js';
import { Course, frame as courseFrame } from './course.js';
import { createCourseBuilder } from './course-builder.js';
import { Boat } from './boat.js';
import { Rower } from './rower.js';
import { CHARACTERS } from './characters.js';
import { Stroke, G } from './stroke.js';
import { fitRowingPose, SEAT_CATCH } from './rowing-fit.js';
import { LEG, landmark, RiverLog } from './river-route.js';
import { Workout } from './workout.js';
import { createScreenWakeLock } from './wake-lock.js';
import { PLAN, completeSession, INTENSITY, customStages, stageSeconds, stageAmount } from './plan.js';
import { FTMS } from './ftms.js';
import { Sounds } from './audio.js';
import { loadPrefs, savePrefs, TARGETS, REPEATS, RESTS } from './prefs.js';
import { BleRecorder } from './recorder.js';
import { Replay, readRecording, rowerFrames, catches } from './replay.js';
import { clamp, lerp, fmtTime } from './util.js';

// ------------------------------------------------------------ renderer -----
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
let resolutionOverride = null;
const resizeResolution = () => renderer.setPixelRatio(resolutionOverride ?? devicePixelRatio);
resizeResolution();
renderer.info.autoReset = false; // count the reflection and scene together
renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(FOG_COLOR, 120, 620);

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
const sunDir = new THREE.Vector3(-0.5, 0.75, 0.35).normalize();
const sun = new THREE.DirectionalLight(0xfff1da, 2.4);
sun.position.copy(sunDir).multiplyScalar(90);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left:-1.4, right:1.4, bottom:-1.4, top:1.4, near:.2, far:6 });
sun.shadow.normalBias = .003;
sun.shadow.radius = 3;
sun.shadow.intensity = .68;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xfff6e7, 0xb9d6cd, 1.62));
scene.add(new THREE.AmbientLight(0xfffaf0, 0.25));

// -------------------------------------------------------------- actors -----
const sounds = new Sounds();
const world = new World(scene);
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

const stroke = new Stroke();
const input = { held: false, queued: false };

// ---------------------------------------------------------------- HUD ------
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const measureFps = params.get('fps') === '1' ? createFpsCounter() : null;
$('fps').hidden = !measureFps;
const elSplit = $('split'), elRate = $('rate'), elDist = $('dist');
const elHint = $('hint'), elHud = $('hud');
const elOverlay = $('overlay'), elSetup = $('setupCard'), elDone = $('doneCard');
const elGoalStat = $('goalStat'), elGoalLabel = $('goalLabel'), elGoalVal = $('goalVal');
const elSession = $('session'), elSessName = $('sessName'), elSessStage = $('sessStage');
const elRateAim = $('rateAim');
const views = riverCamera(camera, controls, elOverlay, f0.th);
const pauseMenu = $('break');
let smoothV = 0, strokes = 0, startTime = null, cadence = 24;
let running = false;
const elapsed = () => startTime === null ? 0 : stroke.time - startTime;

function setRunning(value) {
  running = value;
  if (measureFps) {
    measureFps(0, false);
    $('fps').textContent = '– FPS';
  }
  elOverlay.inert = value;
  elOverlay.classList.toggle('show', !value);
  elHud.inert = !value;
  elHud.classList.toggle('started', value);
  controls.enabled = value;
  clearInput();
}

// Keep touch orbit separate from rowing. A short tap queues one stroke,
// the dedicated button supports a continuous press with pointer capture.
let pointer = null, keyHeld = false;
function hold() {
  input.held = keyHeld || pointer !== null;
  if (input.held) input.queued = true;
  $('row').classList.toggle('active', input.held);
}
function clearInput() {
  keyHeld = input.queued = false;
  pointer = null;
  hold();
}
function setCadence(value) {
  cadence = clamp(value, 18, 32);
  $('targetRate').textContent = cadence + ' spm';
  $('slower').disabled = cadence === 18;
  $('faster').disabled = cadence === 32;
}
$('slower').onclick = () => setCadence(cadence - 2);
$('faster').onclick = () => setCadence(cadence + 2);
$('row').onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = event.pointerId;
  event.currentTarget.setPointerCapture(pointer);
  hold();
};
$('row').onlostpointercapture = () => { pointer = null; hold(); };
$('row').onclick = event => { if (!event.detail) input.queued = true; };
let tap;
renderer.domElement.addEventListener('pointerdown', event => {
  tap = event.pointerType === 'touch' && event.isPrimary ? event : null;
});
renderer.domElement.addEventListener('pointerup', event => {
  if (running && !ftms.connected && tap?.pointerId === event.pointerId &&
      Math.hypot(tap.clientX-event.clientX,tap.clientY-event.clientY)<7) input.queued = true;
  tap = null;
});
// Pointer-picked tempo controls shouldn't take Space away
// from the stroke. Tab navigation still gives buttons native activation.
elHud.addEventListener('mousedown', event => {
  if (event.target.closest('button')) event.preventDefault();
});
addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.repeat) {
    if (keyHeld && event.code === 'Space') event.preventDefault();
    return;
  }
  if (event.code === 'KeyR') { resetToSetup(); return; }
  if (!running) return;
  if (event.code === 'KeyP') {
    if (pauseMenu.open) pauseMenu.close();
    else pauseRow();
  }
  if (pauseMenu.open || ftms.connected) return;
  if (event.code === 'Space' && (!event.target.closest('button') || event.target === $('row'))) {
    event.preventDefault();
    keyHeld = true;
    hold();
  }
  if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
    event.preventDefault();
    setCadence(cadence + (event.code === 'ArrowUp' ? 2 : -2));
  }
});
addEventListener('keyup', event => {
  if (event.code === 'Space' && keyHeld) { keyHeld = false; hold(); }
});
addEventListener('blur', clearInput);

function pauseRow() {
  clearInput();
  $('progress').textContent = `${stroke.dist.toFixed(0)} m · ${fmtTime(elapsed())} · ${strokes} ${strokes === 1 ? 'stroke' : 'strokes'}`;
  $('end').textContent = strokes ? 'End row' : 'Change goal';
  pauseMenu.showModal();
}
$('pause').onclick = pauseRow;
$('resume').onclick = () => pauseMenu.close();
pauseMenu.onclose = () => {
  stroke.lastMetres = null;
  if (running) $('row').focus();
};
$('end').onclick = () => {
  pauseMenu.close();
  if (strokes) showSummary(false);
  else resetToSetup();
};


function rate() {
  if (ftms.live && ftms.strokeCount !== null) {
    return stroke.lastCatch !== null && stroke.time - stroke.lastCatch < 5 ? ftms.spm : 0;
  }
  return stroke.spm;
}

function fmtSplit(v) {
  if (v < 0.35) return '–:––';
  return fmtTime(500 / v, 1);
}
// ------------------------------------------------------- goals + overlay ---
// the setup card reopens where it was left: goal mode, that mode's target,
// repeats/rest, and the plan week + session
const cfg = loadPrefs(PLAN.length);
let characterRequest = 0;
function markCharacter(id) {
  for (const choice of $('characterChoices').children) {
    choice.setAttribute('aria-pressed', choice.dataset.character === id);
  }
}
async function selectCharacter(id) {
  const request = ++characterRequest;
  $('characterStatus').classList.remove('error');
  $('characterStatus').textContent = 'Loading rower…';
  $('begin').disabled = true;
  $('begin').textContent = 'Loading…';
  markCharacter(id);
  try {
    const selected = await rower.select(id);
    if (!selected) return;
    cfg.character = id;
    const url = new URL(location.href);
    if (url.searchParams.has('character')) {
      url.searchParams.delete('character');
      history.replaceState(null,'',url);
    }
    savePrefs(cfg);
    $('characterStatus').textContent = `${CHARACTERS.find((c) => c.id === id).name} is ready`;
  } catch (error) {
    if (request !== characterRequest) return;
    markCharacter(rower.character);
    $('characterStatus').classList.add('error');
    $('characterStatus').textContent = 'Couldn’t load rower. Choose an avatar to retry.';
    console.error(error);
  } finally {
    if (request === characterRequest) {
      $('begin').disabled = !rower.ready;
      $('begin').textContent = 'Begin';
    }
  }
}
for (const character of CHARACTERS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.character = character.id;
  button.setAttribute('aria-label', `Choose ${character.name}`);
  button.setAttribute('aria-pressed', 'false');
  const avatar = document.createElement('span');
  avatar.className = 'character-avatar';
  const portrait = document.createElement('img');
  portrait.src = import.meta.env.BASE_URL + character.portrait;
  portrait.className = 'character-concept';
  portrait.alt = '';
  avatar.append(portrait);
  const label = document.createElement('span');
  label.textContent = character.name;
  button.append(avatar, label);
  button.addEventListener('click', () => selectCharacter(character.id));
  $('characterChoices').append(button);
}
const requested = params.get('character');
selectCharacter(CHARACTERS.some(c => c.id === requested) ? requested : cfg.character);
const target = () => cfg.targets[cfg.mode];
let workout = null;
let sessFills = [];   // strip fill elements, one per stage
let lastTick = 0;     // last rest-countdown second chirped
let hintT = 0;        // auto-dim timer for stage hints
let activeLabel = ''; // 'week 3 · session 1' while a plan session runs

// every pick writes the card's state straight back to storage, so closing the
// tab mid-fiddle still reopens on the same choice
function commitSetup() {
  savePrefs(cfg);
  const old = document.activeElement;
  const parent = old.parentElement;
  const index = [...parent.children].indexOf(old);
  refreshSetup();
  parent.children[index]?.focus({ preventScroll:true });
}

function buildChips(rowId, list, current, onPick) {
  const box = $(rowId);
  box.innerHTML = '';
  for (const [v, label] of list) {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-pressed', String(v === current));
    if (v === current) b.classList.add('sel');
    b.addEventListener('click', () => {
      onPick(v);
      commitSetup();
    });
    box.appendChild(b);
  }
}

// a strip of segments mirroring the stage list: width ~ duration,
// height (via class) = intensity; returns the fill elements for progress
function renderStrip(box, stages) {
  box.innerHTML = '';
  const fills = [];
  for (const st of stages) {
    const seg = document.createElement('div');
    seg.className = `seg ${st.type === 'rest' ? 'rest' : st.intensity || 'medium'}`;
    seg.style.flex = `${Math.max(stageSeconds(st), 25)} 1 0px`;
    const fill = document.createElement('div');
    fill.className = 'fill';
    seg.appendChild(fill);
    box.appendChild(seg);
    fills.push(fill);
  }
  return fills;
}

// Selection and earned progress are independent.
function renderWeekRail(current, onPick) {
  const box = $('weekChips');
  box.querySelectorAll('button').forEach((b) => b.remove());
  for (let i = 0; i < PLAN.length; i++) {
    const w = i + 1;
    const b = document.createElement('button');
    b.innerHTML = `<span class="dot"></span>${w}`;
    b.setAttribute('aria-pressed', String(w === current));
    const done = cfg.completed.includes(i*2) && cfg.completed.includes(i*2+1);
    b.classList.toggle('done', done);
    b.setAttribute('aria-label', `Week ${w}${done ? ', completed' : ''}`);
    if (w === current) b.classList.add('sel');
    b.addEventListener('click', () => { onPick(w); commitSetup(); });
    box.appendChild(b);
  }
}

const planDetails = $('planDetails');
const compact = matchMedia('(max-height: 800px)');
function describeSession() {
  const session = PLAN[cfg.week - 1].sessions[cfg.session - 1];
  $('planDesc').textContent = planDetails.open ? session.desc : session.brief;
}
planDetails.open = !compact.matches;
compact.onchange = () => { planDetails.open = !compact.matches; };
planDetails.ontoggle = () => {
  describeSession();
  if (planDetails.open) planDetails.scrollIntoView({block: 'nearest'});
};

function refreshSetup() {
  buildChips('modeChips',
    [['just', 'just row'], ['distance', 'distance'], ['time', 'time'], ['plan', 'plan']],
    cfg.mode, (v) => { cfg.mode = v; });
  const goal = cfg.mode === 'distance' || cfg.mode === 'time';
  const plan = cfg.mode === 'plan';
  $('targetRow').hidden = !goal;
  $('repeatRow').hidden = !goal;
  $('restRow').hidden = !goal || cfg.repeats < 2;
  $('planPanel').hidden = !plan;
  if (goal) {
    buildChips('targetChips', TARGETS[cfg.mode], target(), (v) => { cfg.targets[cfg.mode] = v; });
    buildChips('repeatChips', REPEATS.map((n) => [n, `×${n}`]), cfg.repeats, (v) => { cfg.repeats = v; });
    buildChips('restChips', RESTS.map((s) => [s, fmtTime(s)]), cfg.rest, (v) => { cfg.rest = v; });
  }
  if (plan) {
    renderWeekRail(cfg.week, (v) => { cfg.week = v; });
    const sessions = [1,2].map(n => [n, `Session ${n}${cfg.completed.includes((cfg.week-1)*2+n-1) ? ' ✓' : ''}`]);
    buildChips('sessionChips', sessions, cfg.session, (v) => { cfg.session = v; });
    $('planProgress').textContent = `${cfg.completed.length} of ${PLAN.length*2} sessions complete`;
    const week = PLAN[cfg.week - 1], sess = week.sessions[cfg.session - 1];
    renderStrip($('planStrip'), sess.stages);
    describeSession();
    $('planTotal').textContent = `≈ ${Math.round(sess.stages.reduce((a, s) => a + stageSeconds(s), 0) / 60)} min`;
    $('planAim').textContent = week.aim;
  }
}

function showSetup() {
  screenWakeLock.stop();
  refreshSetup();
  elSetup.hidden = false;
  elDone.hidden = true;
  setRunning(false);
  views.select('dock');
  elHint.classList.add('gone');
}

const screenWakeLock = createScreenWakeLock({
  onChange(status) {
    const box = $('wakeStatus');
    const label = $('wakeMessage');
    const retry = $('wakeRetry');
    box.hidden = !status.wanted;
    box.dataset.state = status.state;
    retry.hidden = status.state !== 'error';
    label.textContent = status.state === 'active' ? 'Screen awake'
      : status.state === 'requesting' ? 'Keeping screen awake…'
      : status.state === 'insecure' || status.state === 'unsupported' ? status.error
      : status.state === 'suspended' ? 'Screen lock paused while away'
      : 'Screen may sleep. Check power-saving settings and browser permissions.';
    box.title = status.error || '';
  },
});
$('wakeRetry').addEventListener('click', () => screenWakeLock.retry());

// Fullscreen is optional; screen wake lock is requested
// separately, directly from Begin, so these promises cannot delay it.
async function enterImmersive() {
  try {
    const root = document.documentElement;
    if (!document.fullscreenElement && root.requestFullscreen) {
      await root.requestFullscreen({ navigationUI: 'hide' });
    }
  } catch { /* unsupported or denied — carry on windowed */ }
}

let riverLog, nextSession;

function logLeg(distance, time, showCue) {
  const count = riverLog.rows.length;
  riverLog.update(distance, time);
  if (!showCue || count === riverLog.rows.length) return;
  const last = riverLog.rows.at(-1), previous = riverLog.rows.at(-2);
  const delta = previous ? Math.round((last.time - previous.time)*10)/10 : 0;
  const change = !previous ? '' : delta === 0 ? ' · even' : ` · ${delta > 0 ? '+' : ''}${delta.toFixed(1)} s`;
  setHint(`<span>${LEG} m in ${fmtTime(last.time,1)}${change}</span>`, true);
}

function updateRoute() {
  const leg = riverLog.rows.length;
  const remaining = landmark(leg+1).distance - stroke.dist;
  elSessName.textContent = landmark(leg).name;
  elSessStage.textContent = `${Math.ceil(remaining)} m to ${landmark(leg+1).name}`;
  sessFills[0].style.width = `${100*(1-remaining/LEG)}%`;
}

function beginWorkout() {
  screenWakeLock.start();
  enterImmersive();
  sounds.ensure();
  resetRiver();
  let stages = null;
  if (cfg.mode === 'plan') stages = PLAN[cfg.week - 1].sessions[cfg.session - 1].stages;
  else if (cfg.mode !== 'just') stages = customStages({ ...cfg, target: target() });
  workout = stages ? new Workout(stages) : null;
  activeLabel = cfg.mode === 'plan' ? `week ${cfg.week} · session ${cfg.session}` : '';
  savePrefs(cfg);

  course.setFinish(stages && stages[0].by === 'distance' ? stages[0].amount : null);
  riverLog = new RiverLog();
  elSession.classList.toggle('route', !workout);
  elSessStage.classList.remove('hot');
  if (workout) {
    sessFills = renderStrip($('sessStrip'), stages);
    elSessName.textContent = activeLabel
      || (stages.length > 1 ? `${cfg.repeats} × ${stageAmount(stages[0])}` : stageAmount(stages[0]));
    elSessStage.textContent = 'ready';
  } else {
    sessFills = renderStrip($('sessStrip'), [{type:'row', by:'distance', amount:LEG}]);
    updateRoute();
  }
  lastTick = 0;
  elRateAim.hidden = true;
  delete elRate.dataset.zone;
  views.select('follow');
  setRunning(true);
  if (!ftms.connected) $('row').focus({ preventScroll:true });
  elGoalStat.hidden = !workout;
  if (workout) updateWorkoutHud();
  elHint.classList.add('gone');
  if (ftms.connected) {
    stroke.p = 1;
    setHint('<span>Row on your machine</span>');
  }
}

function showSummary(complete) {
  screenWakeLock.stop();
  const time = elapsed(), dist = stroke.dist;
  const s = workout ? workout.summary(dist) : { time, dist, split:dist > 1 ? time * 500 / dist : 0 };
  $('doneTag').textContent = complete ? (activeLabel || 'Workout') + ' complete' : 'Row summary';
  const byLeg = !workout || workout.stages.length === 1;
  if (byLeg) s.intervals = riverLog.intervals();
  $('splitLabel').textContent = byLeg ? 'Leg' : 'Row';
  $('nextSession').hidden = true;
  if (complete && cfg.mode === 'plan') {
    nextSession = completeSession(cfg);
    savePrefs(cfg);
    if (nextSession) {
      $('nextSession').textContent = `Next up · Week ${nextSession.week}, session ${nextSession.session} →`;
      $('nextSession').hidden = false;
    } else $('doneTag').textContent = 'All 16 sessions complete';
  }
  $('sumStrokes').textContent = workout ? workout.workStrokes : strokes;
  $('sumDist').textContent = `${s.dist.toFixed(0)} m`;
  $('sumTime').textContent = fmtTime(s.time, 1);
  $('sumSplit').textContent = s.split ? fmtTime(s.split, 1) : '–:––';
  $('intervals').hidden = !(s.intervals?.length > 1);
  $('splits').replaceChildren();
  s.intervals?.forEach(({ dist, time, split }, index) => {
    const row = $('splits').insertRow();
    const values = [index + 1, Math.round(dist) + ' m', fmtTime(time, 1), split ? fmtTime(split, 1) : '–:––'];
    for (const value of values) row.insertCell().textContent = value;
  });
  elSetup.hidden = true;
  elDone.hidden = false;
  setRunning(false);
  views.select('dock');
  workout = null;
  $('again').focus();
  elHint.classList.add('gone');
}

function resetRiver() {
  stroke.reset();
  startTime = null;
  prevMode = 'rec';
  prevBlade = .2;
  strokes = smoothV = nextHud = 0;
  window.__paused = false;
  course.reset();
  workout = null;
}
function resetToSetup() {
  pauseMenu.close();
  resetRiver();
  showSetup();
}

function setHint(html, autodim = false) {
  clearTimeout(hintT);
  elHint.innerHTML = html;
  elHint.classList.remove('gone', 'dim');
  if (autodim) hintT = setTimeout(() => elHint.classList.add('dim'), 4000);
}

function onWorkoutEvent(ev) {
  if (ev === 'done') {
    sounds.fanfare();
    showSummary(true);
    return;
  }
  const st = workout.stage;
  if (ev === 'burst') {
    sounds.cueBurst();
    setHint(`<span>burst · ${st.burst.strokes} hard strokes</span>`);
    return;
  }
  if (ev === 'burstEnd') {
    sounds.cueRow(st.intensity);
    setHint(`<span>steady · ${st.intensity}</span>`, true);
    return;
  }
  // 'start' | 'stage': a new stage begins
  lastTick = 0;
  if (st.type === 'rest') {
    sounds.cueRest();
    setHint('<span>Rest</span>', true);
    course.setFinish(null);
  } else {
    sounds.cueRow(st.intensity);
    course.setFinish(st.by === 'distance' ? workout.stageStart + st.amount : null);
    elHint.classList.add('gone');
  }
}

function updateWorkoutHud() {
  const st = workout.stage;
  const active = workout.state === 'active';
  const idx = Math.max(workout.i, 0);
  const rem = workout.remaining(stroke.dist);
  const frac = active ? 1 - rem / st.amount : 0;
  for (let k = 0; k < sessFills.length; k++) {
    sessFills[k].style.width = k < idx ? '100%' : k === idx ? `${frac * 100}%` : '0%';
    sessFills[k].parentElement.classList.toggle('cur', k === idx && active);
  }

  // Keep the current instruction and target together, away from the live rate.
  if (st.type === 'rest') {
    elGoalLabel.textContent = 'Rest';
    elGoalVal.textContent = fmtTime(Math.ceil(rem));
    elSessStage.textContent = st.light ? 'rest · or light row' : 'rest';
    const c = Math.ceil(rem);
    if (c <= 3 && c !== lastTick) {
      sounds.tick();
      lastTick = c;
      setHint(`<span>Row in ${c}…</span>`);
    }
  } else if (workout.burst) {
    elGoalLabel.textContent = 'Burst · strokes';
    elGoalVal.textContent = workout.burst.left;
    elSessStage.textContent = `burst · ${workout.burst.left} to go`;
  } else {
    elGoalLabel.textContent = st.by === 'strokes' ? 'Strokes left'
      : workout.rowCount === 1 ? (st.by === 'time' ? 'Time left' : 'To go')
      : `Row ${workout.rowIndex()} of ${workout.rowCount}`;
    elGoalVal.textContent = st.by === 'time' ? fmtTime(Math.ceil(rem))
      : st.by === 'distance' ? `${Math.ceil(rem)} m`
      : Math.ceil(rem);
    elSessStage.textContent = !active ? 'ready'
      : st.intensity ? `row · ${st.intensity}`
      : workout.stages.length === 1 ? `To ${landmark(riverLog.rows.length + 1).name}` : 'row';
  }
  elSessStage.classList.toggle('hot', !!workout.burst || (st.type === 'row' && st.intensity === 'high'));

  // guide stroke rate for the current intensity, judged against the live rate
  const k = active ? workout.intensity() : (st.type === 'row' ? st.intensity : null);
  elRateAim.hidden = !k;
  const spm = Math.round(rate());
  if (k) elRateAim.textContent = `${INTENSITY[k].aim} spm`;
  if (k && spm) {
    const [lo, hi] = INTENSITY[k].rate;
    elRate.dataset.zone = spm >= lo && spm <= hi ? 'on' : 'off';
  } else {
    delete elRate.dataset.zone;
  }
}

$('begin').addEventListener('click', beginWorkout);
$('again').addEventListener('click', beginWorkout);
$('change').addEventListener('click', resetToSetup);
$('nextSession').onclick = () => {
  Object.assign(cfg, nextSession);
  savePrefs(cfg);
  resetToSetup();
};

// ------------------------------------------------------------- bluetooth ---
const ftms = new FTMS();
const elBt = $('btConnect'), elBtStatus = $('btStatus');
ftms.onDriveStart = () => {
  if (running && !pauseMenu.open && !document.hidden) stroke.catchNow();
};
ftms.onChange = () => {
  clearInput();
  $('manual').hidden = ftms.connected;
  elBt.classList.toggle('linked', ftms.connected);
  elBt.textContent = ftms.connected ? 'Disconnect' : 'Connect monitor';
  elBtStatus.textContent = ftms.connected ? (ftms.device?.name || 'Connected') : '';
  if (!ftms.connected && running) setHint('<span>Monitor disconnected · hold to row</span>', true);
  if (recorder.active && !ftms.connected) stopRecording('device dropped — save it');
  refreshRec();
};
if (!ftms.supported) {
  elBt.disabled = true;
  elBtStatus.textContent = 'Use Chrome or Edge for Bluetooth';
}
elBt.addEventListener('click', async () => {
  if (ftms.connected) { ftms.disconnect(); return; }
  elBtStatus.textContent = 'searching…';
  try {
    await ftms.connect();
  } catch (err) {
    elBtStatus.textContent = err.name === 'NotFoundError' ? '' : 'connection failed';
  }
});

// --------------------------------------------- TEMP: raw ble capture -------
// Records the machine's notification stream verbatim and saves it to disk;
// dropping a saved file back on the card replays it through the same code
// path a live device drives, so the stroke model can be worked on away from
// the boathouse. Remove alongside #debugRow when the model settles.
const recorder = new BleRecorder();
const replay = new Replay(ftms);
const elRec = $('recToggle'), elRecStatus = $('recStatus');
let recNote = '';     // transient status line; falls back to the hint below
let recPending = false; // captured samples not yet written to disk
let recTick = 0;

function refreshRec() {
  const rec = recorder.active;
  elRec.disabled = !rec && !recPending && (!ftms.connected || replay.playing);
  elRec.textContent = rec ? `stop · ${fmtTime(recorder.seconds)} · ${recorder.count}`
    : recPending ? 'save recording' : 'record ble';
  elRec.classList.toggle('on', rec);
  elRecStatus.textContent = recNote
    || (replay.playing ? 'replaying — press begin'
      : ftms.connected ? 'or drop a recording here to replay'
      : 'connect a monitor, or drop a recording here');
}

async function startRecording() {
  recNote = '';
  recorder.start(ftms.device);
  ftms.onRaw = (uuid, name, dv) => recorder.push(uuid, name, dv);
  recPending = true;
  recTick = setInterval(refreshRec, 500);
  refreshRec();
  const names = await ftms.watchAll();
  recNote = `${names.length} stream${names.length === 1 ? '' : 's'}: ${names.join(' · ')}`;
  refreshRec();
}

function stopRecording(note) {
  clearInterval(recTick);
  recorder.stop();
  ftms.onRaw = null;
  ftms.unwatchAll();  // cleanup; not awaited so a save keeps its user gesture
  recNote = note || '';
  refreshRec();
}

elRec.addEventListener('click', async () => {
  if (recorder.active) stopRecording();
  else if (!recPending) return startRecording();
  if (!recorder.count) {
    recPending = false;
    recNote = 'nothing captured — is the machine awake?';
    return refreshRec();
  }
  const name = await recorder.save();
  recPending = !name;
  recNote = name ? `saved ${name} · ${recorder.count} packets` : 'save cancelled';
  refreshRec();
});

// drop a saved recording anywhere on the setup card to play it back
$('debugRow').hidden = params.get('record') !== '1';
const dropZone = elOverlay;
dropZone.addEventListener('dragover', (e) => {
  if ($('debugRow').hidden || elSetup.hidden) return;
  e.preventDefault();
  dropZone.classList.add('dropping');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dropping'));
dropZone.addEventListener('drop', async (e) => {
  if ($('debugRow').hidden || elSetup.hidden) return;
  e.preventDefault();
  dropZone.classList.remove('dropping');
  const file = e.dataTransfer.files[0];
  if (!file) return;
  try {
    const rec = await readRecording(file);
    replay.play(rec);
    recNote = `replaying ${file.name} · ${Math.round(rec.durationMs / 1000)}s`;
  } catch (err) {
    recNote = `not a recording: ${err.message}`;
  }
  $('debugRow').open = true;
  refreshRec();
});
replay.onEnd = () => { recNote = 'replay finished'; refreshRec(); };
refreshRec();

// --------------------------------------------------------------- loop ------
let last = performance.now();
let prevBlade = .2, prevMode = 'rec', dripT = 0;
showSetup();
const _w = new THREE.Vector3();
const _frame = {};

function bladeWorld(tipLocal) {
  return _w.copy(tipLocal).applyMatrix4(boatGroup.matrix);
}

// dev handle for poking the sim from the console
window.__sim = {
  camera, controls, stroke, input, scene, boat, rower, course, world, renderer, ftms,
  // TEMP: stroke-model work — __sim.replay.play(rec, { speed: 4 }), and
  // __sim.frames(rec) / __sim.catches(rec) for the decoded time series
  recorder, replay, frames: rowerFrames, catches, wakeLock: screenWakeLock,
  get workout() { return workout; },
  pause(mode, p) { stroke.mode = mode; stroke.p = p; window.__paused = true; },
  play() { window.__paused = false; },
  step(ms = 16) { last -= ms; renderFrame(performance.now()); }, // manual frame, e.g. for hidden tabs
};

const perf = createPerformanceMonitor(renderer, () => ({
  character: rower.character, characterReady: rower.ready, characterVisible: rower.group.visible,
  targetFps: running && !pauseMenu.open ? 120 : 30, visibility: document.visibilityState, viewport: [innerWidth, innerHeight], distance: Math.round(stroke.dist),
  wakeLock: screenWakeLock.status,
}));
if (perf) {
  perf.onCaptureStart = () => { if (!rower.ready || ftms.connected) return false; beginWorkout(); input.held = true; };
  perf.onCaptureEnd = () => { input.held = false; };
  perf.onCharacter = visible => { rower.group.visible = visible; };
  perf.onResolution = value => { resolutionOverride = value === 'auto' ? null : Number(value); resizeResolution(); };
}

const shouldRender = createFramePacer();
let nextHud = 0;
function tick(now) {
  perf?.animationFrame(now);
  if (document.hidden || !shouldRender(now, running && !pauseMenu.open ? 120 : 30)) return;
  renderFrame(now);
  const fps = measureFps?.(now, running && !pauseMenu.open);
  if (fps != null) $('fps').textContent = fps + ' FPS';
}

function renderFrame(now) {
  perf?.begin(now);
  const frameDt = Math.max(0, Math.min((now - last) / 1000, .1));
  last = now;
  const moving = running && !pauseMenu.open && !window.__paused;
  const dt = moving ? frameDt : 0;
  const t = world.time;
  const monitor = ftms.connected ? ftms : null;
  stroke.rate = cadence;
  const pose = fitRowingPose(moving ? stroke.update(dt, input, monitor) : stroke.pose(), rower.character);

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
  const caught = moving && pose.mode === 'drive' && prevMode === 'rec';
  if (caught) {
    strokes++;
    if (strokes === 1 && ftms.connected) elHint.classList.add('gone');
    startTime ??= stroke.lastCatch;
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
  prevMode = pose.mode;

  const environmentDt = pauseMenu.open ? 0 : frameDt;
  world.update(environmentDt, boatGroup.position, _frame.th, running ? stroke.v : 0);
  course.update(environmentDt, stroke.riverDist, t);

  perf?.mark('world');

  // workout state machine: chime + re-cue on every stage change
  if (moving && !workout) {
    logLeg(stroke.dist, elapsed(), true);
    if (now >= nextHud) updateRoute();
  } else if (moving && workout) {
    const workDt = workout.state === 'waiting' ? elapsed() : dt;
    const ev = workout.update(workDt, stroke.dist, pose.mode === 'drive', caught);
    if (workout.stages.length === 1) {
      logLeg(ev === 'done' ? workout.totalDist : stroke.dist, workout.workTotal,
        !workout.stage.intensity && ev !== 'done');
    }
    if (ev) onWorkoutEvent(ev);
    if (workout && now >= nextHud) updateWorkoutHud();
  }

  // HUD
  smoothV = lerp(smoothV, stroke.v, 1 - Math.exp(-dt * 1.6));
  if (now >= nextHud) {
    nextHud = now + 100;
    const average = monitor?.live && !monitor.pace && monitor.avgPace;
    $('splitLabelLive').textContent = average ? 'Avg' : 'Split';
    elSplit.textContent = average ? (startTime === null ? '–:––' : fmtTime(average)) : fmtSplit(smoothV);
    elRate.textContent = rate() > 0 ? rate().toFixed(0) : '––';
    $('clock').textContent = fmtTime(elapsed());
    elDist.textContent = stroke.dist.toFixed(0);
  }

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
  clearInput();
  measureFps?.(0, false);
  last = performance.now();
  renderer.setAnimationLoop(document.hidden ? null : tick);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  resizeResolution();
  renderer.setSize(innerWidth, innerHeight);
});
