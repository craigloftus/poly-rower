import { V, offset, tau, mix } from './brush.js';
import { oak, plank, slate, teal, copper, lime, flint, iron, lamp,
  post, rail, quay, roof, house, garden, orchard as fruitTrees } from './joinery.js';

// The poles sit outside the carriage width. Both cars share a collector
// and follow the same straight track through the gap in the trees.
export function tram({b,part}){
  const railY=6.1;
  b.box(V(0,railY-.55,-9),3.63,.7,112,0x998473);
  for(const s of [-1,1]){
    b.box(V(0,railY-.36,-9+s*50),4,.42,16,slate);
    b.box(V(0,2,-9+s*53),4,7,18,flint);
    b.box(V(s*.72,railY-.1,-9),.15,.22,112,iron);
    b.box(V(s*1.79,railY-.28,-9),.14,.39,112,teal);
    for(let z=-64;z<47;z+=2.5){
      post(b,V(1.72*s,railY-.2,z),.88,.069,teal);
      b.box(V(s*1.72,railY+.64,z),.08,.087,2.51,plank);
    }
  }
  for(let z=-59;z<=42;z+=20){
    b.box(V(0,1.68,z),1.87,4.14,1.24,flint);
    for(const s of [-1,1])b.rod(V(0,2.4,z),V(0,5.45,z+s*3.18),.62,.45,flint,8);
    post(b,V(1.69,railY,z),5.39,.123,teal);
    b.rod(V(1.69,railY+4.82,z),V(-.66,railY+4.82,z),.067,.071,iron);
    b.rod(V(1.69,railY+4,z),V(.32,railY+4.82,z),.052,.049,iron);
  }
  b.box(V(0,railY+4.8,-9),.042,.042,112,iron);
  part(V(0,railY,0),w=>{
    for(const z of [-4.66,4.66]){
      w.box(V(0,.94,z),2.61,1.26,8.85,teal);
      w.box(V(0,2.07,z),2.63,1.48,8.83,lime);
      w.box(V(0,1.29,z),2.69,.24,8.9,copper);
      w.box(V(0,2.98,z),2.76,.37,9.02,copper);
      w.box(V(0,3.24,z),1.76,.18,7.98,slate);
      for(const s of [-1,1]){
        w.box(V(0,2.06,z+4.422*s),2.17,1.06,.064,iron);
        for(let i=-3;i<=3;i++){
          w.box(V(s*1.327,2.07,z+1.22*i),.059,1.08,.994,i===-3?teal:0x38525a);
          w.box(V(s*1.359,2.45,z+1.22*i),.037,.174,.942,0x89b6b3);
        }
        for(const k of [-1,1]){
          w.oval(V(s*.88,.91,z+4.45*k),.155,.147,.084,lamp);
          w.rod(V(0,.32,z+2.88*k),V(s*.89,.32,z+2.88*k),.323,.323,iron,9);
        }
      }
    }
    w.box(V(0,1.64,0),2.18,2.19,.56,iron);
    for(const s of [-1,1]){
      w.path([V(0,3.29,4),V(0,4.05,4+1.2*s),V(0,4.8,4)],[.067,.06,.063],iron);
    }
  },(m,t)=>m.position.z=-9+42*Math.sin(.155*t));
}

export function orchard({b,r,part}){
  fruitTrees(b,r,V(-14,.84,12),9);
  fruitTrees(b,r,V(-13,.49,6),5);
  house(b,r,V(9,.93,6),5.5,4.19,3.06,0xb97531,slate,true);
  for(let j=0;j<6;j++){
    const x=-8+j*2.34,z=2.33+r(-.42,.64);
    const body=[lime,teal,0xe3a73b][j%3];
    for(const d of [-1,1])post(b,V(x+.34*d,.1,z),.91,.09);
    for(let i=0;i<3;i++)b.box(V(x,1.04+i*.31,z),.91,.297,.92,i===1?lime:body);
    b.box(V(x,.962,z-.52),.88,.062,.24,oak);
    roof(b,V(x,1.8,z),1.09,1.14,.27,teal);
    part(V(x,1.4,z-.84),w=>{
      for(let k=0;k<13;k++)w.oval(V(r(-.58,.54),r(-.52,.54),r(-.41,.45)),.033,.021,.018,lamp);
    },(m,t)=>m.rotation.z=t*(1+j*.1));
  }
  rail(b,V(-13,.56,1.34),10,.67);
  rail(b,V(1,.56,1.34),11,.67);
  garden(b,r,V(-13,.31,.65),9);
  garden(b,r,V(2,.31,.65),10);
  quay(b,V(-1,.62,-.11),3,2.81);
}

