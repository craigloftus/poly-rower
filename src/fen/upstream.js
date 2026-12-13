import { V, offset, along, tau, mix } from './brush.js';
import { crown } from './wood.js';
import { oak, plank, slate, teal, copper, lime, flint, iron, lamp,
  post, rail, quay, chimney, roof, house, punt, garden, orchard } from './joinery.js';

// Water comes from the contour leat behind the mill. It drops through a gate
// onto the upstream buckets, then drains between two training walls.
export function mill({b,r,part}){
  house(b,r,V(4.68,1.01,3.69),6.97,6,5.24,0x975539,slate,true);
  chimney(b,V(6.82,6,4.32),3.46);
  house(b,r,V(10.74,.93,4.3),4.3,4.7,2.92,lime,teal);
  quay(b,V(6,.81,-.42),8,2.46);
  punt(b,V(8,0,-2.47),3.83,teal);
  garden(b,r,V(9.8,1.06,1.64),4.4);
  const moss=0x52743d;
  b.oval(V(-9,-1,13),15,6.74,7.74,moss,1);
  for(let j=0;j<22;j++)crown(b,r,V(r(-16,-4),r(1,3.8),r(5.5,9)),2.16,1.98,moss,false);
  const channel=[V(-17,5.92,11),V(-8,5.86,10),V(-1,5.81,9),V(-.77,5.73,3),V(-.77,5.66,-2.04)];
  for(let i=0;i<channel.length-1;i++){
    const p=channel[i],q=channel[i+1];
    const width=i<2?V(0,0,1.16):V(.76,0,0);
    const end=(u,d,y)=>offset(u,d*width.x,y,d*width.z);
    b.quad(end(p,-1,0),end(p,1,0),end(q,1,0),end(q,-1,0),0x78b8af);
    for(const s of [-1,1]){
      b.quad(end(p,s,.18),end(p,s,-.52),end(q,s,-.52),end(q,s,.18),oak);
      b.rod(end(p,s,.18),end(q,s,.18),.083,.083,plank);
      if(i>=2)post(b,end(p,s,-p.y),p.y+.32,.24);
    }
  }
  b.box(V(-.76,5.38,-.88),2,.23,.23,oak);
  for(const s of [-1,1])post(b,V(-.76+s*.9,0,-.88),6.71,.18);
  b.box(V(-.76,6.38,-.88),2.14,.57,.13,teal);
  b.box(V(-.76,6.82,-.88),2.35,.14,.32,plank);
  // Carry the axle into a low extension of the grinding floor.
  b.box(V(.33,1.66,2.16),2.59,3.86,3.81,flint);
  b.box(V(.31,3.64,2.16),2.84,.19,4.11,slate);
  const hub=V(0,2.55,-1.81);
  b.rod(offset(hub,0,0,-1.46),offset(hub,0,0,3.91),.216,.216,iron,12);
  b.box(V(0,.92,-3.12),.82,2.03,.69,flint);
  b.box(V(0,2.06,-3.12),.95,.31,.83,plank);
  for(const s of [-1,1])b.rod(V(0,2.53,-3.13),V(s*1.34,0,-3.13),.14,.17,oak);
  part(hub,w=>{
    const pt=(i,rad,z)=>V(rad*Math.cos(i*tau/32),rad*Math.sin(i*tau/32),z);
    for(let i=0;i<32;i++){
      for(const s of [-1,1]){
        const rim=s*.748;
        for(const radius of [2.29,1.997])w.rod(pt(i,radius,rim),pt(i+1,radius,rim),.106,.106,oak,7);
        if(i%2===0)w.rod(V(0,0,rim),pt(i,2.29,rim),.111,.072,copper,6);
        w.oval(pt(i,2.29,rim*1.126),.046,.047,.042,lime);
      }
      w.quad(pt(i,2.47,-.78),pt(i,2.47,.78),pt(i+.47,1.97,.78),pt(i+.47,1.97,-.78),i%2?plank:oak);
    }
  },(m,t)=>m.rotation.z=t*.36);
  spill(part,r,V(-.77,5.73,-2.04),1.5,1.13);
  for(let i=0;i<47;i++)b.oval(V(r(-1.4,2.82),.035,r(-2.61,-.97)),r(.086,.39),r(.03,.132),.166,0xbce4d4,0,.94);
  for(const z of [-.58,-3.39])b.box(V(2.29,.094,z),5.14,.36,.22,flint);
  rail(b,V(4,.82,-1.51),2.6);
}

