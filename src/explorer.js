import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Rower} from './rower.js';
import {Boat} from './boat.js';
import {Stroke,G} from './stroke.js';
import {fitRowingPose} from './rowing-fit.js';
import {CHARACTERS, DEFAULT_CHARACTER, characterAsset} from './characters.js';
import studies from './studies.json';

const $ = selector => document.querySelector(selector);
const stage = $('#stage'), viewer = $('#viewer'), canvas = $('canvas');
const series = $('#series'), strip = $('#strip'), still = $('#still');
const art = $('#compare img'), angles = [...$('#angles').children];
const url = new URL(location.href);
const initialCompare = url.searchParams.get('compare');
const initialSheet = url.searchParams.get('art')==='sheet';
const initialAngle = url.searchParams.get('view');
const initialFocus = url.searchParams.get('focus');
const focusMenu = $('#focus');
// Position in the reference crop, magnification and turnaround index.
const details = {
  head:[256,216,1],
  eyes:[262,210,2.23,0],
  smile:[262,262,2.9,0],
  jaw:[210,258,1.69,2],
  ear:[261,230,3.65,2],
  hair:[262,132,1.8,0],
  bun:[256,165,1.28,3],
};
const highlights = ['planes','trellis-local-detail-head','sculpt0','rebuilt6','mv4-1024','r2','r4b','r8f','r19b','cage-a','cage-n','cage-q','cage-s','cage-u','cage-w','cage-ab','cage-ae','previous-rig'];
const ids = [DEFAULT_CHARACTER,...CHARACTERS.map(c=>c.id).filter(id=>id!==DEFAULT_CHARACTER)];
const views = ['front','three_quarter','profile_left','back'];
const name = id => id[0].toUpperCase()+id.slice(1);
const mark = (button,active) => button.setAttribute('aria-pressed',active);
const image = (id,key) => characterAsset(`studies/${id}/${key}.webp`);
let character, entries, selected, mode = 'colour', useSheet = false;
let angle = views.includes(url.searchParams.get('view')) ? views.indexOf(url.searchParams.get('view')) : 1;
let preset = true;
const radians = THREE.MathUtils.degToRad;
// Least-squares fit of the bun, eyes, nose, smile, chin and ear in the 512 px crops.
// Yaw, elevation, roll (degrees), scale, screen location of the head origin.
const concept = [21.13,-1.79,1.34,1.004,267.1,216.85];
const sheetViews = [
  [2.22,-.5,.33,1.002,256.9,217.1],
  [20.32,-1.73,.93,1.006,261.5,217.1],
  [-90,0,0,1,262,216],
  [180,-2.0,0,.962,256,213],
];
const unit = 1.8*.89*.3/460;
const fit = () => !useSheet && angle===1 ? concept : sheetViews[angle];
const divider = $('#divider');
const wipeButton = $('#wipe');
const split = () => stage.classList.contains('split');

