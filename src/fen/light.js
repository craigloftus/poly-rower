import { riffles } from './shore.js';
import { centre } from './river.js';
import { wakeField, patchSize } from './ripples.js';
import { waterMap } from './water.js';
import { weatherMap } from './weather.js';
import { pond, spills, sill } from './dam.js';
import { makeBed } from './bed.js';
import * as T from 'three/webgpu';
import { wgslFn, uniform, attribute, vec2, vec3, vec4, modelWorldMatrix, smoothstep, texture, screenUV, positionLocal, positionWorld, cameraPosition } from 'three/tsl';

const breeze = wgslFn(`
fn breeze(p:vec3f,t:f32,w:f32)->vec3f {
  let phase = t*1.9+p.z*.82+p.x*.55;
  let gust = sin(phase)+.37*sin(phase*2.7+p.y*2.);
  return p+w*vec3f(.045*gust,-.016*abs(gust),.105*gust);
}`);

const air = wgslFn(`
fn air(c:vec3f,p:vec3f,eye:vec3f,t:f32,mist:f32,day:f32,shadow:f32,drift:f32)->vec3f {
  let d = distance(p,eye);
  let ray = normalize(p-eye);
  let gold = pow(max(0.,dot(ray,normalize(vec3f(1.,.22,-.57)))),8.);
  let haze = 1.-exp(-d*.009*mist);
  let high = smoothstep(3.,46.,p.y);
  let tint = mix(vec3f(.53,.73,.86),vec3f(.84,.8,.89),high);
  let warm = mix(tint,vec3f(1.,.8,.7),gold*.18*(1.-day));
  // Dapple follows the valley floor, with a cool shadow in the lee of the pollards.
  let u = p.x*.52+p.z*.36;
  let mottling = sin(u+sin(p.z*1.31))+sin(p.x*.67-p.z*1.53)*.53+sin(u*3.7+p.z)*.34;
  let meadow = (1.-smoothstep(.48,1.46,p.y))*smoothstep(.04,.24,p.y);
  let pool = smoothstep(-.12,.04,mottling)*meadow;
  let warmLight = vec3f(1.04,1.02,1.)+pool*vec3f(.16,.09,.03);
  let shade = c*mix(warmLight,vec3f(.95,1.02,1.06),day);

  let sunlit = mix(shade,shade*vec3f(.62,.70,.8),shadow*(1.-day*.73));
  let aerial = mix(sunlit,warm,haze*.79);
  let fogY = p.y-1.4-.49*sin(p.x*.23+t*.16)-.65*sin(p.z*.27+t*.22)-1.51*(drift-.5);
  let layer = exp(-abs(fogY)*.61)+.24*exp(-abs(fogY-3.)*.79);
  let pocket = smoothstep(.21,.77,drift)*.31;
  let fog = layer*(smoothstep(14.,76.,d)*.76+smoothstep(7.,42.,d)*pocket);
  let veil = mix(aerial,vec3f(.96,.85,.856),min(.94,fog*mist));
  let source = normalize(vec3f(1.,.226+day*.25,-.518));
  let angle = distance(ray,source);
  let theta = atan2(ray.y-source.y,ray.z-source.z);
  let shafts = sin(theta*16.+.09*sin(t*.7))+sin(theta*31.+.24*cos(t*.47))*.54+sin(theta*48.)*.25;
  let rays = smoothstep(-.35,1.42,shafts)*.22*smoothstep(.038,.12,angle)*(1.-smoothstep(.04,.27,ray.y));
  let beam = exp(-angle*4.5)*smoothstep(.0,5.,d)*(rays+.126);
  let glow = (beam+exp(-angle*17.)*.18+gold*.04)*(1.-day)*mist;
  return veil+vec3f(1.,.68,.39)*glow;
}`);

const firmament = wgslFn(`
fn sky(v:vec3f,day:f32,cloud:f32,lit:f32,fibre:f32)->vec3f {
  let h=smoothstep(.015,.41,v.y);
  let source=normalize(vec3f(1.,.226+day*.25,-.518));
  let d=distance(v,source);
  let blue=mix(vec3f(.42,.62,.87),vec3f(.21,.51,.77),day);
  let peach=mix(vec3f(1.,.81,.73),vec3f(.87,.93,.94),day);
  let base=mix(peach,blue,h)+vec3f(.34,.21,.095)*exp(-d*3.8)*(1.-day*.65);
  let bank=cloud+.041*fibre-.15*smoothstep(.38,.86,v.y);
  let density=smoothstep(.547,.583,bank)*smoothstep(.044,.18,v.y);
  let rim=smoothstep(.003,.081,cloud-lit);
  let shade=mix(vec3f(.93,.78,.78),vec3f(.65,.72,.85),h);
  let cream=mix(vec3f(1.,.881,.749),vec3f(.99,.978,.943),day);
  let body=mix(shade,cream,.42+rim*.57);
  let skyLight=mix(base,body,density*.86);
  let sun=1.-smoothstep(.019,.021,d);
  return skyLight+vec3f(.28,.19,.081)*exp(-d*12.)+sun*.43;
}`);

