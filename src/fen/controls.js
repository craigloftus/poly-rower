import './fen.css';
import { studies } from './studies.js';
import { createScreenWakeLock } from '../wake-lock.js';
import { FTMS } from '../ftms.js';
import { Stroke } from '../stroke.js';
import { centre, finish, views, metres } from './river.js';

const el=id=>document.getElementById(id);
export function controls(canvas,params,light,shell,art){
  const stroke=new Stroke(), monitor=new FTMS();
  const wake=createScreenWakeLock();
  let awake=false;
  const input={held:false,queued:false};
  const continuous={held:true,queued:false};
  let auto=false, paused=false, distance=0, origin=0;
  let frames=0, mark=performance.now(), lastHud=-Infinity;
  const inspect=show=>{
    el('panel').hidden=!show;
    el('tools').setAttribute('aria-expanded',show);
  };
  const message=text=>{
    el('status').hidden=!text;
    el('status').textContent=text;
  };
  let focus='',boatBeforeStudy=true;
  let study;
  function showBoat(visible){
    shell.visible=visible;
    el('hide').textContent=visible?'Hide boat':'Show boat';
  }
  function follow(){
    if(!focus)return;
    if(focus==='pool'||study)showBoat(boatBeforeStudy);
    study=null;
    focus='';
    el('height').value=el('height').defaultValue;
    el('orbit').value=0;
  }
  function seek(metres){
    follow();
    lastHud=-Infinity;
    origin=distance=Math.min(finish,Math.max(0,metres));
    stroke.reset();
    stroke.rate=Number(el('rate').value);
    auto=paused=input.held=input.queued=false;
    el('reach').value=distance;
  }
  function toggle(){
    if(focus!=='wake')follow();
    if(distance>=finish){
      seek(0);
      if(monitor.connected)return;
    }
    if(monitor.connected)paused=!paused;
    else {
      auto=!auto;
      paused=!auto;
    }
  }
  el('play').onclick=toggle;
  el('tools').onclick=()=>inspect(true);
  el('close').onclick=()=>inspect(false);
  el('reach').max=finish;
  el('reach').oninput=e=>seek(Number(e.target.value));
  function share(id,at){
    const url=new URL(location.href);
    url.searchParams.delete('view');
    url.searchParams.delete('at');
    if(id)url.searchParams.set('view',id);
    else url.searchParams.set('at',at);
    history.replaceState(null,'',url);
  }
  el('reach').onchange=()=>share('',distance);
  const preset=el('view');
  for(const [id,name,x,height,angle] of views){
    const option=new Option(name+' · '+metres(x)+' m',[metres(x),height,angle].join(','));
    option.dataset.site=id;
    preset.add(option);
  }
  for(const [id,name,target,,height,angle] of studies){
    const option=new Option(name,[metres(Math.max(0,target.x)),height,angle].join(','));
    option.dataset.focus=id;
    preset.add(option);
  }
  preset.onchange=e=>{
    const [metres,height,orbit]=e.target.value.split(',').map(Number);
    seek(metres);
    const option=e.target.selectedOptions[0];
    focus=option.dataset.focus||option.dataset.site||'';
    if(focus==='wake'){
      showBoat(true);
      auto=!monitor.connected;
    }
    share(focus,metres);
    study=studies.find(([id])=>id===focus);
    if(focus==='pool'||study){
      boatBeforeStudy=shell.visible;
      showBoat(false);
      if(focus==='pool')light.bed.flush();
    }
    el('height').value=height;
    el('orbit').value=orbit;
    e.target.selectedIndex=0;
    inspect(false);
  };
  const style=el('style');
  style.value=params.get('style')||'wash';
  if(!style.value)style.value='wash';
  style.onchange=()=>{
    art.select(style.value);
    const url=new URL(location.href);
    url.searchParams.set('style',style.value);
    history.replaceState(null,'',url);
  };
  art.select(style.value);
  el('rate').oninput=e=>{
    stroke.rate=Number(e.target.value);
    el('spm').textContent=stroke.rate+' spm';
  };
  el('reset').onclick=()=>{
    follow();
    for(const id of ['height','orbit','day','mist'])el(id).value=el(id).defaultValue;
  };
  el('hide').onclick=()=>showBoat(!shell.visible);
  function push(){
    if(monitor.connected || (auto&&distance<finish))return;
    if(distance>=finish)seek(0);
    follow();
    paused=false;
    input.held=input.queued=true;
  }
  const release=()=>input.held=false;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId); push();};
  canvas.onlostpointercapture=release;
  window.addEventListener('keydown',e=>{
    if(e.code==='Space' && !e.repeat && !e.target.matches('input,button,select'))push();
    if(e.key==='Escape')inspect(false);
  });
  window.addEventListener('keyup',e=>{if(e.code==='Space')release();});
  window.addEventListener('blur',release);
  const pair=el('pair');
  pair.hidden=!monitor.supported;
  pair.onclick=async()=>{
    if(monitor.connected)return monitor.disconnect();
    try{
      pair.disabled=true;
      await monitor.connect();
    }catch(e){
      if(e.name!=='NotFoundError')message(e.message);
    }finally{pair.disabled=false;}
  };
  monitor.onChange=()=>{
    seek(distance);
    pair.setAttribute('aria-pressed',monitor.connected);
    pair.title=monitor.connected?'Disconnect rowing monitor':'Connect rowing monitor';
    pair.setAttribute('aria-label',pair.title);
    message(monitor.connected?'Connected · take a stroke':'');
  };
  monitor.onDriveStart=()=>{
    if(paused||document.hidden||distance>=finish)return;
    message('');
    follow();
    stroke.catchNow();
  };
  seek(Number(params.get('at'))||0);
  const stop=Array.from(preset.options).find(option=>(option.dataset.focus||option.dataset.site)===params.get('view'));
  if(stop){
    preset.value=stop.value;
    preset.dispatchEvent(new Event('change'));
  }
  if(focus!=='pool'&&params.has('auto'))auto=true;
  inspect(params.has('inspect'));
  document.querySelector('main').hidden=params.has('clean');
  return {
    seek,stroke,
    get focus(){return focus;},
    positionCamera(camera,x,z,heading,angle,height){
      if(study){
        const [,,p,range,,,width=0]=study;
        const span=2*Math.hypot(range,height-p.y)*camera.aspect*Math.tan(camera.fov*Math.PI/360);
        const scale=Math.max(1,width/span);
        camera.position.set(p.x-range*Math.cos(angle)*scale,p.y+(height-p.y)*scale,p.z-range*Math.sin(angle)*scale);
        camera.lookAt(p);
      }else if(focus==='wake'){
        camera.position.set(x-11*Math.cos(heading+angle),height,z-11*Math.sin(heading+angle));
        camera.lookAt(x-1.48,.28,centre(x-1.48));
      }else if(focus==='pool'){
        camera.position.set(x-2*Math.cos(angle),height,z-2*Math.sin(angle));
        camera.lookAt(x+2.25,0,centre(x+2.25));
      }else{
        camera.position.set(x-8*Math.cos(heading+angle),height,z-8*Math.sin(heading+angle));
        camera.lookAt(x,1.18,z);
      }
    },
    get distance(){return distance;},
    get angle(){return el('orbit').valueAsNumber*Math.PI/180;},
    get height(){return el('height').valueAsNumber;},
    update(dt,now){
      if(auto&&focus&&focus!=='wake'&&distance>origin+1)follow();
      light.day.value=el('day').valueAsNumber;
      light.mist.value=el('mist').valueAsNumber;
      if(!paused&&distance<finish){
        const keys=auto?continuous:input;
        stroke.update(dt,keys,monitor.connected?monitor:null);
        distance=Math.min(finish,origin+stroke.riverDist);
      }
      const end=distance>=finish, running=!end&&(auto||monitor.connected&&!paused);
      const active=running||(!end&&!paused&&(input.held||stroke.spm>0||stroke.mode==='drive'));
      if(active!==awake){
        awake=active;
        if(active)void wake.start();
        else wake.stop();
      }
      light.speed.value=end||paused?0:stroke.v;
      frames++;
      if(now-mark>=700){
        el('stats').textContent='WebGPU · '+Math.round(frames*1000/(now-mark))+' fps · '+canvas.width+' × '+canvas.height;
        mark=now; frames=0;
      }
      if(now-lastHud<80)return stroke.pose();
      lastHud=now;
      el('reach').value=distance;
      el('place').textContent=Math.floor(distance)+' m';
      el('tip').hidden=distance>0||monitor.connected||auto||paused;
      el('action').textContent=end?'Row again':running?'Pause':paused?'Resume':'Row the fen';
      el('symbol').setAttribute('d',running?'M5 4H9V20H5ZM15 4H19V20H15Z':'M6 3L21 12L6 21Z');
      el('metric').textContent=(!distance&&!running?finish:Math.floor(distance))+' m';
      return stroke.pose();
    },
  };
}
