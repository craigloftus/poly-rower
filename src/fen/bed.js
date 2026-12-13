// The Itchen and Frome have long beds of water crowfoot broken by gravel runs.
// Build the visible shallows in short, deterministic sections as the boat moves.
import * as T from 'three/webgpu';
import {wgslFn, attribute, positionLocal, positionWorld, texture, screenUV} from 'three/tsl';
import {Brush, recycle, V, dice, mix, offset, radial, tau} from './brush.js';
import {channel,eyot,bank, centre, heading, islandBank, islandStart, islandEnd} from './river.js';

const {sin,cos,abs}=Math;
const span=5;
export function depth(x,z){
  const left=bank(x,-1), right=bank(x,1);
  let margin=Math.min(z-left,right-z);
  if(x>islandStart && x<islandEnd){
    const island=Math.max(islandBank(x,-1)-z,z-islandBank(x,1));
    margin=Math.min(margin,island+Math.max(0,2-Math.min(x-islandStart,islandEnd-x)));
  }
  const cut=channel(x);
  if(cut && x>=cut[0] && x<=cut[1]){
    margin=Math.min(margin,Math.max(eyot(x,-1)-z,z-eyot(x,1)));
  }
  const riffle=.5+.5*cos(x*.23+z*.34);
  const pool=1.16-.48*riffle+.23*sin(x*.35-z*.46)+.08*cos(x*1.53+z*1.19);
  const shoal=.16+Math.max(0,margin)*(.17+.053*cos(x*.45));
  return Math.max(.16,Math.min(pool,shoal));
}

function crowfoot(b,r,p,length,slope){
  // Each ribbon is anchored at the gravel. Tip motion lags the upstream stem.
  const rise=-p.y*r(.42,.94);
  const drift=r(-.21,.21);
  for(let i=0;i<8;i++){
    const reach=r(.54,1.17)*length;
    const side=r(-.25,.25);
    const width=r(.022,.072);
    const colour=mix(0x286449,0xbac441,r());
    let l=p,h=p;
    for(let j=1;j<=7;j++){
      const f=j/7, dx=reach*f;
      const q=offset(p,dx,rise*(1-(1-f)**3)*(.8+.17*sin(f*8+i)),dx*(slope+drift)+side*(.7+f)+.054*sin(i+f*7));
      q.y=Math.max(q.y,-depth(q.x,q.z)+.046);
      const w=width*sin(f*2.96);
      const a=offset(q,0,.012,-w), d=offset(q,0,-.012,w);
      const c=mix(0x214c37,colour,.22+f*.78);
      b.vertex(l,c,(j-1)/7); b.vertex(h,c,(j-1)/7); b.vertex(a,c,f);
      b.vertex(h,c,(j-1)/7); b.vertex(a,c,f); b.vertex(d,c,f);
      l=a;h=d;
    }
  }
}

function gravel(b,r,x,z,size){
  const p=V(x,-depth(x,z),z);
  const h=size*r(.36,.7),w=size*r(.59,.96);
  const c=mix(0x585653,0xf2d69e,r());
  // A flattened, chipped flint with a darker apron on the shaded side.
  const top=offset(p,size*.16,h,-w*.15);
  let last=offset(p,size,0,0);
  const n=size>.13?8:5;
  for(let i=1;i<=n;i++){
    const a=i*tau/n;
    const next=offset(p,cos(a)*size,sin(a*3)*h*.23,sin(a)*w);
    b.tri(last,top,next,mix(c,0x443b39,.28+.26*sin(a)));
    b.tri(last,next,offset(p,-size*1.23,.005,w*.87),0x4b4939);
    last=next;
  }
}

function section(start,material){
  const b=new Brush(),r=dice(50157+start*198);
  let last;
  for(let i=0;i<=span*2;i++){
    const x=start+i*.5, row=[];
    const left=bank(x,-1)-1,right=bank(x,1)+1;
    for(let j=0;j<=38;j++){
      const z=left+(right-left)*j/38;
      const p=V(x,-depth(x,z),z);
      row.push(p);
      if(i&&j){
        const sand=.5+.3*sin(x*1.37+z*.63)+.2*sin(z*1.4-x*.42);
        const colour=mix(0x7b7456,0xeac783,sand);
        b.tri(last[j-1],last[j],p,colour);
        b.tri(last[j-1],p,row[j-1],mix(colour,0xffdfb4,r(0,.19)));
      }
    }
    last=row;
  }
  for(let i=0;i<span*3.6;i++){
    const x=r(start,start+span), z=r(bank(x,-1),bank(x,1));
    const radius=r()<.13?.21:.079;
    for(let j=0;j<23;j++)gravel(b,r,x+r(-.84,.84),z+r(-.6,.6),radius*r(.21,1.38));
  }
  for(const s of [-1,1])for(let i=0;i<span*.9;i++){
    const x=r(start,start+span), z=bank(x,s)-s*r(.1,1.4);
    const size=r(.13,.62);
    const p=V(x,-depth(x,z)-size*.08,z);
    b.oval(p,size,size*.61,size*.89,mix(0x514c49,0xada484,r()),1,0,0xffde99,.57);
  }
  for(let i=0;i<span*1.4;i++){
    const x=r(start,start+span),s=i%2?1:-1;
    const z=centre(x)+s*r(1.2,Math.min(6,abs(bank(x,s)-centre(x))-.32));
    const slope=Math.tan(heading(x));
    for(let n=0;n<4;n++){
      const a=x+r(-.37,.37), c=z+r(-.4,.4);
      crowfoot(b,r,V(a,-depth(a,c),c),r(.96,2.65),slope);
    }
  }
  return b.mesh(material);
}