const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
renderer.setPixelRatio(devicePixelRatio);
const scene = new THREE.Scene();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,10);
const controls = new OrbitControls(camera,canvas);
controls.enablePan = false;
controls.minZoom = .6;
controls.maxZoom = 4;
controls.minPolarAngle = Math.PI*.27;
controls.maxPolarAngle = Math.PI*.73;
controls.target.set(-.002642,1.1014,0);
const rower = new Rower(scene);
const boat = new Boat(scene);
boat.group.visible = false;
boat.group.traverse(mesh => { if (mesh.isMesh) mesh.receiveShadow = true; });
const cycle = new Stroke();
const duration = G.driveDur + G.recDur;
const frame = $('#frame'), scrub = $('#scrub');
const tracking = new THREE.Vector3();
let animation = 0;
const rowing = () => boat.group.visible;
const standing = () => stage.classList.contains('standing');
const portrait = () => !standing() && !rowing();
const clay = new THREE.MeshStandardMaterial({color:0xd9c6b1,roughness:.9});
const wire = new THREE.MeshBasicMaterial({color:0x304e44,wireframe:true});
const materials = new WeakMap();
// A soft portrait key follows the camera as the model turns.
const studio = new THREE.Group();
scene.add(studio);
studio.add(new THREE.HemisphereLight(0xfff9ef,0xffdbc2,1.68));
const key = new THREE.DirectionalLight(0xfffaf5,2.36);
key.position.set(.56,1.08,1);
key.castShadow = true;
key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-.36,right:.36,bottom:-.36,top:.36,near:.35,far:3});
key.shadow.normalBias = .00085;
key.shadow.radius = 6;
studio.add(key,key.target);
for (const [x,y,z,power] of [[-1.8,.54,-.025,1.03],[.6,1,-1,1.1]]) {
  const light = new THREE.DirectionalLight(0xfff7ef,power);
  light.position.set(x,y,z);
  studio.add(light,light.target);
}
function draw() {
  if (!rower.ready || rower.character!==character || canvas.hidden) return;
  const orientation = camera.quaternion.clone();
  if (portrait() && preset && character==='june') camera.rotateZ(radians(fit()[2]));
  studio.position.copy(controls.target);
  studio.quaternion.copy(camera.quaternion);
  key.position.set(.56,1.08,1).multiplyScalar(portrait() ? 1 : 2);
  renderer.render(scene,camera);
  camera.quaternion.copy(orientation);
}
function size() {
  const {clientWidth:w,clientHeight:h} = viewer;
  const matched = character==='june' && !canvas.hidden && portrait();
  const extent = Math.min(h*1.22,w*1.47);
  const [,,,scale,x,y] = fit();
  let half = matched ? 256*unit*h/(extent*scale) : Math.max(.212,.165*h/w);
  if (standing()) {
    // The full-length illustrations are 2:3. Match the figure's height
    // even when the reference is letterboxed in a narrow comparison pane.
    half = split() ? Math.max(.92,.92*h/(1.5*w)) : Math.max(.98,.5*h/w);
  }
  if (rowing()) {
    const [vertical,horizontal] = {
      body:[.88,1.04], neck:[.345,.39], hands:[.35,.54], seat:[.43,.56], boat:[1.32,4.65],
    }[frame.value];
    half = Math.max(vertical,horizontal*h/w);
  }
  const [cx,cy] = details[focusMenu.value];
  const pixels = extent*camera.zoom/512;
  stage.style.setProperty('--art-size',512*pixels+'px');
  stage.style.setProperty('--art-top',(256-cy)*pixels+'px');
  stage.style.setProperty('--art-left',(256-cx)*pixels+'px');
  camera.clearViewOffset();
  if (matched) camera.setViewOffset(w,h,(cx-x)*pixels,(cy-y)*pixels,w,h);
  camera.top = half;
  camera.bottom = -half;
  camera.left = -half*w/h;
  camera.right = -camera.left;
  camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
  draw();
}
new ResizeObserver(size).observe(viewer);
let lastPosition = camera.position.clone();
controls.addEventListener('change',() => {
  if (lastPosition.distanceToSquared(camera.position)>1e-9) {
    preset = false;
    angles.forEach(button=>mark(button,false));
    lastPosition.copy(camera.position);
  }
  if (split()) size();
  else draw();
});

function surface(value) {
  mode = value;
  $('#finish').value = value;
  for (const button of $('#materials').children) mark(button,button.dataset.mode===value);
  rower.model?.traverse(mesh => {
    if (!mesh.isMesh) return;
    if (!materials.has(mesh)) {
      const colour = mesh.material;
      const variants = {colour, clay:clay.clone(), wire:wire.clone()};
      for (const material of [variants.clay,variants.wire]) {
        material.onBeforeCompile = colour.onBeforeCompile;
        material.customProgramCacheKey = colour.customProgramCacheKey;
        material.shadowSide = THREE.BackSide;
      }
      materials.set(mesh,variants);
    }
    mesh.material = materials.get(mesh)[value];
  });
  draw();
}
for (const button of $('#materials').children) button.onclick = () => surface(button.dataset.mode);
$('#finish').onchange = event => surface(event.target.value);