// Follow the surveyed centreline through every bend. Interpolate the integer
// and fractional parts together for sub-centimetre precision on mobile GPUs.
function channelMap(){
  const bytes=new Uint8Array(512*4);
  const map=new T.DataTexture(bytes,512,1);
  map.minFilter=map.magFilter=T.LinearFilter;
  const base=uniform(-Infinity);
  const sample=texture(map,vec2(positionWorld.x.sub(base).add(.5).div(512),.5));
  const cross=positionWorld.z.sub(sample.r.mul(255).add(sample.g).sub(64));
  const gap=cross.sub(sample.b.mul(255).sub(128).mul(.25)).abs();
  const riffle=sample.a.mul(smoothstep(.34,1.35,gap).oneMinus());
  return {cross,riffle,update(x){
    const first=Math.round(x/64)*64-256;
    if(first===base.value)return;
    base.value=first;
    bytes.fill(0);
    for(let i=0;i<512;i++){
      const z=centre(first+i)+64;
      bytes[i*4]=Math.floor(z);
      bytes[i*4+1]=Math.round((z%1)*255);
    }
    riffles(bytes,first);
    map.needsUpdate=true;
  }};
}

const ripples = wgslFn(`
fn ripple(p:vec3f,eye:vec3f,slope:vec2f,flow:vec3f,lines:vec2f,chop:vec2f,rough:f32)->vec4f {
  let detail = 1.-smoothstep(12.,47.,distance(eye,p));
  let gust = smoothstep(.35,.72,flow.z);
  let long = (lines-.5)*3.5;
  let short = (chop-.5)*3.8;
  let v = (flow.y-.5)*1.72 + (long.y*(.17+.37*gust)+short.x*(.11+.4*gust)+rough*short.y*1.43)*detail;
  let w = mix(v,round(v*2.6)/2.6,.53);
  let bend = slope*vec2f(.026,.039);
  let crest = long.y*(.48+.53*gust)+short.x*(.17+.66*gust)+short.y*.19;
  let facet = crest*smoothstep(.13,.65,flow.x+.14*long.x)*detail;
  return vec4f(vec2f(.0042*(long.x+short.y*gust)*detail,.008*w)+bend,w,facet);
}`);
const river = wgslFn(`
fn river(p:vec3f,eye:vec3f,mirror:vec3f,bed:vec3f,waves:vec4f,wake:vec3f,current:f32,grain:f32,day:f32,boat:vec3f,mist:f32,drift:f32)->vec3f {
  let r = p-eye;
  let d = length(r);
  let v = normalize(r);
  let along = dot(p.xz-boat.xz,vec2f(cos(boat.y),sin(boat.y)));
  let across = abs(dot(p.xz-boat.xz,vec2f(-sin(boat.y),cos(boat.y))));
  let w = waves.z;
  let deep = mix(vec3f(.07,.35,.39),vec3f(.12,.55,.54),current*.56+smoothstep(2.,26.,d)*.4);
  let fresnel = .15+.7*pow(1.-abs(v.y),3.7);
  let wave = waves.w;
  let tint = vec3f(.063,.109,.106)*w*.4+vec3f(.026,.049,.046)*smoothstep(.91,1.53,wave+w*.25);
  let clear = smoothstep(.085,.427,abs(v.y))*(1.-smoothstep(9.,18.,d));
  let base = mix(deep,bed,.75*clear);
  var body = mix(base,mirror,fresnel*.92)+tint*(1.-smoothstep(11.,38.,d));
  let slack = smoothstep(.0,.32,p.y);
  let pool = mix(vec3f(.145,.322,.249),base,.28*clear)+tint*.29;
  body = mix(body,mix(pool,mirror,.36+.47*fresnel),slack);
  let alignment = max(0.,dot(normalize(v.xz),normalize(vec2f(1.,-.26))));
  let shine = pow(alignment,156.)*smoothstep(.55,1.32,w+.22*wave)*smoothstep(3.,10.,d)*(1.-smoothstep(21.,58.,d));
  let lit = mix(body,vec3f(1.,.87,.66),shine*(1.-day*.65)*(1.-slack*.91));
  let shade = (1.-smoothstep(.06,.44,across))*(1.-smoothstep(2.5,4.8,abs(along)));
  let hull = lit*(1.-.48*shade);
  // Slopes distort both optical passes and turn facets into or away
  // from the light. Only air entrained in the water leaves pale flecks.
  let energy = length(wake.xy);
  let face = dot(wake.xy,vec2f(.86,-.51));
  let stirred = hull+vec3f(.26,.33,.32)*face+vec3f(.067,.128,.12)*energy;
  let flecks = wake.z*(.19+.81*smoothstep(.39,.73,grain+face));
  let crest = smoothstep(.24,.58,face+w*.1)*(.14+.55*grain);
  let foam = min(.93,crest+flecks);
  let haze = smoothstep(14.,65.,d)*(.18+.29*smoothstep(.2,.79,drift))*mist;
  return mix(mix(stirred,vec3f(.96,1.,.93),foam),vec3f(.91,.82,.83),haze);
}`);

