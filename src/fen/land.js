import { bank, survey } from './river.js';

const rise=t=>{
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
};
const band=(x,c,w)=>rise(2-2*Math.abs(x-c)/w);

export function influence(p,s){
  const x=survey(p);
  return Math.max(
    band(x,750,155), s<0?band(x,2880,134):band(x,3950,188),band(x,4700,220));
}

export function ground(x,s,d){
  if(d<.62)return -.05+.26*d/.62;
  const lip=.61+.13*Math.sin(x*.94)+.18*Math.sin(.37*x);
  if(d<2.4)return .21+(lip-.21)*(d-.62)/1.78;
  if(d<7)return lip+(.91-lip)*(d-2.4)/4.6;
  const z=s*bank(x,s)+d;
  const base=.91+Math.min(1,(d-7)/20)*(1.19+1.5*Math.cos(x*.18))
    +Math.max(0,Math.min(1,(d-27)/41))*(5.9+3*Math.sin(x*.11)-1.5*Math.cos(x*.18));
  let y=.91+.28*Math.sin(.073*x+d*.27)+.009*d;
  const local=survey(x);
  if(local>3700&&local<4200){
    const r=Math.hypot((local-3950)*.52,z-74);
    y=.91+rise((99-r)/84)*31*rise((d-6)/40);
  }
  return base+(y-base)*influence(x,s)*rise((d-7)/9);
}

export const at=(x,z,s)=>ground(x,s,s*(z-bank(x,s)));
export function openGround(x,s,d){
  return (s<0 && Math.abs(survey(x)-1531)<30) || (influence(x,s)>.46 && d<54);
}