function zoom(amount) {
  camera.zoom = THREE.MathUtils.clamp(amount,controls.minZoom,controls.maxZoom);
  size();
}
$('#minus').onclick = () => zoom(camera.zoom/1.15);
$('#plus').onclick = () => zoom(camera.zoom*1.15);
function inspect(feature) {
  focusMenu.value = feature;
  camera.zoom = details[feature][2];
  stage.classList.toggle('closeup',feature!=='head');
}
focusMenu.onchange = () => {
  inspect(focusMenu.value);
  view(details[focusMenu.value][3] ?? angle);
};
$('#reset').onclick = () => {inspect('head'); view(rowing() ? 2 : 1);};

function reference(sheet) {
  useSheet = portrait() && sheet && character==='june';
  $('#sheet').hidden = character!=='june';
  mark($('#reference'),!useSheet);
  mark($('#sheet'),useSheet);
  art.src = image(character,standing() ? 'body' : useSheet ? views[angle] : 'portrait');
  art.alt = name(character)+(useSheet ? ' · '+angles[angle].textContent : ' original illustration');
}
$('#reference').onclick = () => { inspect('head'); useSheet = false; view(entries[selected]?.[2]===1 ? 0 : 1); };
$('#sheet').onclick = () => { useSheet = true; view(angle); };

function saveLink() {
  if (import.meta.env.STANDALONE) return;
  if (focusMenu.value==='head') url.searchParams.delete('focus');
  else url.searchParams.set('focus',focusMenu.value);
  if (split()) url.searchParams.set('compare',divider.hidden ? 'pair' : 'slide');
  else url.searchParams.delete('compare');
  if (useSheet && angle===1) url.searchParams.set('art','sheet');
  else url.searchParams.delete('art');
  history.replaceState(null,'',url);
}

function wipe(active) {
  stage.classList.toggle('wiping',active);
  mark(wipeButton,active);
  wipeButton.textContent = active ? 'Side by side' : 'Slide to compare';
  divider.hidden = !active;
  if (active) view(angle);
  else saveLink();
}
wipeButton.onclick = () => wipe(divider.hidden);
$('#divider input').oninput = event => stage.style.setProperty('--wipe',event.target.value+'%');
$('#compare').onclick = () => {
  const open = stage.classList.toggle('split');
  inspect('head');
  mark($('#compare'),open);
  $('.compare-label').firstChild.textContent = open ? 'Close ' : 'Compare ';
  wipe(false);
  if (open && !canvas.hidden) {
    zoom(1);
    view(angle);
  }
  wipeButton.hidden = !portrait() || !open || character!=='june' || canvas.hidden;
  size();
};

function studyFrame(element,[key,,count],index) {
  element.style.backgroundImage = 'url("'+image(character,key)+'")';
  element.style.setProperty('--size',count*100+'%');
  element.style.setProperty('--position',count===1 ? '0%' : index*100/(count-1)+'%');
}

function view(index) {
  const study = portrait() ? entries[selected] : null;
  angle = index;
  preset = true;
  if (portrait() && character==='june' && index!==1) useSheet = true;
  angles.forEach((button,i) => {
    button.hidden = study && i>=study[2];
    mark(button,i===angle);
  });
  if (study) {
    studyFrame(still,study,index);
    still.ariaLabel = name(character)+' · '+study[1]+' · '+angles[index].textContent;
  } else {
    const [yaw,pitch] = rowing() ? [[0,5],[-40,9],[-90,4],[180,7]][index] : portrait() && character==='june' ? fit() : [[0,0],[28,0],[-90,0],[180,0]][index];
    const a = radians(yaw), p = radians(pitch);
    camera.position.set(-Math.cos(a)*Math.cos(p),Math.sin(p),-Math.sin(a)*Math.cos(p)).multiplyScalar(rowing() ? 5 : 1).add(controls.target);
    lastPosition.copy(camera.position);
    controls.update();
    draw();
  }
  if (!rowing()) reference(useSheet);
  size();
  url.searchParams.set('character',character);
  url.searchParams.set('view',views[index]);
  if (study) url.searchParams.set('study',study[0]);
  else url.searchParams.delete('study');
  saveLink();
}
angles.forEach((button,i) => button.onclick = () => {
  if (focusMenu.value!=='head') inspect('head');
  view(i);
});

