import { V, offset, along, radial, mix, dice } from './brush.js';
import { bank, eyot, survey } from './river.js';
import { at } from './land.js';
import { crown, buttress } from './wood.js';

const bark=0x514438,sedge=0x90a13c;
function pollard(b,r,p,side){
  const size=r(.66,1.17);
  const q=offset(p,r(-.72,.72),r(2.15,3.11)*size,r(-.51,.46));
  const knuckle=offset(along(p,q,.43),.23,0,-side*.18);
  buttress(b,p,side,.46*size,bark);
  b.path([p,knuckle,q],[.59*size,.41*size,.48*size],bark,8);
  b.oval(q,.78*size,.57*size,.69*size,bark,1);
  const age=r(.37,1),reach=r(1.46,3.63)*size;
  for(let j=0;j<9;j++){
    const a=j*2.4+p.x;
    const tip=radial(q,a,reach*r(.46,1.17),age*r(2.23,5.71)*size);
    const elbow=along(q,tip,.48);
    elbow.y-=.47;
    b.path([radial(q,a,.26),elbow,tip],[.166*size,.09,.027],bark,5);
    const shade=mix(0x41654a,0xa8b34b,r());
    const radius=r(.65,1.14)*size;
    crown(b,r,tip,radius,radius*r(.84,1.41),shade,false);
    for(let k=0;k<5;k++){
      const root=radial(tip,k*2.4,radius*.77,r(-.43,.25));
      const middle=offset(root,.22,-.34,-.16);
      const end=offset(middle,.24,r(-1.44,-.2),.21);
      b.tri(root,middle,end,shade,.78);
      b.tri(root,offset(middle,-.18,0,.22),end,mix(shade,0x234849,.19),.78);
    }
  }
}

function cutBank(b,r,start){
  const origin=1507+start-survey(start);
  const top=x=>.13+Math.max(0,Math.sin(Math.PI*(x-origin)/50.34))**.72*
    (4.1+.59*Math.sin(.53*x)+.34*Math.cos(2.1*x));
  const face=(x,f)=>{
    const y=f*top(x);
    return V(x,y,bank(x,-1)-.81+.39*Math.sin(x*1.8)+.18*Math.cos(3*y-x*.38)+.11*y);
  };
  for(let i=0;i<74;i++){
    const x=origin+i*.68;
    if(x<start||x>=start+30)continue;
    for(const [lo,hi,c] of [[0,.25,0x90664c],[.25,.62,0xc18852],[.62,.9,0xd4a368],[.9,1,0x694f31]]){
      const edge=(x,f)=>face(x,f<.1||f===1?f:f+.07*Math.cos(x*2+f));
      const a=edge(x,lo),q=edge(x,hi),u=edge(x+.68,hi),v=edge(x+.68,lo);
      b.tri(a,q,u,mix(c,bark,r(0,.25)));
      b.tri(a,u,v,mix(c,0xffe1ad,r(.02,.2)));
    }
    const cap=face(x,1);
    b.oval(offset(cap,0,-.21,-2.61),1.1,.52,3.1,0x778637);
    b.oval(offset(cap,0,-top(x)*.58,-4.1),1.1,top(x)*.65,3.1,0x9a824c);
    if(i%6===0)crown(b,r,offset(cap,0,.35,-1),1.91,1.39,0x50763f,false);
    for(let j=0;j<6;j++){
      const p=offset(cap,r(-.29,.29),.14,.14);
      b.rod(p,offset(p,.25,r(-1.46,-.25),.18),.042,.011,j<4?bark:sedge,4);
      const rock=offset(face(x,0),r(-.36,.36),.16,r(.06,.86));
      b.oval(rock,r(.21,.96),r(.19,.96),.61,mix(0x856754,0xd6a575,r()),0);
    }
  }
}

function osiers(b,r,lo){
  const wet=survey(lo)>2700,s=wet?-1:1;
  const start=(wet?2857:2557)+lo-survey(lo);
  // A patchwork of last year's cut stools, this year's rods and the
  // uncut fringe on the outside of two islands.
  const a=Math.max(lo,start+7),end=Math.min(lo+30,start+(wet?93:69));
  for(let j=0;j<(end-a)*2;j++){
    const x=r(a,end),z=eyot(x,s)-s*r(.5,6.7);
    const p=V(x,.54,z);
    const cropped=(Math.floor((x-start)/9)%3===1);
    const h=cropped?.67:r(2.18,4.62);
    b.oval(p,.66,.59,.57,bark);
    for(let k=0;k<10;k++){
      const u=radial(p,k*2.4,r(.35,1.04),h*r(.73,1));
      b.rod(p,u,.043,.017,0xbb7e39,4,.54);
      if(!cropped)b.oval(u,.43,h*.22,.46,mix(0x637c35,0xc7ba47,r()),0,.67);
    }
  }
}

function reedPan(b,r,start,s){
  for(let j=0;j<38;j++){
    const x=r(start,start+30);
    const d=r(.52,17);
    if(Math.sin(x*.139+s)+Math.cos(x*.24+d*.73)<-.24)continue;
    const z=bank(x,s)+s*d;
    const h=r(1.01,2.21),p=V(x,at(x,z,s)-.19,z);
    const c=mix(0x617437,0xe4b75a,r(.33,.85));
    b.oval(p,1.32,h*.63,1.06,mix(0x586236,c,.55),0,.22);
    for(let k=0;k<25;k++){
      const base=radial(p,k*2.4,r(0,1.21),0);
      const tip=offset(base,r(.11,.52),r(.54,1.08)*h,r(-.11,.18));
      b.tri(base,offset(base,.135,0,.137),tip,c,.82);
      if(k%5===0)b.rod(tip,offset(tip,.103,.27,.04),.046,.008,0xe8c990,4,.86);
    }
  }
}

// Keep trees, exposed banks and reeds in the same 30 m window as the shore.
export function floodplain(b,start,s){
  const r=dice(start*981+s);
  const x0=survey(start);
  if(x0>630&&x0<840){
    for(let j=0;j<8;j++){
      const x=r(start,start+30),z=bank(x,s)+s*r(29,49);
      crown(b,r,V(x,at(x,z,s),z),r(2,5),r(.9,2.74),mix(0x456233,0x8e9c3f,r()),false);
    }
    // Scattered stools trace the wet hollows. Leave the raised grassland open.
    for(let i=0;i<4;i++){
      const x=start+(i+r(.13,.91))*7.5;
      if(Math.sin(x*.116+s)+Math.cos(x*.29-s)<-.29)continue;
      const z=bank(x,s)+s*(11+5*Math.sin(.12*x)+r(-2,4));
      pollard(b,r,V(x,at(x,z,s)-.16,z),s);
    }
  }
  if(s<0&&x0<1558&&x0+30>1507)cutBank(b,r,start);
  if(s>0&&x0<2626&&x0+30>2564)osiers(b,r,start);
  if(s<0&&x0<2950&&x0+30>2864)osiers(b,r,start);
  if(s>0&&x0>3750&&x0<4130){
    for(let j=0;j<36;j++){
      const x=r(start,start+30),z=r(24,105);
      if(Math.cos(x*.054+z*.17)+Math.sin(x*.13-z*.095)<-.29)continue;
      const h=r(1.2,4.8);
      crown(b,r,V(x,at(x,z,1)-.56,z),h*1.4,h,mix(0x375945,0x95a446,r()),false);
    }
  }
  if(x0>4520&&x0<5096)reedPan(b,r,start,s);
}
