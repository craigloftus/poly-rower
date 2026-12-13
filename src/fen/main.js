import { settlements } from './places.js';
import * as T from 'three/webgpu';
import { Boat } from '../boat.js';
import { Rower } from '../rower.js';
import { fitRowingPose } from '../rowing-fit.js';
import { landscape } from './valley.js';
import { illustration } from './pigment.js';
import { makeLight } from './light.js';
import { wildlife } from './wildlife.js';
import { station } from './station.js';
import { centre,heading,riverX,bank,places } from './river.js';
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
  station(scene,light.paint);
  const updatePlaces=settlements(scene,light.paint);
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
  const aim=new T.Vector3(),eye=new T.Vector3(),target=new T.Vector3();
  let stop, framing=0;
  function tick(now){
    const dt=T.MathUtils.clamp((now-last)*.001,0,.12);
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
      // Frame each landing from the water. Ease back to the stern when
      // taking a stroke, including when opening a shared auto-row link.
      const site=places.find(p=>p.id===ui.focus);
      if(site){
        stop=site;
        framing=1;
      }else framing=stop&&Math.abs(stop.x-x)<55?Math.max(0,framing-dt*.68):0;
      // Allow room above the higher silhouettes. The small arc in the
      // approach keeps the shell centred as the sightline opens up.
      const ahead=places.find(p=>p.x>x&&p.x-x<72);
      const high=ahead?.id==='sails'||ahead?.id==='observatory';
      const reveal=ahead?Math.sin(Math.PI*(ahead.x-x)/72)**2:0;
      const look=a+view+(high?ahead.side*reveal*.19:0);
      const radius=8+(high?reveal*2:0);
      eye.set(x-radius*Math.cos(look),ui.height,z-radius*Math.sin(look));
      aim.set(x,1.18+reveal*(high?1.1:.34),z);
      if(framing){
        const {id,x:u,side:s}=stop;
        const bridge=id==='arches'||id==='tram'||id==='regatta';
        const height={mill:3.42,heron:3.68,sails:8.6,observatory:6.3,library:4.37,market:3.8}[id]||2.82;
        const f=framing*framing*(3-2*framing);
        const angle=(bridge?0:s*(id==='sails'?.24:.59))+view;
        const distance=bridge||high?11:8;
        eye.lerp(target.set(x-distance*Math.cos(angle),ui.height,z-distance*Math.sin(angle)),f);
        aim.lerp(target.set(u,height,bridge?centre(u):bank(u,s)),f);
      }
      camera.position.copy(eye);
      camera.lookAt(aim);
    }
    light.time.value+=dt;
    light.boat.value.set(shell.visible?x:-500,a,z);
    animate(light.time.value,x,shell,boat);
    updateValley(x);
    updatePlaces(x,light.time.value);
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