function choose(index,group = entries[index]?.[3] ?? (character==='june' ? 'Highlights' : entries.at(-1)[3])) {
  inspect('head');
  selected = index;
  if (index<entries.length || character!=='june') wipe(false);
  wipeButton.hidden = !portrait() || !split() || character!=='june' || index<entries.length;
  stage.classList.toggle('matched',portrait() && character==='june' && index===entries.length);
  const study = entries[index];
  canvas.hidden = $('#zoom').hidden = $('#materials').hidden = $('#hint').hidden = !!study;
  still.hidden = $('#live').hidden = !study;
  $('#version').textContent = study ? study[1]+' · Still' : 'Live 3D model';
  $('#prev').disabled = index===0;
  $('#next').disabled = index===entries.length;
  $('#count').textContent = study ? (index+1)+' / '+entries.length : entries.length;
  if (strip.dataset.group!==group) {
    strip.dataset.group = series.value = group;
    strip.replaceChildren();
    entries.forEach((item,i) => {
      if (group==='Highlights' ? !highlights.includes(item[0]) : item[3]!==group) return;
      const button = document.createElement('button');
      button.innerHTML = '<span class="thumb"></span><span></span>';
      studyFrame(button.firstChild,item,Math.min(1,item[2]-1));
      button.title = button.lastChild.textContent = item[1];
      button.dataset.index = i;
      button.onclick = () => choose(i,group);
      strip.append(button);
    });
  }
  for (const button of strip.children) mark(button,Number(button.dataset.index)===index);
  const active = strip.querySelector('[aria-pressed=true]') ?? strip.firstChild;
  strip.scrollLeft = active.offsetLeft - strip.offsetLeft - (strip.clientWidth-active.clientWidth)/2;
  view(study && angle>=study[2] ? 0 : angle);
}

$('#prev').onclick = () => choose(selected-1);
$('#next').onclick = () => choose(selected+1);
$('#live').onclick = () => choose(entries.length);
series.onchange = () => {
  const group = series.value;
  choose(entries.findIndex(item => group==='Highlights' ? highlights.includes(item[0]) : item[3]===group),group);
};
document.addEventListener('keydown', event => {
  if (event.target.tagName==='SELECT' || event.target.type==='range') return;
  if (event.key==='Escape' && split()) $('#compare').click();
  if (!portrait()) return;
  if (event.key==='ArrowLeft') $('#prev').click();
  if (event.key==='ArrowRight') $('#next').click();
});

async function load(id,study) {
  character = id;
  useSheet = id==='june' && !entries && initialSheet;
  $('h1').textContent = name(id);
  if (!import.meta.env.STANDALONE) $('.river').href = './?character=' + id;
  for (const button of $('#cast').children) mark(button,button.dataset.id===id);
  entries = Object.entries(studies[id]).flatMap(([group,items])=>items.map(item=>[...item,group]));
  series.replaceChildren(...Object.keys(studies[id]).map(group=>new Option(group,group)));
  if (id==='june') series.prepend(new Option('Highlights','Highlights'));
  series.disabled = series.length===1;
  strip.dataset.group = '';
  const index = portrait() ? entries.findIndex(item=>item[0]===study) : -1;
  rower.model?.traverse(mesh => {
    if (!materials.has(mesh)) return;
    const variants = materials.get(mesh);
    mesh.material = variants.colour;
    variants.clay.dispose();
    variants.wire.dispose();
    materials.delete(mesh);
  });
  $('#status').textContent = 'Loading '+name(id)+'…';
  const loading = rower.select(id);
  renderer.clear();
  zoom(1);
  choose(index<0 ? entries.length : index);
  try {
    if (await loading) {
      $('#status').textContent = '';
      if (rowing()) sample(Number(scrub.value));
      surface(mode);
    }
  } catch (error) {
    $('#status').textContent = 'Could not load the model. Select the character to retry.';
    console.error(error);
  }
}
for (const id of ids) {
  const button = document.createElement('button');
  button.innerHTML = '<img alt="">'+name(id);
  button.firstChild.src = image(id,'portrait');
  button.dataset.id = id;
  button.onclick = () => load(id);
  $('#cast').append(button);
}
// One clock drives the production clip, seat, wrists and sculls.
// Hold the tracked point still in screen space, even during free orbit.
function sample(seconds) {
  cycle.mode = seconds < G.driveDur ? 'drive' : 'rec';
  cycle.p = cycle.mode==='drive' ? seconds/G.driveDur : (seconds-G.driveDur)/G.recDur;
  const pose = fitRowingPose(cycle.pose(),character);
  boat.setPose(pose);
  rower.update(pose);
  const phase = seconds===0 || seconds===duration ? 'Catch' : seconds===G.driveDur ? 'Finish'
    : cycle.mode==='drive' ? 'Drive' : 'Recovery';
  const label = phase+' · '+(Math.round(seconds*100)/100).toFixed(2)+' s';
  $('#phase').textContent = label;
  scrub.ariaValueText = label;
  scrub.value = seconds;
  if (!rower.ready || rower.character!==character) return;
  switch (frame.value) {
    case 'neck': rower.model.getObjectByName('head').getWorldPosition(tracking); tracking.y += .074; tracking.x -= .017; break;
    case 'seat': tracking.set(pose.seat,.36,0); break;
    case 'hands': tracking.lerpVectors(boat.handL,boat.handR,.5); break;
    case 'boat': tracking.set(0,.46,0); break;
    default: tracking.set(0,.63,0);
  }
  camera.position.sub(controls.target).add(tracking);
  controls.target.copy(tracking);
  lastPosition.copy(camera.position);
  draw();
}