// Bake a sheared top-down height field. Looking up the tallest occluder
// on a sun ray costs one filtered sample in either the mirror or camera pass.
function canopy(scene) {
  const top=new T.OrthographicCamera(-214,214,53.5,-53.5,.1,280);
  const origin=uniform(0);
  const map=new T.RenderTarget(2048,1024,{type:T.HalfFloatType,format:T.RedFormat});
  const cast=new T.MeshBasicNodeMaterial({side:T.DoubleSide});
  const footprint=p=>p.xz.add(vec2(.77,-.74).mul(p.y)).sub(vec2(origin,0)).div(vec2(112,56));
  const world=modelWorldMatrix.mul(vec4(positionLocal,1));
  cast.vertexNode=vec4(footprint(world).mul(vec2(1,-1)),world.y.negate().add(128).div(144),1);
  cast.colorNode=vec3(positionWorld.y.max(0));
  const uv=footprint(positionWorld).mul(.5).add(.5);
  const height=texture(map.texture,uv).r;
  const extent=footprint(positionWorld).abs();
  const shade=smoothstep(.38,1.23,height.sub(positionWorld.y)).mul(smoothstep(.78,1,extent.x.max(extent.y)).oneMinus());
  return {
    shade,
    bake(renderer,x) {
      origin.value=x;
      top.position.set(x,130,0);
      top.up.set(0,0,-1);
      top.lookAt(x,0,0);
      scene.overrideMaterial=cast;
      renderer.setRenderTarget(map);
      renderer.render(scene,top);
      renderer.setRenderTarget(null);
      scene.overrideMaterial=null;
    },
  };
}

