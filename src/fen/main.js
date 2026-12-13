import * as T from 'three/webgpu';
import { riverBirds } from './birds.js';
import { fenSkin } from './skin.js';
import { Boat } from '../boat.js';
import { Rower } from '../rower.js';
import { fitRowingPose } from '../rowing-fit.js';
import { landscape } from './valley.js';
import { illustration } from './pigment.js';
import { makeLight } from './light.js';
import { bladeRipples } from './ripples.js';
import { centre,heading,riverX } from './river.js';

const params=new URLSearchParams(location.search);
const inspect=['inspect','clean','view','at','auto'].some(key=>params.has(key));
const renderer=new T.WebGPURenderer({alpha:false});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.08,1000);
const light=makeLight(scene);
const art=illustration();
const birds=riverBirds(scene,light.paint);
const shell=new T.Group();
shell.rotation.order='YXZ';
scene.add(shell);
const rower=new Rower(shell,fenSkin), boat=new Boat(shell);

// Each entry loads its own stylesheet. Keep the inspector and its demo
// rower together, separate from the workout's saved character selection.
async function loadMode(){
  if(inspect){
    const [mode]=await Promise.all([import('./controls.js'),rower.select('june')]);
    return mode;
  }
  return import('./workout.js');
}

async function main(){
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  boat.group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.receiveShadow=true;
    mesh.castShadow=true;
  });
  await renderer.init();
  if(!renderer.backend.isWebGPUBackend)throw Error('The Fen needs a browser with WebGPU enabled.');
  const mode=await loadMode();
  const updateValley=landscape(scene,light.paint);
  const ripples=new T.Group();
  scene.add(ripples);
  const updateRipples=bladeRipples(ripples,shell,boat,light.field);
  let shadowCentre;
  const canvas=renderer.domElement;
  document.querySelector('#app').append(canvas);
  const ui=inspect?mode.controls(canvas,params,light,shell,art):mode.workout(canvas,camera,rower,light,art,params,birds.reset);
  const frame={};
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    camera.aspect=w/h;
    camera.fov=inspect?Math.max(43,2*Math.atan(.43/camera.aspect)*180/Math.PI):48;
    camera.updateProjectionMatrix();
    const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(1600000/(w*h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w,h,false);
    art.target.setSize(canvas.width,canvas.height);
    light.bed.target.setSize(Math.floor(canvas.width*.68),Math.floor(canvas.height*.68));
    light.target.setSize(Math.floor(canvas.width*.51),Math.floor(canvas.height*.51));
  }
  resize();
  window.addEventListener('resize',resize);
  let last=performance.now();
  let orbit=ui.angle,height=ui.height;
  function tick(now){
    const dt=T.MathUtils.clamp((now-last)*.001,0,.12);
    last=now;
    const sample=ui.update(dt,now);
    const pose=inspect?fitRowingPose(sample,rower.character):sample;
    boat.setPose(pose);
    rower.update(pose);
    const x=riverX(ui.distance),a=heading(x),z=centre(x);
    const t=light.time.value;
    shell.position.set(x,.009*Math.sin(t*2.1)-.007*pose.thrust,z);
    shell.rotation.set(.004*Math.sin(t*.8),-a,.004*Math.sin(t*1.2)+.032*(pose.seat-.19));
    if(inspect){
      const ease=ui.focus?1:1-Math.exp(-dt*4);
      orbit+=(ui.angle-orbit)*ease;
      height+=(ui.height-height)*ease;
      ui.positionCamera(camera,x,z,a,orbit,height);
    }else{
      frame.x=x; frame.z=z; frame.th=-a;
      shell.visible=rower.ready;
      ui.views.update(frame,dt,rower.ready);
    }
    if(!ui.paused)light.time.value+=dt;
    light.boat.value.set(shell.visible?x:-500,a,z);
    updateRipples(light.time.value,ui.paused?0:dt,pose,light.speed.value);
    updateValley(x);
    birds.update(x,light.time.value,ui.focus);
    const tile=42*Math.round(x/42);
    if(tile!==shadowCentre){
      const show=shell.visible;
      shell.visible=ripples.visible=false;
      light.bake(renderer,tile);
      shell.visible=show;
      ripples.visible=true;
      shadowCentre=tile;
    }
    light.render(renderer,camera,art.target);
    art.present(renderer);
    ui.frameRendered?.(now);
  }
  tick(last);
  document.querySelector('#loading').remove();
  if(params.has('inspect')||params.has('clean'))window.__fen={ready:true,renderer,scene,camera,ui,seek:ui.seek};
  if(!inspect)Object.assign(window.__sim,{
    renderer,scene,boat,shell,
    step(ms=16){last-=ms;tick(performance.now());},
  });
  document.addEventListener('visibilitychange',()=>{
    ui.resetInput?.();
    last=performance.now();
    renderer.setAnimationLoop(document.hidden?null:tick);
  });
  renderer.setAnimationLoop(tick);
}
main().catch(e=>{
  console.error(e);
  const loading=document.querySelector('#loading');
  loading.removeAttribute('aria-label');
  loading.textContent=e.message;
  const retry=document.createElement('a');
  retry.href=location.href;
  retry.textContent='Try again';
  loading.append(retry);
});