function stop() {
  cancelAnimationFrame(animation);
  animation = 0;
  $('#play').textContent = 'Play';
}
$('#play').onclick = () => {
  if (animation) return stop();
  $('#play').textContent = 'Pause';
  let previous = performance.now(), time = Number(scrub.value);
  function tick(now) {
    time = (time + THREE.MathUtils.clamp((now-previous)/1000,0,.1)*Number($('#speed').value)) % duration;
    previous = now;
    sample(time);
    animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
};
scrub.oninput = () => {stop(); sample(Number(scrub.value));};
for (const button of $('.phases').children) {
  button.onclick = () => {stop(); sample(Number(button.dataset.point));};
}
frame.onchange = () => {
  camera.zoom = 1;
  url.searchParams.set('track',frame.value);
  saveLink();
  sample(Number(scrub.value));
  size();
};

function setPose(pose, index) {
  const stroke = pose==='stroke', body = pose==='body';
  stop();
  if (split()) $('#compare').click();
  boat.group.visible = stroke;
  stage.classList.toggle('rowing',stroke);
  stage.classList.toggle('standing',body);
  mark($('#body'),body);
  mark($('#motion'),stroke);
  mark($('#portrait'),portrait());
  $('#archive').hidden = !portrait();
  $('#art').hidden = stroke;
  $('#framing').hidden = $('#playback').hidden = !stroke;
  const range = portrait() ? .36 : 1.65;
  Object.assign(key.shadow.camera,{left:-range,right:range,bottom:-range,top:range,far:portrait() ? 3 : 6});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = portrait() ? .00085 : .002;
  if (stroke) {
    url.searchParams.set('pose','stroke');
    sample(Number(scrub.value));
  } else {
    if (body) url.searchParams.set('pose','body');
    else url.searchParams.delete('pose');
    url.searchParams.delete('track');
    rower.stand();
    if (body) controls.target.set(0,.38,0);
    else controls.target.set(-.002642,1.1014,0);
  }
  angle = index;
  choose(entries.length);
}
$('#motion').onclick = () => setPose('stroke',2);
$('#body').onclick = () => setPose('body',1);
$('#portrait').onclick = () => setPose('portrait',1);
const initial = url.searchParams.get('character');
const initialPose = url.searchParams.get('pose');
load(ids.includes(initial) ? initial : 'june',url.searchParams.get('study'));
if (initialPose==='stroke') {
  const track = url.searchParams.get('track');
  if ([...frame.options].some(option=>option.value===track)) frame.value = track;
  setPose('stroke',initialAngle ? angle : 2);
} else if (initialPose==='body') setPose('body',angle);
if (!rowing() && initialCompare) {
  $('#compare').click();
  if (!wipeButton.hidden && Object.hasOwn(details,initialFocus)) {
    inspect(initialFocus);
    view(details[initialFocus][3] ?? angle);
  }
  if (initialCompare==='slide' && !wipeButton.hidden) wipe(true);
}
