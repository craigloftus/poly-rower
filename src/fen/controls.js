import { createScreenWakeLock } from '../wake-lock.js';
import { FTMS } from '../ftms.js';
import { Stroke } from '../stroke.js';
import { finish } from './river.js';

const el=id=>document.getElementById(id);
export function controls(canvas,params,light,shell){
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
  let focus='',boatBeforePool=true;
  function showBoat(visible){
    shell.visible=visible;
    el('hide').textContent=visible?'Hide boat':'Show boat';
  }
  function follow(){
    if(!focus)return;
    if(focus==='pool')showBoat(boatBeforePool);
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
    follow();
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
  el('reach').oninput=e=>seek(Number(e.target.value));
  el('view').onchange=e=>{
    const [metres,height,orbit]=e.target.value.split(',').map(Number);
    seek(metres);
    focus=e.target.selectedOptions[0].dataset.focus||'';
    if(focus==='pool'){
      boatBeforePool=shell.visible;
      showBoat(false);
      light.bed.flush();
    }
    el('height').value=height;
    el('orbit').value=orbit;
    e.target.selectedIndex=0;
    inspect(false);
  };
  const style=el('style');
  if(params.has('style'))style.value=params.get('style');
  style.onchange=()=>{
    light.art.style.value=style.selectedIndex;
    const url=new URL(location.href);
    url.searchParams.set('style',style.value);
    history.replaceState(null,'',url);
  };
  if(style.selectedIndex<0)style.selectedIndex=0;
  light.art.style.value=style.selectedIndex;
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
  const preset=el('view');
  const stop=Array.from(preset.options).find(option=>option.dataset.focus===params.get('view'));
  if(stop){
    preset.value=stop.value;
    preset.dispatchEvent(new Event('change'));
  }
  auto=!focus&&params.has('auto');
  inspect(params.has('inspect'));
  document.querySelector('main').hidden=params.has('clean');
  return {
    seek,stroke,
    get focus(){return focus;},
    get distance(){return distance;},
    get angle(){return el('orbit').valueAsNumber*Math.PI/180;},
    get height(){return el('height').valueAsNumber;},
    update(dt,now){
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