function spill(part,r,p,height,width){
  const drop=i=>V((i-.5)*width,-height*(1-i*.05),-.29);
  part(p,f=>{
    f.quad(V(-width*.5,0,0),V(width*.5,0,0),drop(1),drop(0),0x6bb8bb);
    for(let j=0;j<18;j++){
      const u=r(0,1),q=V((u-.5)*width,0,-.044);
      f.tri(q,offset(q,.041,0,0),offset(drop(u),0,.05,-.04),0xe1ffea,.43);
    }
  },(m,t)=>m.scale.y=1+.044*Math.sin(t*7.4));
}

export function cottages({b,r}){
  for(const [x,z,w,height,tiles] of [[-8,5,5.66,3.36,slate],[0,7,7.41,4.95,0x9e4934],[8,4.86,6.4,3.2,teal]]){
    house(b,r,V(x,1.08,z),w,4.75,height,x===0?0xe0ad72:lime,tiles,x<0);
    chimney(b,V(x+w*.32,height+.87,z+.58),3);
    for(const d of [-1,1])garden(b,r,V(x+(d<0?-w*.52:1.01),.74,z-3.4),w*.36);
    b.box(V(x,.91,(z-2.7)*.5),1.12,.1,z-2.7,0xc2aa7c);
    for(let i=0;i<38;i++){
      const q=V(x-w*.5+r(-.04,.4),r(1.29,height+1),z-2.49);
      b.oval(q,.26,.33,.21,0x486a3c);
      b.oval(offset(q,0,0,-.176),.123,.139,.098,i%2?0xffad9b:0xe5675a);
    }
  }
  for(const x of [-11,-7,1,9])rail(b,V(x,.51,1.6),2.5,.77);
  const a=V(-5.1,3.28,1.33),q=V(-2.48,3.28,1.33);
  for(const p of [a,q])post(b,offset(p,0,-3,0),3.25,.088);
  b.rod(a,q,.014,.014,iron);
  for(let i=0;i<5;i++){
    const p=along(a,q,.052+i*.19);
    b.quad(p,offset(p,.399,0,0),offset(p,.48,-.831,.239),offset(p,.08,-.86,.239),[lime,teal,lamp,copper,lime][i],.91);
  }
  orchard(b,r,V(-13,.7,11),8);
  quay(b,V(-.37,.51,-.67),3.1,3.42);
  punt(b,V(.2,0,-3.14),4.56,copper);
}

export function ferry({b,r,part}){
  // A catamaran with a full-width PV canopy. Leave the main channel free.
  quay(b,V(0,.75,-.28),14,3.1);
  house(b,r,V(4,1,4),5.65,4.32,3.09,teal,slate,true);
  rail(b,V(-6,.78,-1.73),3.91);
  garden(b,r,V(-11,.68,1.7),6.56);
  for(let i=-5;i<=0;i+=5)post(b,V(i,0,-2.11),1.55,.21,teal);
  part(V(-2,0,-4.2),h=>{
    for(const s of [-1,1]){
      punt(h,V(0,0,s*1.26),7.49,teal);
      for(const x of [-2.51,0,2.51])post(h,V(x,.54,s*1.21),2.15,.106,copper);
      h.box(V(0,.82,s*.88),3.86,.156,.56,plank);
      rail(h,V(-2.65,.57,s*1.32),5.3);
    }
    h.box(V(0,.475,0),5.68,.16,3.1,lime);
    roof(h,V(0,2.6,0),6.57,3.72,.54,slate,true);
    h.box(V(2,.96,0),.57,1,.76,teal);
    h.oval(V(2,1.52,0),.21,.083,.21,iron);
  },(m,t)=>{m.position.y=.041*Math.sin(t*1.72);m.rotation.x=.021*Math.sin(t*1.46);});
}