const bend=wgslFn(`
fn bend(p:vec3f,t:f32,w:f32)->vec3f {
  let wave=sin(p.x*4.6-p.z*1.6-t*3.5)+.4*sin(p.x*7.8-t*5.);
  return p+vec3f(.026*wave,.027*wave,.104*wave)*w;
}`);
const submerged=wgslFn(`
fn submerged(c:vec3f,p:vec3f,t:f32,shade:f32)->vec3f {
  let q=p.xz*7.+vec2f(t*-.9,t*.47)+vec2f(sin(p.z*3.+t),sin(p.x*2.4-t))*.88;
  let a=sin(q.x+.89*sin(q.y+t))+sin(q.y*1.4+.71*cos(q.x-t));
  let b=sin(q.x*1.25+q.y)+cos(q.y*.87-q.x*.75+t);
  let light=pow(1.-min(1.,abs(a*b+.26)),6.);
  let tint=mix(vec3f(.88,1.,.91),vec3f(.36,.68,.67),smoothstep(.12,1.35,-p.y));
  return (c*tint+vec3f(.75,1.,.81)*(.17*light+.04))*(1.-.36*shade);
}`);

// Trout hold their station facing upstream, then turn and dart across the run.
function trout(material){
  const b=new Brush();
  const back=0x373d2e, belly=0xffedbe;
  b.oval(V(0,0,0),.285,.088,.078,0xbca063,1);
  b.oval(V(-.046,.038,0),.247,.067,.067,back,1);
  b.rod(V(.08,0,0),V(.302,0,0),.081,.026,0x846e44,7);
  for(const s of [-1,1]){
    b.tri(V(.26,.018,0),V(.39,.065,s*.028),V(.38,-.078,-s*.021),0xb4804b);
    b.tri(V(-.101,0,s*.04),V(.008,.01,s*.14),V(.054,0,s*.047),0xd4994d);
    b.oval(V(-.202,.034,.04*s),.014,.014,.014,0x1f2218);
    b.oval(V(-.016,0,s*.061),.193,.042,.024,belly);
    for(let i=0;i<7;i++)b.oval(V(i*.044-.13,.062+.009*sin(i*3),s*.057),.009,.009,.009,i%2?0x9f4322:0x252316);
  }
  return b.mesh(material);
}

const flick=wgslFn(`
fn flick(p:vec3f,t:f32)->vec3f {
  let tail=smoothstep(-.05,.38,p.x);
  return p+vec3f(0.,0.,.089*tail*sin(21.*t-9.*p.x));
}`);

export function makeBed(time,shade,speed){
  const scene=new T.Scene();
  scene.background=new T.Color(0x214f54);
  const target=new T.RenderTarget(1,1);
  const paint=new T.MeshBasicNodeMaterial({side:T.DoubleSide});
  const ink=attribute('pigment','vec4');
  paint.positionNode=bend(positionLocal,time,ink.w);
  paint.colorNode=submerged(ink.xyz,positionWorld,time,shade);
  const parts=new Map();
  const silver=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true});
  silver.positionNode=flick(positionLocal,time);
  silver.colorNode=ink.xyz.mul(time.mul(13).sin().max(0).pow(6).mul(.84).add(.96));
  const fish=trout(silver);
  const shoal=[fish,fish.clone(),fish.clone()];
  for(const trout of shoal)trout.material=silver.clone();
  scene.add(...shoal);
  const state={next:1.38,start:-10};
  function swim(t,camera){
    if(t>=state.next){
      state.start=t;
      state.next=t+8+Math.random()*10;
      state.x=camera.position.x+4.25+Math.random()*.82+speed.value*1.42;
      state.sign=Math.random()<.5?1:-1;
    }
    for(const [i,m] of shoal.entries()){
      const age=t-state.start-i*.28;
      m.visible=age>=0 && age<3.6;
      if(!m.visible)continue;
      const dart=T.MathUtils.smootherstep(age,.34,2.46);
      const x=state.x+i*.63-age*.19-dart*1.8;
      const z=centre(x)+state.sign*(2.51-5.2*dart+i*.17);
      const dive=Math.max(0,1-age*2,age-2.6);
      m.material.opacity=1-dive;
      const scale=1.24-i*.145;
      m.position.set(x,-Math.min(.18+dive*.37+i*.042,depth(x,z)-.11),z);
      m.rotation.set(.96*sin(14*age)*sin(dart*Math.PI),-heading(x)-state.sign*(.15+1.04*sin(dart*Math.PI))+.13*sin(age*19),0,'YXZ');
      m.scale.setScalar(scale);
    }
  }
  return {
    target,
    flush:()=>{state.next=time.value+.61;},
    sample:waves=>texture(target.texture,screenUV.add(waves.xy.mul(.46))).rgb,
    render(renderer,camera){
      const x=Math.floor(camera.position.x/span)*span;
      for(const [key,part] of parts)if(key<x-20||key>x+20){
        scene.remove(part);
        recycle(part);
        parts.delete(key);
      }
      for(let key=x-20;key<=x+20;key+=span)if(!parts.has(key)){
        const part=section(key,paint);
        scene.add(part);
        parts.set(key,part);
      }
      swim(time.value,camera);
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
    },
  };
}