export function sails({b,r,part}){
  // Smock mill on a masonry plinth. A geared shaft drives the lift pump.
  const axis=(y,z=3.8)=>V(0,y,z);
  b.rod(axis(0),axis(3),3.17,3,flint,10);
  b.rod(axis(3),axis(10.3),3,1.72,slate,10);
  b.oval(axis(10.33),2.18,1.62,2.24,teal,1);
  for(let i=0;i<20;i++){
    const pt=(j,h,d)=>V(d*Math.cos(j*tau/20),h,3.8+d*Math.sin(j*tau/20));
    post(b,pt(i,3.38,3.74),1.04,.093);
    b.rod(pt(i,4.34,3.74),pt(i+1,4.34,3.74),.071,.071,plank);
    b.quad(pt(i,3.38,3.8),pt(i+1,3.38,3.8),pt(i+1,3.38,2.66),pt(i,3.38,2.66),plank);
    if(i%2===0)b.rod(pt(i,2.12,2.78),pt(i,3.38,3.81),.084,.099,oak);
  }
  for(const y of [2,5.57,8.08])b.box(axis(y,y<3?.74:.13+.17*y),.82,1.24,.246,lamp);
  b.rod(axis(10.22),V(-5.07,10.22,3.8),.28,.21,oak);
  part(V(-4.92,10.22,3.8),w=>{
    w.oval(V(0,0,0),.61,.61,.39,copper,1);
    for(let j=0;j<4;j++){
      const a=j*tau/4;
      const pt=(x,y,z=0)=>V(x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z);
      w.rod(pt(0,0),pt(7.66,0),.186,.095,oak);
      w.quad(pt(2,.09),pt(7.6,.09),pt(7.6,1.35,.25),pt(2,.89,.18),lime);
      w.rod(pt(2,.9,.19),pt(7.63,1.35,.25),.048,.043,oak);
      for(let i=0;i<=12;i++){
        const x=2+.466*i;
        w.rod(pt(x,-.22,-.06),pt(x,.94+i*.04,.19+i*.005),.048,.043,plank);
      }
    }
  },(m,t)=>m.rotation.set(0,Math.PI/2,.56+t*.21,'YXZ'));
  house(b,r,V(7,.94,4),5.21,4.31,2.9,lime,copper,true);
  quay(b,V(6,.67,-.52),6,2.38);
  b.path([V(2,2.35,3),V(4,2.35,3),V(4,2.35,-2),V(4,-.25,-2)],[.25,.23,.23,.29],teal,9);
  for(let i=0;i<48;i++)b.oval(V(r(3.4,4.6),.045,r(-2.65,-1.94)),.17,.056,.11,0xc5efde,0,.95);
  garden(b,r,V(-10,.72,2),7);
}

// Cold frames and the tall winter garden share curved timber ribs.
// Alternate strips of blue glazing with open vents above the planting.
function glasshouse(b,r,p,len,h){
  const pt=(x,j)=>offset(p,x,h*Math.sin(j*Math.PI/10),h*.78*Math.cos(j*Math.PI/10));
  const n=Math.ceil(len/1.38);
  for(let i=0;i<=n;i++){
    const x=len*(i/n-.5),q=x+len/n;
    for(let j=0;j<10;j++){
      b.rod(pt(x,j),pt(x,j+1),.039*h,.028*h,teal);
      if(i===n)continue;
      b.rod(pt(x,j),pt(q,j),.023*h,.021*h,plank);
      if(j<7)b.quad(pt(x,j),pt(x,j+1),pt(q,j+1),pt(q,j),mix(0x55878e,0xc9ebd5,r(.09,.72)));
    }
    if(i<n)for(let j=0;j<6;j++){
      const base=offset(p,r(x,q),0,r(-.44,.42)*h);
      b.oval(base,.25*h,r(.26,.64)*h,.19*h,0x59843c,0,.27);
    }
  }
}

export function library({b,r}){
  for(const x of [-7,7]){
    const p=V(x,1.06,4.4);
    b.box(offset(p,0,-.64,0),8.63,1.36,6.27,flint);
    glasshouse(b,r,p,8.4,3.93);
    garden(b,r,V(x-4,.43,.72),8);
  }
  house(b,r,V(0,1.09,5),5.59,7.82,5.74,lime,teal,true);
  b.rod(V(0,4,6),V(0,9.63,6),1.55,1.5,0xb97146,12);
  b.oval(V(0,9.67,6),1.73,1.19,1.73,teal,1);
  quay(b,V(0,.82,-.37),6.34,3.24);
  for(const x of [-2.5,2.5])post(b,V(x,.81,-1.67),2.37);
  roof(b,V(0,3.14,-.44),5.9,3.24,.58,copper);
  for(const x of [-8,8])fruitTrees(b,r,V(x-2,.93,11),3);
}

export function rafts({b,r,part}){
  quay(b,V(0,.49,.05),24,1.68);
  for(let j=0;j<5;j++){
    const x=4.67*(j-2);
    for(const d of [-1,1])post(b,V(x+1.94*d,-.25,-6.33),1.57,.154,teal);
    part(V(x,0,-3.55),w=>{
      for(const d of [-1,1]){
        w.rod(V(d*1.51,0,-2.57),V(d*1.51,0,2.57),.275,.275,teal,10);
        w.oval(V(d*1.51,0,-2.57),.28,.27,.16,teal);
      }
      w.box(V(0,.27,0),4.08,.18,5.27,plank);
      w.box(V(0,.46,0),3.52,.29,4.8,oak);
      if(j%2)glasshouse(w,r,V(0,.62,.67),3.38,1.94);
      for(let i=0;i<52;i++){
        const q=V(r(-1.57,1.57),.62,r(-2.15,j%2?-.9:2.14));
        w.oval(q,.31,r(.16,.68),.27,mix(0x377353,0xb2c536,r()),0,.38);
        if(j===2)w.oval(offset(q,0,.23,-.18),.253,.218,.25,0xff9029);
      }
    },(m,t)=>{m.position.y=.04*Math.cos(t*1.38+j);m.rotation.x=.019*Math.sin(t+j);});
  }
  house(b,r,V(-6,.97,5),7.19,5.11,3,0xa57545,slate,true);
  fruitTrees(b,r,V(-1,.51,6),4);
}
