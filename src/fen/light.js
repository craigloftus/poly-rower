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

// Break the reflected image into long, independent slivers. Wind and the
// short waves run in different directions so the surface never scrolls as a unit.
const ripples = wgslFn(`
fn ripple(p:vec3f,t:f32,eye:vec3f)->vec3f {
  let d = distance(eye,p);
  let x = p.x*.285+.041*cos(p.z*1.46+p.x);
  let z = p.z*.5;
  let a = sin(x*5.7+z*1.8-t*1.7)+sin(x*10.-z*1.2+t*1.4)*.66;
  let b = sin(x*20.+z*2.4+a*1.8-t*1.2)+sin(x*33.-z*3.+t*2.6)*.45;
  let c = sin(x*87.+z*5.+b*1.5+t*2.2);
  let detail = 1.-smoothstep(12.,44.,d);
  let v = a*.38+b*.42*detail+c*.16*detail;
  let w = mix(v,round(v*1.7)/1.7,.97);
  return vec3f(.003*b*detail,.009*w,w);
}`);
const river = wgslFn(`
fn river(p:vec3f,eye:vec3f,mirror:vec3f,bed:vec3f,w:f32,t:f32,day:f32,boat:vec3f,speed:f32,mist:f32,drift:f32)->vec3f {
  let r = p-eye;
  let d = length(r);
  let v = normalize(r);
  let along = dot(p.xz-boat.xz,vec2f(cos(boat.y),sin(boat.y)));
  let across = abs(dot(p.xz-boat.xz,vec2f(-sin(boat.y),cos(boat.y))));
  let current = .5+.5*sin(p.z*1.3+p.x*.87-t*.44);
  let deep = mix(vec3f(.07,.35,.39),vec3f(.12,.55,.54),current*.56+smoothstep(2.,26.,d)*.4);
  let fresnel = .15+.7*pow(1.-abs(v.y),3.7);
  let wave = sin(p.x*4.3+sin(p.z*1.78+t*.59)+p.z*.74-t*.85);
  let tint = vec3f(.069,.123,.121)*w*.48+vec3f(.036,.058,.054)*smoothstep(.65,.69,wave+w*.35);
  let clear = smoothstep(.085,.427,abs(v.y))*(1.-smoothstep(9.,18.,d));
  let base = mix(deep,bed,.75*clear);
  var body = mix(base,mirror,fresnel*.92)+tint*(1.-smoothstep(11.,38.,d));
  let slack = smoothstep(.0,.32,p.y);
  let pool = mix(vec3f(.145,.322,.249),base,.28*clear)+tint*.29;
  body = mix(body,mix(pool,mirror,.36+.47*fresnel),slack);
  let alignment = max(0.,dot(normalize(v.xz),normalize(vec2f(1.,-.26))));
  let shine = pow(alignment,156.)*smoothstep(.29,.85,w+.24*wave)*smoothstep(3.,10.,d)*(1.-smoothstep(21.,58.,d));
  let lit = mix(body,vec3f(1.,.87,.66),shine*(1.-day*.65)*(1.-slack*.91));
  let shade = (1.-smoothstep(.06,.44,across))*(1.-smoothstep(2.5,4.8,abs(along)));
  let hull = lit*(1.-.48*shade);
  let glide = smoothstep(.18,3.4,speed);
  let bow = max(0.,3.21-along);
  let seam = across-.032-.091*bow-.009*wave;
  let curl = (1.-smoothstep(.003,.032,abs(seam)))*smoothstep(.0,.6,bow)*(1.-smoothstep(1.5,5.,bow));
  let delta = across-.14+along*.405+w*.011+wave*.022;
  let wake = (1.-smoothstep(.001,.023,abs(delta)))*(1.-smoothstep(-2.,0.,along))*smoothstep(-8.,-4.,along);
  let froth = glide*(.66*curl+.83*wake)*smoothstep(-.9,.11,w+.24*sin(along*7.+t*5.));
  let haze = smoothstep(14.,65.,d)*(.18+.29*smoothstep(.2,.79,drift))*mist;
  return mix(mix(hull,vec3f(1.,.96,.84),froth),vec3f(.91,.82,.83),haze);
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
  const bed=makeBed(time,canopyMap.shade,speed);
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
  const waves=ripples(positionWorld,time,cameraPosition);
  const uv=screenUV.flipY().add(waves.xy);
  const reflection=texture(target.texture,uv).rgb.pow(1/2.2);
  water.colorNode=river(positionWorld,cameraPosition,reflection,bed.sample(waves),waves.z,time,day,boat,speed,mist,drift).mul(vec3(1).sub(vec3(.31,.23,.15).mul(canopyMap.shade))).max(.001).pow(2.2);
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
    paint, time, mist, day, boat, speed, target, bed,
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
