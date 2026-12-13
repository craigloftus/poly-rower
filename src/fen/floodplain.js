import { V, offset, along, radial, mix, dice } from './brush.js';
import { bank, eyot } from './river.js';
import { at } from './land.js';
import { crown } from './wood.js';

const bark=0x514438,sedge=0x90a13c;
function pollard(b,r,p){
  const q=offset(p,r(-.42,.42),r(2.46,3.8),r(-.49,.49));
  b.rod(p,q,.49,.38,bark,8);
  b.oval(q,.79,.68,.72,bark,1);
  for(let j=0;j<10;j++){
    const tip=radial(q,j*2.4,r(1.45,2.82),r(2.26,5.91));
    const elbow=along(q,tip,.45);
    elbow.y-=.44;
    b.path([radial(q,j*2.4,.36),elbow,tip],[.164,.08,.027],bark,5);
    const shade=mix(0x3c6945,0xa8b34b,r());
    b.oval(tip,1.21,1.57,1.07,shade,0,.36);
    for(let k=0;k<7;k++){
      const a=radial(tip,k*2.4,1,r(-.43,.7));
      b.tri(a,offset(a,.32,.12,-.29),offset(a,.49,r(-2.33,-.68),.21),shade,.88);
    }
  }
}

function cutBank(b,r,start){
  const top=x=>.13+Math.max(0,Math.sin(Math.PI*(x-1507)/50.34))**.72*
    (4.1+.59*Math.sin(.53*x)+.34*Math.cos(2.1*x));
  const face=(x,f)=>{
    const y=f*top(x);
    return V(x,y,bank(x,-1)-.81+.39*Math.sin(x*1.8)+.18*Math.cos(3*y-x*.38)+.11*y);
  };
  for(let i=0;i<74;i++){
    const x=1507+i*.68;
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
  const wet=lo>2700,s=wet?-1:1;
  const start=wet?2857:2557;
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
  if(start>630&&start<840){
    for(let j=0;j<8;j++){
      const x=r(start,start+30),z=bank(x,s)+s*r(29,49);
      b.oval(V(x,at(x,z,s),z),r(2,7),r(.9,3.6),4,mix(0x456233,0x8e9c3f,r()));
    }
    for(let i=0;i<3;i++){
      const x=r(start,start+30),z=bank(x,s)+s*r(4,19);
      pollard(b,r,V(x,at(x,z,s)-.16,z));
    }
  }
  if(s<0&&start<1558&&start+30>1507)cutBank(b,r,start);
  if(s>0&&start<2626&&start+30>2564)osiers(b,r,start);
  if(s<0&&start<2950&&start+30>2864)osiers(b,r,start);
  if(s>0&&start>3820&&start<4060){
    for(let j=0;j<11;j++){
      const x=r(start,start+30),z=r(31,94);
      b.oval(V(x,at(x,z,1),z),r(2,7),r(.9,3.4),r(2,5),mix(0x437146,sedge,r()));
    }
  }
  if(start>4520)reedPan(b,r,start,s);
}
