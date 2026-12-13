import { V, offset, along, tau, mix } from './brush.js';
import { oak, plank, slate, teal, copper, lime, flint, iron, lamp,
  post, rail, quay, chimney, roof, house, garden, punt } from './joinery.js';

function bunting(b,p,q,n){
  const sag=f=>offset(along(p,q,f),0,-4*f*(1-f),0);
  for(let j=0;j<n;j++){
    const a=sag(j/n),d=sag((j+1)/n);
    b.rod(a,d,.014,.014,iron,4);
    b.tri(along(a,d,.14),along(a,d,.86),offset(along(a,d,.5),.24,-.48,.12),[lime,copper,teal,lamp][j%4],.86);
  }
}

export function kilns({b,r}){
  house(b,r,V(7.32,1.12,5),8.33,6.12,3.46,0x945041,slate,true);
  chimney(b,V(9,4,5),4.31);
  for(const [x,z,h] of [[-4,5,8],[-.5,9,10],[-9,7,6.7]]){
    const at=f=>V(x,h*f,z);
    const profile=[[0,2.18],[.29,2.28],[.46,1.96],[.72,.91],[1,.71],[1.03,.84]];
    for(let j=1;j<profile.length;j++){
      const [a,u]=profile[j-1],[d,v]=profile[j];
      b.rod(at(a),at(d),u,v,j%2?0xa34c2e:0xb26542,16);
      b.rod(at(d-.014),at(d+.008),v+.08,v+.06,iron,16);
    }
    b.box(V(x,1.27,z-2.22),1.26,1.49,.28,iron);
    b.oval(V(x,2.03,z-2.19),.64,.62,.19,iron,1);
    for(const s of [-1,1])post(b,V(x+s*.74,.34,z-2.27),1.61,.22,copper);
  }
  quay(b,V(2,.74,-.46),13,2.64);
  for(const x of [-1,4.08]){
    for(const s of [-1,1])post(b,V(x+2*s,.72,.28),2.22,.115);
    for(const y of [1.09,1.68,2.26]){
      b.box(V(x,y,.28),4.06,.09,.69,plank);
      for(let j=-3;j<=3;j++){
        const p=V(x+.53*j,y+.206,.26),c=[0x387c82,0xc9793b,lime,0xb0402a][Math.floor(r(0,4))];
        b.oval(p,.196,.207,.19,c,1);
        b.rod(offset(p,0,.09,0),offset(p,0,.268,0),.109,.138,c,9);
        b.oval(offset(p,0,.27,0),.116,.018,.11,iron);
      }
    }
  }
  punt(b,V(-1,0,-2.97),4.37,teal);
}

function visitor(b,p,h,c){
  for(const s of [-1,1]){
    b.rod(offset(p,.11*s,0,0),offset(p,.09*s,h*.51,0),.065,.102,slate);
    b.rod(offset(p,s*.16,h*.78,0),offset(p,s*.28,h*.52,-.086),.089,.059,c);
  }
  b.rod(offset(p,0,h*.42,0),offset(p,0,h*.81,0),.202,.191,c,7);
  b.oval(offset(p,0,h*.89,0),.139,.182,.15,0xc58a66);
  b.oval(offset(p,0,h*.965,.024),.165,.117,.168,oak);
}

export function market({b,r}){
  for(const [x,h,c] of [[-10,5.73,lime],[-4,4.89,0xc6804e],[2,6.18,teal],[8,5.49,lime]]){
    house(b,r,V(x,1.11,7.62),5.97,6,h,c,x<0?slate:copper,x===2);
    chimney(b,V(x+2,h+1,7.61),3.6);
  }
  quay(b,V(0,.84,-.38),26,4.22);
  for(let j=0;j<5;j++){
    const x=j*4.86-10,c=[teal,copper,0xda8c24,teal,copper][j];
    for(const s of [-1,1]){
      for(const z of [-.69,1.66])post(b,V(x+1.86*s,.84,z),2.33,.087);
    }
    for(let i=0;i<8;i++){
      const a=V(x-2.1+.525*i,3.09,-.97),d=offset(a,.525,0,0),colour=i%2?c:lime;
      b.quad(a,d,offset(d,0,.63,2.81),offset(a,0,.63,2.81),colour);
      b.oval(offset(a,.26,-.046,0),.281,.25,.05,colour,1,.18);
    }
    b.box(V(x,1.24,-.57),3.72,.81,.92,oak);
    for(let k=0;k<4;k++){
      const p=V(x-1.38+.91*k,1.68,-.56);
      b.box(p,.85,.17,.72,plank);
      for(let m=0;m<21;m++)b.oval(offset(p,r(-.33,.33),r(.11,.26),r(-.27,.27)),.11,.13,.11,[0xe05631,lamp,0x9ab737,0xee8738][k]);
    }
    visitor(b,V(x,.85,.35),1.74,c);
    visitor(b,V(x+r(-1,1),.85,-1.68),r(1.21,1.88),lime);
  }
  for(const x of [-12,0,12])post(b,V(x,.82,-2.3),4.74);
  for(const x of [-12,0])bunting(b,V(x,5.43,-2.3),V(x+12,5.43,-2.3),21);
  punt(b,V(-5,0,-3.35),4.7,copper);
  punt(b,V(6,0,-3.4),4.57,slate);
}

