import * as T from 'three/webgpu';
import {dice, tau} from './brush.js';

// Bake a seamless patch of water once. Integer wave vectors close at the
// edges, but their directions, wavelengths and phases vary independently.
export function waterMap(){
  const n=256, r=dice(37629);
  const at=(x,y)=>(x&255)+n*(y&255);
  const sine=Float32Array.from({length:n},(_,i)=>Math.sin(tau*i/n));
  const u=new Float32Array(n*n), v=new Float32Array(n*n);
  const swell=new Float32Array(n*n), light=new Float32Array(n*n);
  for(let k=0;k<64;k++){
    const a=r(0,tau), f=r(3,24), phase=Math.floor(r(0,n));
    const dx=Math.round(f*Math.cos(a)), dy=Math.round(f*Math.sin(a));
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=x+y*n, wave=sine[(x*dx+y*dy+phase)&255];
      u[i]+=wave*dx/f;
      v[i]+=wave*dy/f;
      if(f<8)swell[i]+=wave;
    }
  }

  // Where neighbouring rays converge on the bed, a thread of light forms.
  // Deposit each ray between four texels so the bright folds stay smooth.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+y*n;
    const a=x+.68*u[i], b=y+.68*v[i], l=Math.floor(a), t=Math.floor(b);
    const fx=a-l, fy=b-t;
    light[at(l,t)]+=(1-fx)*(1-fy);
    light[at(l+1,t)]+=fx*(1-fy);
    light[at(l,t+1)]+=(1-fx)*fy;
    light[at(l+1,t+1)]+=fx*fy;
  }
  const pixels=new Uint8ClampedArray(n*n*4);
  for(let i=0;i<n*n;i++){
    pixels[i*4]=128+u[i]*11;
    pixels[i*4+1]=128+v[i]*11;
    pixels[i*4+2]=128+swell[i]*16;
    pixels[i*4+3]=(light[i]-1.12)*84;
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
