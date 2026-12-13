import '../river.css';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sounds } from '../audio.js';
import { createSession } from '../row-session.js';
import { LEG } from '../river-route.js';
import { heading } from './river.js';

export function workout(canvas,camera,rower,light,art,params,onStart){
  document.querySelector('main').remove();
  const style=params.get('style');
  art.select(['gouache','print','raw'].includes(style)?style:'wash');
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;
  controls.dampingFactor=.07;
  controls.maxDistance=45;
  controls.maxPolarAngle=1.52;
  const yaw=-heading(0);
  camera.position.set(0,3.9,1.4);
  controls.target.set(10,1.7,0);
  const session=createSession({
    camera,controls,heading:yaw,rower,sounds:new Sounds(),onStart,
    landmark:leg=>({name:leg?leg*LEG+' m':'The Fen',distance:leg*LEG}),
  });
  window.__sim=Object.assign(session.debug,{camera,controls});
  return {
    views:session.views,frameRendered:session.frameRendered,resetInput:session.resetInput,
    get paused(){return session.paused;},
    get distance(){return session.stroke.riverDist;},
    update(dt,now){
      const {pose,moving}=session.advance(now,dt);
      // Keep the full oar span visible in portrait without losing the
      // rower behind the dashboard when the phone rotates.
      const zoom=session.running&&camera.aspect>=1?1.1:1;
      camera.zoom+=(zoom-camera.zoom)*(1-Math.exp(-dt*4));
      light.speed.value=moving?session.stroke.v:0;
      return pose;
    },
  };
}