export function observatory({b,r,part}){
  const axis=y=>V(0,y,7.2);
  b.rod(axis(0),axis(4.36),5.7,5.51,flint,24);
  b.rod(axis(4.31),axis(4.64),5.94,5.94,teal,24);
  b.rod(axis(4.63),axis(7.28),4.77,4.77,lime,24);
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    b.box(V(4.74*Math.sin(a),5.95,7.2+4.74*Math.cos(a)),1.01,1.63,.12,i%4?teal:lamp,a);
  }
  // Split copper dome. Two movable shutters straddle the open slot.
  part(axis(7.26),w=>{
    const pt=(j,k)=>V(5*Math.sin(j)*Math.cos(k),5*Math.sin(k),-5*Math.cos(j)*Math.cos(k));
    for(let i=0;i<26;i++){
      const a=.21+i*(tau-.42)/26,d=.21+(i+1)*(tau-.42)/26;
      for(let j=0;j<8;j++){
        const lo=j*tau/32,hi=(j+1)*tau/32;
        w.quad(pt(a,lo),pt(a,hi),pt(d,hi),pt(d,lo),mix(teal,0x7eb3a2,(i%3)*.13+j*.055));
        if(i%2===0)w.rod(pt(a,lo),pt(a,hi),.056,.056,copper);
      }
    }
    const barrel=f=>V(0,.41*f,-.91*f);
    w.rod(barrel(0),barrel(7.4),.83,.76,slate,12);
    for(const f of [5,6.8,7.32])w.rod(barrel(f),barrel(f+.22),.84,.84,copper,12);
    w.oval(barrel(7.47),.76,.73,.35,iron,1);
  },(m,t)=>m.rotation.y=.77+.37*Math.sin(.138*t));
  house(b,r,V(8.5,1.12,5),5.1,4.55,3.03,0xc28955,teal,true);
  for(let j=0;j<19;j++)b.box(V(5.3-j*.29,.83+j*.2,1.01),.33,.24,1.64,flint);
  b.rod(V(5.35,1.88,.23),V(0,5.5,.23),.076,.073,oak);
  for(let i=0;i<19;i+=3)post(b,V(5.3-i*.29,.87+i*.2,.24),1.03,.096);
  quay(b,V(6,.74,-.71),5,2.66);
}

// Construct the intrados and the masonry above it from the same arc.
// The two flood arches open into the meadows behind the abutments.
export function arches({b,r}){
  const deck=6.31;
  for(const [z,radius,rise] of [[-9.6,9.42,4.6],[-26,5.67,3.87],[6.8,5.67,3.87]]){
    const pt=(x,j,d=0)=>V(x,1.08+(rise+d)*Math.sin(j*Math.PI/25),z+(radius+d)*Math.cos(j*Math.PI/25));
    for(let i=0;i<25;i++){
      b.quad(pt(-2,i),pt(2,i),pt(2,i+1),pt(-2,i+1),0x564947);
      for(const s of [-1,1]){
        const a=pt(2*s,i),q=pt(2*s,i+1);
        b.quad(a,q,V(q.x,deck,q.z),V(a.x,deck,a.z),0x987862);
        const w=i===12?.59:.43;
        b.quad(pt(s*2.031,i),pt(s*2.031,i+1),pt(s*2.031,i+1,w),pt(s*2.031,i,w),mix(0xaa8d71,0xead4aa,r()));
      }
    }
  }
  for(const z of [-19.58,.38]){
    b.box(V(0,2.91,z),4.1,6.8,1.34,flint);
    for(const s of [-1,1])b.rod(V(s*2,-.48,z),V(s*2,2.47,z),.93,.56,flint,7);
  }
  b.box(V(0,deck,-9.6),4.26,.25,46,0xd9b388);
  for(const s of [-1,1]){
    b.box(V(0,2.87,-9.6+s*27),4.26,6.93,10,flint);
    for(let j=0;j<9;j++)b.box(V(0,2.82-j*.36,-9.6+s*(32+j*1.32)),4.25,6.59-j*.5,1.64,flint);
    b.box(V(s*1.91,deck+.48,-9.6),.39,.86,64,0x976751);
    b.box(V(s*1.91,deck+.99,-9.6),.5,.17,64,0xcba478);
    for(const z of [-31.7,-19.58,.38,12.6]){
      post(b,V(s*1.9,deck,z),2.19,.14,teal);
      b.oval(V(s*1.9,deck+2.27,z),.24,.362,.24,lamp);
      b.rod(V(s*1.9,deck+2.52,z),V(s*1.9,deck+2.87,z),.36,.02,teal,7);
      for(let i=0;i<56;i++){
        const d=r(-1.98,1.98);
        b.oval(V(s*2.19,deck+r(-2.61+Math.abs(d),.94),z+d),.32,.53,.31,mix(0x29563e,0x759b37,r()),0,.46);
      }
    }
  }
  visitor(b,V(-1.31,deck+.13,-6.7),1.78,copper);
}

