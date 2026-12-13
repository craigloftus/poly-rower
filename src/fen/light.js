import * as T from 'three/webgpu';
import { wgslFn, uniform, attribute, vec2, vec3, vec4, modelWorldMatrix, smoothstep, texture, screenUV, positionLocal, positionWorld, cameraPosition } from 'three/tsl';

const breeze = wgslFn(`
fn breeze(p:vec3f,t:f32,w:f32)->vec3f {
  let phase = t*1.9+p.z*.82+p.x*.55;
  let gust = sin(phase)+.37*sin(phase*2.7+p.y*2.);
  return p+w*vec3f(.045*gust,-.016*abs(gust),.105*gust);
}`);

const air = wgslFn(`
fn air(c:vec3f,p:vec3f,eye:vec3f,t:f32,mist:f32,day:f32,shadow:f32)->vec3f {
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
  let fogY = p.y-1.1-.56*sin(p.x*.25+t*.16)-.57*sin(p.z*.37+t*.23);
  let fog = exp(-abs(fogY)*.64)*smoothstep(22.,92.,d);
  let veil = mix(aerial,vec3f(.97,.83,.86),min(.96,fog*mist*.95));
  let source = normalize(vec3f(1.,.226+day*.25,-.518));
  let angle = distance(ray,source);
  let theta = atan2(ray.y-source.y,ray.z-source.z);
  let shafts = sin(theta*22.+.12*sin(t*.7))+sin(theta*56.+.27*cos(t*.47))*.61+sin(theta*89.)*.39;
  let rays = smoothstep(-.35,1.42,shafts)*.22*smoothstep(.038,.12,angle)*(1.-smoothstep(.04,.27,ray.y));
  let beam = exp(-angle*4.5)*smoothstep(.0,5.,d)*(rays+.126);
  let glow = (beam+exp(-angle*17.)*.18+gold*.04)*(1.-day)*mist;
  return veil+vec3f(1.,.68,.39)*glow;
}`);

const firmament = wgslFn(`
fn sky(dir:vec3f,t:f32,day:f32)->vec3f {
  let v = normalize(dir);
  let height = smoothstep(-.025,.39,v.y);
  let light = normalize(vec3f(1.,.226+day*.25,-.518));
  let d = distance(v,light);
  let zenith = mix(vec3f(.51,.69,.94),vec3f(.23,.59,.86),day);
  let peach = mix(vec3f(1.,.82,.8),vec3f(.89,.94,.98),day);
  let base = mix(peach,zenith,height);
  let halo = vec3f(.34,.26,.13)*exp(-d*3.7)*(1.-day*.68);
  let sun = 1.-smoothstep(.028,.029,d);
  let c = v.z/max(.1,v.y)+t*.006;
  let f = v.x/max(.1,v.y)*16.+c*2.+sin(c*3.)+sin(c*7.)*.43;
  let filaments = .52*sin(f)+.28*sin(f*1.8+c*1.7)+.16*sin(f*3.9-c*7.);
  let cloud = smoothstep(.59,.64,filaments)*smoothstep(.12,.27,v.y);
  return mix(base+halo,vec3f(1.,.94,.85),cloud*.73)+sun*.42;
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
fn river(p:vec3f,eye:vec3f,mirror:vec3f,w:f32,t:f32,day:f32,boat:vec3f,speed:f32)->vec3f {
  let r = p-eye;
  let d = length(r);
  let v = normalize(r);
  let along = dot(p.xz-boat.xz,vec2f(cos(boat.y),sin(boat.y)));
  let across = abs(dot(p.xz-boat.xz,vec2f(-sin(boat.y),cos(boat.y))));
  let current = .5+.5*sin(p.z*1.3+p.x*.87+t*.44);
  let deep = mix(vec3f(.07,.35,.39),vec3f(.12,.55,.54),current*.56+smoothstep(2.,26.,d)*.4);
  let fresnel = .15+.7*pow(1.-abs(v.y),3.7);
  let wave = sin(p.x*4.3+sin(p.z*1.78+t*.59)+p.z*.74-t*.85);
  let tint = vec3f(.069,.123,.121)*w*.48+vec3f(.036,.058,.054)*smoothstep(.65,.69,wave+w*.35);
  let body = mix(deep,mirror,fresnel*.92)+tint*(1.-smoothstep(11.,38.,d));
  let alignment = max(0.,dot(normalize(v.xz),normalize(vec2f(1.,-.26))));
  let shine = pow(alignment,156.)*smoothstep(.29,.85,w+.24*wave)*smoothstep(3.,10.,d)*(1.-smoothstep(21.,58.,d));
  let lit = mix(body,vec3f(1.,.87,.66),shine*(1.-day*.65));
  let shade = (1.-smoothstep(.06,.44,across))*(1.-smoothstep(2.5,4.8,abs(along)));
  let hull = lit*(1.-.48*shade);
  let delta = across-.14+along*.405+w*.011+wave*.022;
  let wake = (1.-smoothstep(.001,.023,abs(delta)))*(1.-smoothstep(-2.,0.,along))*smoothstep(-8.,-4.,along);
  let froth = clamp(.64+speed*.39,0.,1.)*wake*smoothstep(-.9,.11,w+.24*sin(along*7.+t*5.));
  return mix(hull,vec3f(1.,.96,.84),froth);
}`);

