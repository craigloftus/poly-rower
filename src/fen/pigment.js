import * as T from 'three/webgpu';
import { wgslFn, uniform, screenUV, screenSize, texture, vec2 } from 'three/tsl';
import { dice } from './brush.js';

// A tile of four scales of marks: cloud masses, broken brush strokes, tooth and
// coarse mottling. Sample in world space for weather and on the page for paper.
export function paper(){
  const n=256, random=dice(98172), bytes=new Uint8Array(n*n*4);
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
    const i=(x+y*n)*4;
    const coarse=noise(x,y,8);
    bytes[i]=255*(coarse*.46+noise(x,y,16)*.28+noise(x,y,32)*.15+noise(x,y,64)*.075+noise(x,y,128)*.035);
    const v=y+x*.28+coarse*12;
    bytes[i+1]=255*(noise(x,v,32,128)*.66+noise(x,v,16,64)*.34);
    bytes[i+2]=255*random();
    bytes[i+3]=255*noise(y,x,32);
  }
  const map=new T.DataTexture(bytes,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// Four overlapping quadrants share nine taps. Prefer the least varied patch
// to merge little facets into strokes while keeping the big silhouettes.
const brushwork=wgslFn(`
fn brushwork(c:vec3f,n:vec3f,e:vec3f,s:vec3f,w:vec3f,ne:vec3f,se:vec3f,sw:vec3f,nw:vec3f,
             grain:vec4f,style:f32)->vec3f {
  let l=vec3f(.25,.63,.12);
  let a=vec4f(dot(l,n-c),dot(l,e-c),dot(l,s-c),dot(l,w-c));
  let b=vec4f(dot(l,ne-c),dot(l,se-c),dot(l,sw-c),dot(l,nw-c));
  let variation=a*a+a.yzwx*a.yzwx+b*b;
  let k=1./(.001+variation);
  let f=k/dot(k,vec4f(1.));
  let stroke=(c+(n+e+ne)*f.x+(e+s+se)*f.y+(s+w+sw)*f.z+(w+n+nw)*f.w)*.25;
  let edge=length(vec2f(a.x-a.z,a.y-a.w));
  let tooth=(grain.b-.5)*.056;
  let dry=(grain.g-.5)*.048;
  var colour=mix(c,stroke,.63);
  if(style<.5){
    // Opaque gouache, warm highlights, cool shadows and broken dry edges.
    colour=colour*1.09-vec3f(.034,.047,.053);
    colour+=vec3f(.01,.015,.052)*(1.-colour);
    colour+=dry+tooth*.52+(.5-grain.a)*.026;
  }else if(style<1.5){
    // Transparent washes bloom into their neighbours and pool at boundaries.
    let bloom=(n+e+s+w+ne+se+sw+nw)*.125;
    colour=mix(mix(stroke,c,.25),bloom,.2);
    colour=mix(colour,vec3f(1.,.974,.884),.16+.11*grain.r);
    colour-=vec3f(.47,.4,.29)*smoothstep(.018,.39,edge)*.37;
    colour+=tooth+dry*.42+(grain.r-.5)*.074;
  }else{
    // Hand-pulled print. Step values as a group to keep the hue of each patch.
    let light=dot(l,colour);
    let bands=floor((light+dry*.56)*8.+.5)*.125;
    colour+=.69*(bands-light);
    colour=(colour-.5)*1.21+.5;
    let contour=smoothstep(.064,.24,edge+dry);
    colour=mix(colour,vec3f(.075,.16,.19),contour*.66);
    colour+=tooth*.76;
  }
  return pow(clamp(colour,vec3f(.01),vec3f(1.)),vec3f(2.2));
}`);

export function illustration(map){
  const target=new T.RenderTarget(1,1,{samples:4});
  const style=uniform(0);
  const marks=texture(map,screenUV.mul(screenSize).div(256));
  const px=vec2(1).div(screenSize);
  const scale=style.equal(1).select(1.84,1.21);
  const delta=marks.ga.sub(.5).mul(px).mul(scale);
  const tap=(x,y)=>texture(target.texture,screenUV.add(delta).add(px.mul(vec2(x,y)).mul(scale))).rgb.sqrt();
  const material=new T.MeshBasicNodeMaterial({depthTest:false,depthWrite:false});
  material.colorNode=brushwork(tap(0,0),tap(0,-1),tap(1,0),tap(0,1),tap(-1,0),
    tap(1,-1),tap(1,1),tap(-1,1),tap(-1,-1),marks,style);
  const sheet=new T.QuadMesh(material);
  return {style,target,sheet};
}