export function boats({b,r}){
  const deck=.77;
  quay(b,V(0,deck,-.63),23,3.41);
  house(b,r,V(8,1.06,5),5.85,5,4.84,teal,copper,true);
  // Open framing, deep enough to bring a scull right inside.
  roof(b,V(-2,5.5,5.17),13.54,9.88,3.14,slate,true);
  b.box(V(-2,3,9.68),12.9,5.51,.33,oak);
  b.box(V(-2,.53,5),12.9,.57,9.45,plank);
  for(const x of [-8.4,-2,4.4]){
    for(const z of [.67,5,9.5])post(b,V(x,.6,z),5.03,.243,teal);
    for(const s of [-1,1])b.rod(V(x,5.47,5+s*4.57),V(x,8.54,5.17),.147,.153,plank);
    b.box(V(x,5.46,5),.24,.21,9.58,oak);
  }
  for(const x of [-7,2.9]){
    post(b,V(x,.76,2.7),3.86,.168);
    for(let j=0;j<3;j++)b.box(V(x,1.32+j*1.21,2.06),.18,.127,1.72,plank);
  }
  for(let j=0;j<3;j++){
    const p=V(-2,1.39+j*1.21,1.88),c=[lime,copper,lamp][j];
    for(const s of [-1,1]){
      const tip=offset(p,s*6,.22,0);
      b.rod(p,tip,.346,.04,c,9);
      b.rod(offset(p,0,.32,0),tip,.051,.023,oak);
    }
  }
  post(b,V(-8.4,.77,-1.85),5.67,.235,teal);
  b.rod(V(-8.4,6.11,-1.85),V(-3,6.11,-3.78),.167,.167,plank);
  b.rod(V(-8.4,4.08,-1.85),V(-5.7,6.11,-2.81),.106,.108,oak);
  b.rod(V(-3,6.11,-3.78),V(-3,2.28,-3.78),.039,.039,iron);
  for(const x of [-4.6,-1.4])b.rod(V(-3,2.28,-3.78),V(x,.24,-3.78),.024,.024,iron);
  punt(b,V(-3,.08,-3.78),5.71,teal);
  visitor(b,V(1,.78,-1.84),1.74,copper);
  garden(b,r,V(5,.59,1.76),6.4);
}

export function regatta({b,r}){
  house(b,r,V(1,1.46,10.6),15.36,7,5.33,lime,teal,true);
  quay(b,V(1,.63,-.6),24,2.6);
  for(let j=0;j<6;j++){
    const y=1.04+.46*j,z=1.47+j*.93;
    b.box(V(1,y-.94,z),19,1.88,.96,j%2?oak:plank);
    for(let k=-9;k<=10;k++){
      if(k===0||k===1||r()<.31)continue;
      visitor(b,V(k+r(-.18,.18),y,z),r(1.16,1.82),[lime,copper,teal,lamp,slate][Math.floor(r(0,5))]);
    }
  }
  rail(b,V(-8.61,1.04,.94),8.29);
  rail(b,V(1.92,1.04,.94),8.29);
  for(const x of [-9,0,10]){
    post(b,V(x,.87,1.12),6.47,.151,lime);
    b.tri(V(x,7.22,1.12),V(x,6.05,1.12),V(x+2.43,6.98,1.7),copper,1);
  }
  // The line is at the true 5 km mark. A second string of pennants leads
  // into the recovery reach, still visible beyond the bow after finishing.
  for(const x of [9.65,28]){
    for(const z of [-22,-6]){
      post(b,V(x,-.55,z),7.47,.186,teal);
      b.rod(V(x,-.11,z),V(x,.76,z),.78,.38,copper,9);
      b.oval(V(x,6.91,z),.212,.25,.21,lamp);
    }
    bunting(b,V(x,6.76,-22),V(x,6.76,-6),27);
  }
  for(let x=-24;x<=29;x+=3.8){
    for(const z of [-19.5,-8])b.oval(V(x,.047,z),.214,.193,.21,copper,1,.25);
  }
}
