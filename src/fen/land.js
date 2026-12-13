import { bank } from './river.js';

const rise=t=>{
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
};
const band=(x,c,w)=>rise(2-2*Math.abs(x-c)/w);

// Northing of the discontinued railway. It crosses the valley on a
// diagonal then curves east along a gravel terrace on the sunny side.
export const track=z=>1862+.61*(z-18);
export const drove=z=>751-.8*z;
export const influence=(x,s)=>Math.max(
  band(x,750,155),band(x,1862,104),s>0?band(x,1950,162):0,
  s<0?band(x,2880,134):0,s>0?band(x,3950,188):0,band(x,4700,220));

export function ground(x,s,d){
  if(d<.62)return -.05+.26*d/.62;
  const lip=.61+.13*Math.sin(x*.94)+.18*Math.sin(.37*x);
  if(d<2.4)return .21+(lip-.21)*(d-.62)/1.78;
  if(d<7)return lip+(.91-lip)*(d-2.4)/4.6;
  const z=s*bank(x,s)+d;
  const base=.91+Math.min(1,(d-7)/20)*(1.19+1.5*Math.cos(x*.18))
    +Math.max(0,Math.min(1,(d-27)/41))*(5.9+3*Math.sin(x*.11)-1.5*Math.cos(x*.18));
  let y=.91+.28*Math.sin(.073*x+d*.27)+.009*d;
  if(x>1700&&x<2140){
    // Benches follow the old ballast, independently of the meandering shore.
    const toe=s>0?31:3;
    y=.91+6.98*rise((z-toe)/18)+4.2*rise((z-toe-32)/9)+rise((z-toe-53)/29)*(5+2*Math.cos(x*.093));
  }
  if(x>3700&&x<4200){
    const r=Math.hypot((x-3950)*.52,z-74);
    y=.91+rise((99-r)/84)*31*rise((d-6)/40);
  }
  return base+(y-base)*influence(x,s)*rise((d-7)/9);
}

export const at=(x,z,s)=>ground(x,s,s*(z-bank(x,s)));
export function occupied(x,s,d){
  if(s<0&&(Math.abs(x-1531)<30||Math.abs(x-3500)<150&&d<11))return true;
  const z=bank(x,s)+s*d;
  if(Math.abs(x-track(z))<8)return true;
  if(s>0&&x>1860&&x<2002&&z>34)return true;
  if(s>0&&x>3800&&x<3955&&d<70)return true;
  return influence(x,s)>.46&&d<54;
}