export function makeLight(scene) {
  const time=uniform(0), mist=uniform(1),day=uniform(0),boat=uniform(new T.Vector3()),speed=uniform(0);
  const map=weatherMap();
  const canopyMap=canopy(scene);
  const waterSheet=waterMap();
  const bed=makeBed(time,canopyMap.shade,speed,waterSheet);
  const paint = new T.MeshBasicNodeMaterial({side:T.DoubleSide});
  const ink=attribute('pigment','vec4');
  paint.positionNode=breeze(positionLocal,time,ink.w);
  const drift=texture(map,positionWorld.xz.mul(.008).add(vec2(positionWorld.y.mul(.043),time.mul(.002)))).r;
  paint.colorNode=air(ink.xyz,positionWorld,cameraPosition,time,mist,day,canopyMap.shade,drift).pow(2.2);
  const sky = new T.MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false});
  const ray=positionWorld.sub(cameraPosition).normalize();
  const sheet=ray.xz.mul(.087).div(ray.y.max(0).add(.08)).add(vec2(time.mul(.0012),.297));
  const cloud=texture(map,sheet);
  sky.colorNode=firmament(ray,day,cloud.r,texture(map,sheet.add(vec2(.003,-.007))).r,cloud.g).pow(2.2);
  const dome=new T.Mesh(new T.SphereGeometry(840,36,18),sky);
  dome.renderOrder=-1;
  scene.add(dome);

  const target=new T.RenderTarget(640,360,{type:T.UnsignedByteType});
  const water=new T.MeshBasicNodeMaterial();
  const field=wakeField(),channel=channelMap();
  const patchUV=positionWorld.xz.sub(uniform(field.origin)).div(uniform(patchSize));
  const disturbance=texture(field.map,patchUV);
  const slope=disturbance.xy.sub(128/255).mul(disturbance.w);
  const wake=vec3(slope,disturbance.z.mul(disturbance.w).add(channel.riffle.mul(.62)));
  // Long folds follow the channel. A second, oblique train of shorter
  // ripples moves through them, dying away in sheltered patches.
  const stream=vec2(positionWorld.x.sub(time.mul(.36)),channel.cross);
  const flow=texture(waterSheet,stream.mul(vec2(.009,.016)).add(vec2(time.mul(.002),0))).rgb;
  const warp=flow.rg.sub(.5);
  const lines=texture(waterSheet,stream.mul(vec2(.038,.093)).add(warp.mul(.087))).rg;
  const chop=texture(waterSheet,stream.yx.mul(vec2(.12,-.149)).add(stream.mul(.046)).add(warp.mul(.129)).add(lines.mul(.023)).add(vec2(time.mul(.029),0)));
  const waves=ripples(positionWorld,cameraPosition,slope,flow,lines,chop.rg,channel.riffle);
  const uv=screenUV.flipY().add(waves.xy);
  const reflection=texture(target.texture,uv).rgb.pow(1/2.2);
  water.colorNode=river(positionWorld,cameraPosition,reflection,bed.sample(waves),waves,wake,flow.x,chop.a.mul(.61).add(chop.g.mul(.71)),day,boat,mist,drift).mul(vec3(1).sub(vec3(.31,.23,.15).mul(canopyMap.shade))).max(.001).pow(2.2);
  const surface=new T.Group();
  const riverPlane=new T.Mesh(new T.PlaneGeometry(920,920),water);
  riverPlane.rotation.x=-Math.PI/2;
  const trickle=new T.MeshBasicNodeMaterial({side:T.DoubleSide});
  const glint=positionWorld.x.mul(17).add(positionWorld.z.mul(11)).sub(time.mul(8)).sin();
  trickle.colorNode=ink.rgb.mul(glint.mul(.22).add(.91)).pow(2.2);
  const pool=pond().mesh(water),leaks=spills().mesh(trickle);
  surface.add(riverPlane,pool,leaks);
  scene.add(surface);
  const mirror=new T.PerspectiveCamera();
  const key=new T.DirectionalLight(0xffdeb1,3.48);
  // A tight moving shadow covers the sculler, riggers and slide. The
  // landscape uses the much larger static canopy map above.
  key.castShadow=true;
  key.shadow.mapSize.set(512,512);
  Object.assign(key.shadow.camera,{left:-1.65,right:1.65,bottom:-1.45,top:1.45,near:.3,far:7});
  key.shadow.normalBias=.004;
  key.shadow.bias=-.00035;
  key.shadow.radius=1.6;
  key.shadow.intensity=.78;
  key.shadow.autoUpdate=false;
  const fill=new T.HemisphereLight(0xfff5ee,0xcde5eb,1.92);
  const bounce=new T.DirectionalLight(0xffefdc,.86);
  bounce.position.set(-3,1.2,1.4);
  scene.add(key,key.target,fill,bounce);
  return {
    paint, time, mist, day, boat, speed, target, bed, field,
    bake(renderer,x){
      dome.visible=surface.visible=false;
      canopyMap.bake(renderer,x);
      dome.visible=surface.visible=true;
    },
    render(renderer,camera,output) {
      key.target.position.set(boat.value.x,.66,boat.value.z);
      key.position.copy(key.target.position);
      key.position.x+=1.73;
      key.position.y+=2.32;
      key.position.z-=1.74;
      key.shadow.needsUpdate=true;
      dome.position.copy(camera.position);
      channel.update(camera.position.x);
      riverPlane.position.x=camera.position.x;
      pool.visible=leaks.visible=Math.abs(camera.position.x-sill)<140;
      mirror.copy(camera);
      // The setup panel and dashboard shift the optical centre vertically.
      if(camera.view?.enabled){
        mirror.view.offsetY=-camera.view.offsetY;
        mirror.updateProjectionMatrix();
      }
      mirror.position.y*=-1;
      mirror.quaternion.x*=-1;
      mirror.quaternion.z*=-1;
      surface.visible=false;
      bed.render(renderer,camera);
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
      surface.visible=true;
      renderer.setRenderTarget(output);
      renderer.render(scene,camera);
    },
  };
}