// Bake a sheared top-down height field. Looking up the tallest occluder
// on a sun ray costs one filtered sample in either the mirror or camera pass.
function canopy(scene) {
  const map=new T.RenderTarget(4096,1024,{type:T.HalfFloatType,format:T.RedFormat});
  const cast=new T.MeshBasicNodeMaterial({side:T.DoubleSide});
  const footprint=p=>p.xz.add(vec2(.77,-.74).mul(p.y)).sub(vec2(180,0)).div(vec2(214,53.5));
  const world=modelWorldMatrix.mul(vec4(positionLocal,1));
  cast.vertexNode=vec4(footprint(world).mul(vec2(1,-1)),world.y.negate().add(128).div(144),1);
  cast.colorNode=vec3(positionWorld.y.max(0));
  const uv=footprint(positionWorld).mul(.5).add(.5);
  const height=texture(map.texture,uv).r;
  const shade=smoothstep(.38,1.23,height.sub(positionWorld.y));
  return {
    shade,
    bake(renderer) {
      const top=new T.OrthographicCamera(-214,214,53.5,-53.5,.1,280);
      top.position.set(180,130,0);
      top.up.set(0,0,-1);
      top.lookAt(180,0,0);
      scene.overrideMaterial=cast;
      renderer.setRenderTarget(map);
      renderer.render(scene,top);
      renderer.setRenderTarget(null);
      scene.overrideMaterial=null;
      cast.dispose();
    },
  };
}

export function makeLight(scene) {
  const time=uniform(0), mist=uniform(1),day=uniform(0),boat=uniform(new T.Vector3()),speed=uniform(0);
  const canopyMap=canopy(scene);
  const paint = new T.MeshBasicNodeMaterial({side:T.DoubleSide});
  const ink=attribute('pigment','vec4');
  paint.positionNode=breeze(positionLocal,time,ink.w);
  paint.colorNode=air(ink.xyz,positionWorld,cameraPosition,time,mist,day,canopyMap.shade).pow(2.2);
  const sky = new T.MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false});
  sky.colorNode=firmament(positionWorld.sub(cameraPosition),time,day).pow(2.2);
  const dome=new T.Mesh(new T.SphereGeometry(840,36,18),sky);
  dome.renderOrder=-1;
  scene.add(dome);

  const target=new T.RenderTarget(640,360,{type:T.UnsignedByteType});
  const water=new T.MeshBasicNodeMaterial();
  const waves=ripples(positionWorld,time,cameraPosition);
  const uv=screenUV.flipY().add(waves.xy);
  const reflection=texture(target.texture,uv).rgb.pow(1/2.2);
  water.colorNode=river(positionWorld,cameraPosition,reflection,waves.z,time,day,boat,speed).mul(vec3(1).sub(vec3(.31,.23,.15).mul(canopyMap.shade))).max(.001).pow(2.2);
  const surface=new T.Mesh(new T.PlaneGeometry(920,920),water);
  surface.rotation.x=-Math.PI/2;
  surface.position.x=180;
  scene.add(surface);
  const mirror=new T.PerspectiveCamera();
  const key=new T.DirectionalLight(0xffdeb1,3.48);
  key.position.set(4,5,-7);
  const fill=new T.HemisphereLight(0xfff4f5,0xffd8ca,2.28);
  scene.add(key,fill);
  return {
    paint, time, mist, day, boat, speed, target,
    bake(renderer){
      dome.visible=surface.visible=false;
      canopyMap.bake(renderer);
      dome.visible=surface.visible=true;
    },
    render(renderer,camera) {
      dome.position.copy(camera.position);
      mirror.copy(camera);
      mirror.position.y*=-1;
      mirror.quaternion.x*=-1;
      mirror.quaternion.z*=-1;
      surface.visible=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
      surface.visible=true;
      renderer.setRenderTarget(null);
      renderer.render(scene,camera);
    },
  };
}
