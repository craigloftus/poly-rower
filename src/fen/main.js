import { valleyLife } from './valley-life.js';
import * as T from 'three/webgpu';
import { Boat } from '../boat.js';
import { Rower } from '../rower.js';
import { fitRowingPose } from '../rowing-fit.js';
import { landscape } from './valley.js';
import { illustration } from './pigment.js';
import { makeLight } from './light.js';
import { wildlife } from './wildlife.js';
import { centre,heading,riverX } from './river.js';
import { controls } from './controls.js';

const params=new URLSearchParams(location.search);
const renderer=new T.WebGPURenderer({alpha:false});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.08,1000);
camera.layers.enable(1);
const light=makeLight(scene);
const art=illustration();
const shell=new T.Group();
scene.add(shell);
const rower=new Rower(shell), boat=new Boat(shell);

async function main(){
  await renderer.init();
  if(!renderer.backend.isWebGPUBackend)throw Error('This experiment needs a browser with WebGPU enabled.');
  const [updateValley]=await Promise.all([landscape(scene,light.paint),rower.select('june')]);
  const updatePeople=valleyLife(scene,light.paint);
  const animals=new T.Group();
  scene.add(animals);
  const animate=wildlife(animals,light.paint);
  let shadowCentre;
  const canvas=renderer.domElement;
  document.body.append(canvas);
  const ui=controls(canvas,params,light,shell,art);
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    camera.aspect=w/h;
    camera.fov=Math.max(43,2*Math.atan(.43/camera.aspect)*180/Math.PI);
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
    const pose=fitRowingPose(ui.update(dt,now),rower.character);
    boat.setPose(pose);
    rower.update(pose);
    const x=riverX(ui.distance),a=heading(x),z=centre(x);
    shell.position.set(x,.011*Math.sin(light.time.value*2.1),z);
    shell.rotation.y=-a;
    const ease=ui.focus?1:1-Math.exp(-dt*4);
    orbit+=(ui.angle-orbit)*ease;
    height+=(ui.height-height)*ease;
    if(ui.focus==='pool'){
      camera.position.set(x-2*Math.cos(orbit),height,z-2*Math.sin(orbit));
      camera.lookAt(x+2.25,0,centre(x+2.25));
    }else{
      camera.position.set(x-8*Math.cos(a+orbit),height,z-8*Math.sin(a+orbit));
      camera.lookAt(x,1.18,z);
    }
    light.time.value+=dt;
    light.boat.value.set(shell.visible?x:-500,a,z);
    animate(light.time.value,x,shell,boat);
    updateValley(x);
    updatePeople(x,light.time.value);
    const tile=42*Math.round(x/42);
    if(tile!==shadowCentre){
      const show=shell.visible;
      shell.visible=animals.visible=false;
      light.bake(renderer,tile);
      shell.visible=show;
      animals.visible=true;
      shadowCentre=tile;
    }
    light.render(renderer,camera,art.target);
    art.present(renderer);
  }
  tick(last);
  document.querySelector('#loading').remove();
  if(params.has('inspect')||params.has('clean'))window.__fen={ready:true,renderer,scene,camera,ui,seek:ui.seek};
  renderer.setAnimationLoop(tick);
}
main().catch(e=>{
  console.error(e);
  const loading=document.querySelector('#loading');
  loading.querySelector('span').textContent=e.message+' ';
  const back=document.createElement('a');
  back.href='./';
  back.textContent='Open Poly Rower';
  loading.append(back);
});