export function heron({b,r}){
  for(let i=0;i<7;i++){
    const p=V(r(-9,9),0,r(1,5)), h=r(4,9);
    const fork=offset(p,r(-.8,.8),h*.65,0);
    b.rod(p,fork,.264,.146,0x68524b);
    for(const s of [-1,1]){
      const q=offset(p,s*r(.92,1.31),h+r(-.73,.34),r(-1,1));
      b.rod(fork,q,.15,.064,0x695448);
      for(let j=0;j<14;j++)b.rod(offset(q,r(-.85,.34),r(0,.32),r(-.58,.58)),offset(q,r(.44,.91),r(0,.36),r(-.57,.57)),.042,.036,oak,4);
      if(s>0)crown(b,r,offset(q,1,-1.12,.6),1.36,1.77,0x557542,false);
      else wader(b,offset(q,0,.22,0));
    }
  }
  for(const x of [-6,2,5])wader(b,V(x,0,-1.07));
  for(let i=0;i<364;i++){
    const p=V(r(-13,13),0,r(-.74,.52));
    b.tri(p,offset(p,.11,0,.05),offset(p,.18,r(.62,1.47),.18),mix(0x386352,0xd6b64f,r()),.69);
  }
}
function wader(b,p){
  const at=(x,y,z=0)=>offset(p,x,y,z);
  for(const d of [-1,1])b.rod(at(0,-.04,d*.06),at(.07,.54,d*.06),.015,.019,oak);
  b.oval(at(.09,.62),.37,.17,.16,0x819199,1);
  b.path([at(-.16,.63),at(-.31,.83),at(-.146,1.05),at(-.26,1.28)],[.108,.071,.057,.065],0xfff1d8);
  b.oval(at(-.32,1.29),.143,.087,.084,iron);
  b.rod(at(-.423,1.27),at(-.735,1.24),.052,.001,0xffac2d);
}

export function falls({b,r,part}){
  for(let i=0;i<52;i++){
    const x=r(-15,15),z=r(2,10);
    if(Math.abs(x+z*.44)<3.44)continue;
    const h=1.65+z*.68+.91*Math.cos(x*.48);
    const p=V(x,0,z);
    b.oval(p,2.25,h,2.61,mix(0x8b8873,0xe7d9ae,r()),1);
    crown(b,r,offset(p,0,h*.87,.64),1.82,1.56,0x416c43,false);
  }
  for(let j=0;j<4;j++){
    const q=V(-.824*j,1.4+j*1.45,.28+j*1.86);
    b.box(offset(q,0,-.87,1),3.77,1.63,2.28,0x837964);
    for(const s of [-1,1])for(let k=0;k<14;k++){
      const side=offset(q,s*r(1.53,2.1),r(-1.06,-.24),r(-.18,1.97));
      b.oval(side,r(.41,.87),r(.49,.86),.61,mix(0x766d55,0xd9c699,r()),1);
      if(k%3===0)b.oval(offset(side,0,.54,0),.54,.37,.67,0x698637);
    }
    b.box(offset(q,0,0,1),3.4,.095,2.16,0x59979b);
    spill(part,r,q,1.57,2.85-j*.37);
    for(let i=0;i<22;i++)b.oval(offset(q,r(-1.47,1.4),.05,r(.2,1.3)),.33,.117,.19,0xc7eddd,0,.77);
  }
  for(let j=0;j<48;j++){
    b.oval(V(r(-2.74,3.7),.042,r(-1.24,-.08)),.295,.105,.186,0xb6e1d9,0,.88);
  }
}
