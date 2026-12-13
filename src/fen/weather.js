import * as T from 'three/webgpu';
import {dice} from './brush.js';

// Tiled cloud masses and wisps, sampled in sky and world coordinates.
export function weatherMap(){
  const n=256, random=dice(98172), bytes=new Uint8Array(n*n*2);
  const grid=Float32Array.from({length:n*n},()=>random());
  const at=(x,y)=>grid[(x&255)+n*(y&255)];
  const ease=t=>t*t*(3-2*t);
  function noise(x,y,w,h=w){
    const u=x*w/n,v=y*h/n,i=Math.floor(u),j=Math.floor(v);
    const f=ease(u-i),g=ease(v-j);
    const a=i&(w-1),b=(i+1)&(w-1),c=j&(h-1),d=(j+1)&(h-1);
    return ((1-f)*at(a,c)+f*at(b,c))*(1-g)+((1-f)*at(a,d)+f*at(b,d))*g;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+y*n)*2;
    const coarse=noise(x,y,8);
    bytes[i]=255*(coarse*.46+noise(x,y,16)*.28+noise(x,y,32)*.15+noise(x,y,64)*.075+noise(x,y,128)*.035);
    const v=y+x*.28+coarse*12;
    bytes[i+1]=255*(noise(x,v,32,128)*.66+noise(x,v,16,64)*.34);

  }
  const map=new T.DataTexture(bytes,n,n,T.RGFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
