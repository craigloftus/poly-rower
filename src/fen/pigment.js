import * as T from 'three/webgpu';
import { wgslFn, uniform, screenUV, screenSize, texture, vec2 } from 'three/tsl';

// Four overlapping quadrants share nine taps. Prefer the least varied patch
// to merge little facets into strokes while keeping the big silhouettes.
const brushwork=wgslFn(`
fn brushwork(c:vec3f,n:vec3f,e:vec3f,s:vec3f,w:vec3f,ne:vec3f,se:vec3f,sw:vec3f,nw:vec3f,
             style:f32)->vec3f {
  let l=vec3f(.25,.63,.12);
  let a=vec4f(dot(l,n-c),dot(l,e-c),dot(l,s-c),dot(l,w-c));
  let b=vec4f(dot(l,ne-c),dot(l,se-c),dot(l,sw-c),dot(l,nw-c));
  let variation=a*a+a.yzwx*a.yzwx+b*b;
  let k=1./(.001+variation);
  let f=k/dot(k,vec4f(1.));
  let stroke=(c+(n+e+ne)*f.x+(e+s+se)*f.y+(s+w+sw)*f.z+(w+n+nw)*f.w)*.25;
  let edge=length(vec2f(a.x-a.z,a.y-a.w));
  var colour=mix(c,stroke,.63);
  if(style<.5){
    // Opaque gouache, warm highlights, cool shadows and broken dry edges.
    colour=colour*1.09-vec3f(.034,.047,.053);
    colour+=vec3f(.01,.015,.052)*(1.-colour);
  }else if(style<1.5){
    // Transparent washes bloom into their neighbours and pool at boundaries.
    let bloom=(n+e+s+w+ne+se+sw+nw)*.125;
    colour=mix(mix(stroke,c,.25),bloom,.2);
    colour=mix(colour,vec3f(1.,.974,.884),.115+.112*dot(l,colour));
    colour-=vec3f(.47,.4,.29)*smoothstep(.018,.39,edge)*.37;
  }else{
    // Hand-pulled print. Step values as a group to keep the hue of each patch.
    let light=dot(l,colour);
    let bands=floor(light*8.+.5)*.125;
    colour+=.69*(bands-light);
    colour=(colour-.5)*1.21+.5;
    let contour=smoothstep(.064,.24,edge);
    colour=mix(colour,vec3f(.075,.16,.19),contour*.66);
  }
  return pow(clamp(colour,vec3f(.01),vec3f(1.)),vec3f(2.2));
}`);

export function illustration(){
  const target=new T.RenderTarget(1,1,{samples:4});
  const style=uniform(1);
  const px=vec2(1).div(screenSize);
  const scale=style.equal(1).select(1.84,1.21);
  const tap=(x,y)=>texture(target.texture,screenUV.add(px.mul(vec2(x,y)).mul(scale))).rgb.sqrt();
  const material=new T.MeshBasicNodeMaterial({depthTest:false,depthWrite:false});
  material.colorNode=brushwork(tap(0,0),tap(0,-1),tap(1,0),tap(0,1),tap(-1,0),
    tap(1,-1),tap(1,1),tap(-1,1),tap(-1,-1),style);
  const original=new T.MeshBasicNodeMaterial({depthTest:false,depthWrite:false});
  original.colorNode=texture(target.texture,screenUV);
  const sheet=new T.QuadMesh(material);
  return {
    target,
    select(name){
      sheet.material=name==='raw'?original:material;
      style.value={gouache:0,wash:1,print:2,raw:1}[name];
    },
    present(renderer){
      renderer.setRenderTarget(null);
      sheet.render(renderer);
    },
  };
}
