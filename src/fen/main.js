import * as T from 'three/webgpu';
import { Boat } from '../boat.js';
import { Rower } from '../rower.js';
import { fitRowingPose } from '../rowing-fit.js';
import { landscape } from './valley.js';
import { makeLight } from './light.js';
import { wildlife } from './wildlife.js';
import { station } from './station.js';
import { centre,heading,riverX } from './river.js';
import { controls } from './controls.js';

const params=new URLSearchParams(location.search);
const renderer=new T.WebGPURenderer({alpha:false});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.08,1000);
const light=makeLight(scene);
const shell=new T.Group();
scene.add(shell);
const rower=new Rower(shell), boat=new Boat(shell);

async function main(){
  await renderer.init();
  if(!renderer.backend.isWebGPUBackend)throw Error('This experiment needs a browser with WebGPU enabled.');
  await Promise.all([landscape(scene,light.paint),rower.select('june')]);
  station(scene,light.paint);
  shell.visible=false;
  light.bake(renderer);
  shell.visible=true;
  const animate=wildlife(scene,light.paint);
  const canvas=renderer.domElement;
  document.body.append(canvas);
  const ui=controls(canvas,params,light,shell);
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    camera.aspect=w/h;
    camera.fov=Math.max(43,2*Math.atan(.43/camera.aspect)*180/Math.PI);
    camera.updateProjectionMatrix();
    const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(1600000/(w*h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w,h,false);
    light.art.target.setSize(canvas.width,canvas.height);
    light.bed.target.setSize(Math.floor(canvas.width*.68),Math.floor(canvas.height*.68));
    light.target.setSize(Math.floor(canvas.width*.51),Math.floor(canvas.height*.51));
  }
  resize();
  window.addEventListener('resize',resize);
  let last=performance.now();
  function tick(now){
    const dt=Math.min((now-last)*.001,.12);
    last=now;
    const pose=fitRowingPose(ui.update(dt,now),rower.character);
    boat.setPose(pose);
    rower.update(pose);
    const x=riverX(ui.distance),a=heading(x),z=centre(x);
    shell.position.set(x,.011*Math.sin(light.time.value*2.1),z);
    shell.rotation.y=-a;
    const view=ui.angle;
    if(ui.focus==='hide'){
      camera.position.set(36-14*Math.cos(view),ui.height,20-14*Math.sin(view));
      camera.lookAt(36,2.98,20);
    }else if(ui.focus==='pool'){
      camera.position.set(x-2*Math.cos(view),ui.height,z-2*Math.sin(view));
      camera.lookAt(x+2.25,0,centre(x+2.25));
    }else{
      camera.position.set(x-8*Math.cos(a+view),ui.height,z-8*Math.sin(a+view));
      camera.lookAt(x,1.18,z);
    }
    light.time.value+=dt;
    light.boat.value.set(shell.visible?x:-500,a,z);
    animate(light.time.value,x,shell,boat);
    for(const obj of scene.children){
      if(obj.userData.wood!=null)obj.visible=Math.abs(x-obj.userData.wood-15)<146;
      if(obj.userData.edge!=null)obj.visible=Math.abs(x-obj.userData.edge-15)<119;
    }
    light.render(renderer,camera);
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
