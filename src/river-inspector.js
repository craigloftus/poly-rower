import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRiverScene, World } from './world.js';
import { Course, frame, placeSite } from './course.js';
import { createCourseBuilder } from './course-builder.js';
import { RiverLife } from './river-life.js';
import { stops, landmark, sightings } from './river-route.js';
import './river-inspector.css';

document.title = 'River guide · Morning Row';
const { scene } = createRiverScene();
const world = new World(scene);
const course = new Course(scene, null, createCourseBuilder());
const life = new RiverLife(scene, world.fx);
const renderer = new THREE.WebGLRenderer({antialias:true});
const camera = new THREE.PerspectiveCamera(46,1,.05,1500);
const controls = new OrbitControls(camera,renderer.domElement);
controls.maxPolarAngle=1.54;
controls.maxDistance=95;
controls.minDistance=.55;
document.querySelector('#app').appendChild(renderer.domElement);

const sites = [...stops.map((_,i)=>landmark(i)), ...sightings(0)];
const url = new URL(location.href);
const icon = d => `<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" fill="none" aria-hidden="true"><path d="${d}"/></svg>`;
const guide = document.createElement('nav');
guide.id='guide';
guide.innerHTML=`
  <a href="./">${icon('M15 6l-6 6 6 6')} Morning Row</a>
  <div class="tools">
    <button title="Reset camera" aria-label="Reset camera">${icon('M3 4v6h6 M3 10a9 9 0 1 1 2 8')}</button>
    <button id="freeze"></button>
  </div>
  <div class="picker">
    <button aria-label="Previous scene">${icon('M15 5l-7 7 7 7')}</button>
    <label>
      <small></small>
      <strong aria-live="polite"></strong>
      ${icon('M6 9l6 6 6-6')}
      <select aria-label="Jump to scene">
        <optgroup label="Landmarks"></optgroup>
        <optgroup label="Wildlife"></optgroup>
      </select>
    </label>
    <button aria-label="Next scene">${icon('M9 5l7 7-7 7')}</button>
  </div>`;
document.body.appendChild(guide);
const select = guide.querySelector('select');
const [reset, freeze, prev, next] = guide.querySelectorAll('button');
for (const site of sites) {
  const label = site.distance == null ? site.name : site.distance+' m · '+site.name;
  select.children[site.distance == null ? 1 : 0].appendChild(new Option(label,site.id));
}

// Height of focus, vertical and horizontal spans, offset towards the water.
const framing = {
  club:[4,14,20,2], bridge:[3.8,15,39], mill:[9,25,22], light:[8,25,14],
  'water-mill':[5,17,22,3], cottages:[3.6,14,29], clearing:[2,7.2,11],
  clock:[10,32,16], wharf:[1.6,10,24,5], footbridge:[3.5,15,41],
  ruins:[4.9,16,22], orchard:[4,16,34], hut:[3,12,15,2], viaduct:[7,27,64],
  dovecote:[7,21,16], lodge:[.95,6,14,1], glasshouse:[4,16,26,2],
  gatehouse:[7,24,26], perch:[1.4,7,11,3], regatta:[4,17,33,2],
  fish:[.7,3.9,6], beaver:[.28,3.1,5,3.8], deer:[2.37,6.3,7.6], kingfisher:[1.5,3.6,4.5,2],
};

const origin = new THREE.Group();
const focus = new THREE.Vector3();
let site, follow, paused, previousTime;
function aim() {
  const [y,height,width,z=0]=framing[site.id];
  const d=Math.max(height * Math.max(1, 420/innerHeight),width/camera.aspect)/(.89*2*Math.tan(camera.fov*Math.PI/360));
  const angle=site.bank===0 ? -1.49 : -.34;
  focus.set(0,y,z);
  origin.localToWorld(focus);
  controls.target.copy(focus);
  camera.position.set(Math.sin(angle),.23,Math.cos(angle)).multiplyScalar(d)
    .applyQuaternion(origin.quaternion).add(focus);
  controls.update();
  follow=site.id==='kingfisher' || site.id==='beaver';
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight);
  camera.setViewOffset(innerWidth,innerHeight,0,18,innerWidth,innerHeight);
  aim();
}

function visit(index) {
  site=sites[(index+sites.length)%sites.length];
  select.value=site.id;
  url.searchParams.set('site',site.id);
  history.replaceState(null,'',url);
  guide.querySelector('strong').textContent=site.name;
  guide.querySelector('small').textContent=(site.distance==null ? 'Wildlife' : 'River guide')+' · '+(site.distance ?? site.at).toLocaleString('en-GB')+' m';
  placeSite(origin,site);
  aim();
}

function pause(value) {
  paused=value;
  freeze.title=paused ? 'Play' : 'Pause';
  freeze.setAttribute('aria-label',freeze.title);
  freeze.innerHTML=icon(paused ? 'M6 4v16l13-8z' : 'M8 5v14 M16 5v14');
}
select.onchange=()=>visit(select.selectedIndex);
prev.onclick=()=>visit(select.selectedIndex-1);
next.onclick=()=>visit(select.selectedIndex+1);
reset.onclick=aim;
freeze.onclick=()=>pause(!paused);
controls.addEventListener('start',()=>{follow=false;});
addEventListener('resize',resize);
addEventListener('keydown',e=>{
  if (e.target===select || e.metaKey || e.altKey || e.ctrlKey) return;
  if (e.key==='ArrowLeft') prev.click();
  if (e.key==='ArrowRight') next.click();
  if (e.code==='Space' && e.target===document.body) { e.preventDefault(); freeze.click(); }
});
visit(Math.max(0,sites.findIndex(s=>s.id===url.searchParams.get('site'))));
resize();
pause(false);

const position=new THREE.Vector3();
renderer.setAnimationLoop(now=>{
  const dt=paused || !previousTime || course.pending.size ? 0 : Math.min(.08,(now-previousTime)/1000);
  previousTime=now;
  world.update(dt,origin.position,frame(site.at).th,0);
  course.update(dt,site.at,world.time);
  life.update(site.at,world.time);
  if (follow) {
    life.subjectPosition(site.motion,position);
    position.y+=.19;
    position.sub(controls.target);
    controls.target.add(position);
    camera.position.add(position);
  }
  controls.update();
  if (course.pending.size) return;
  world.mirror.draw(renderer,scene,camera,now);
  renderer.render(scene,camera);
});
