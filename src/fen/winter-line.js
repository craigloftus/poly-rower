// The last dry route across the floodplain. The deck, the old goods platform
// and the thresholds of the houses all share a single level.
import {V,offset,along,mix,tau} from './brush.js';
import { bank } from './river.js';
import {track,at} from './land.js';
import {crown} from './wood.js';

const brick=0x92503c,soot=0x423539,oak=0x704332,deal=0xc28951,
  oxide=0xc44d26,enamel=0x265253,honey=0xf4cc86,chalk=0xeddbb5;
const datum=8.4;
function beam(b,a,d,w,c){
  b.rod(a,d,w,w,c,6);
}
function edging(b,a,d){
  const n=Math.ceil(a.distanceTo(d)/1.72);
  for(let i=0;i<=n;i++){
    const q=along(a,d,i/n);
    beam(b,q,offset(q,0,1.04,0),.054,enamel);
  }
  for(const y of [.46,1])beam(b,offset(a,0,y,0),offset(d,0,y,0),.055,y===1?deal:enamel);
}

export function crossing(b,r){
  // The iron span replaced the one bay that was too narrow for the river
  // to braid. Floodwater can still pass through the brick land arches.
  slope(b,r,1780,1870,-1);
  slope(b,r,1790,1904,1);
  const p=(z,x,y)=>V(track(z)+x,y,z);
  for(const s of [-1,1]){
    const end=19+s*12;
    for(let j=0;j<(s>0?3:5);j++){
      const z=end+s*j*9;
      const a=p(z,0,-.41),d=p(z,0,7.97);
      b.rod(a,d,j?1.37:2.19,j?1.11:1.81,brick,9);
      for(const y of [.6,1.34,3.47,7.73]){
        b.rod(p(z,0,y),p(z,0,y+.24),j?1.42:2.21,j?1.41:2.19,y<2?soot:0xb07050,9);
      }
      const q=(f,k,h=0)=>p(z+s*9*f,1.89*k,2.41+(4.3+h)*Math.sin(f*Math.PI)**.65);
      for(let i=0;i<16;i++){
        const l=i/16,u=(i+1)/16;
        b.quad(q(l,1),q(l,-1),q(u,-1),q(u,1),soot);
        for(const k of [-1,1]){
          const edge=f=>p(z+s*9*f,k*1.89,8.23);
          b.quad(q(l,k),q(u,k),edge(u),edge(l),mix(brick,soot,r(.01,.24)));
          b.quad(q(l,k*1.009),q(u,k*1.009),q(u,k*1.009,.41),q(l,k*1.009,.41),i%2?0xb4704c:0xc98659);
        }
      }
      // West faces hold seam lines, lime runs and a darker zone where
      // the last flood stood. Keep the fern colonies out of the fast flow.
      for(const k of [-1,1]){
        for(let n=0;n<18;n++){
          const f=r(.04,.96),h=r(.19,.72);
          const a=q(f,k*1.013,.45);
          const top=p(z+s*9*f,1.92*k,8.06);
          const v=along(a,top,h);
          if(n%3)b.rod(v,offset(v,.19*s,.013,.31*s),.034,.036,0xbf7655,4);
          else b.rod(v,offset(v,0,-.54,0),.095,.02,0xa96a4a,4);
        }
      }
      if(!j){
        const a=p(z,-.48,.24);
        b.rod(offset(a,-1.62,0,0),offset(a,-1.32,1.84,0),1.22,.9,0x645345,7);
        b.oval(offset(a,-1.34,1.87,0),1.03,.39,1.01,0x85735d);
        for(let m=0;m<11;m++){
          const u=p(z,-2.22,2.61+.39*m);
          b.box(u,.18,.39,.46,m%2?chalk:oxide);
          b.box(offset(u,-.108,.11,-.086),.024,.047,.23,soot);
        }
      }
      for(let i=0;i<22;i++){
        const h=r(j?2.1:5.06,7.8);
        b.oval(p(z+r(-.96,.96),j?-1.95:-2.24,h),.43,.79,.64,mix(0x274b37,0x71943d,r()),0,.33);
      }
    }
    const q=(z,y)=>p(z,s*2.13,y);
    edging(b,q(-38,datum),q(52,datum));
    for(const y of [datum-.74,datum-.21,datum])beam(b,q(-38,y),q(52,y),.152,y===datum?oak:enamel);
    const bow=f=>q(7+24*f,8.06+5.63*Math.sin(f*Math.PI)**.82);
    for(let j=0;j<18;j++){
      const f=j/18,l=(j+1)/18;
      beam(b,bow(f),bow(l),.183,oxide);
      beam(b,q(7+24*f,8.08),bow(f),.052,soot);
      if(j>0&&j<17)beam(b,q(7+24*f,8.08),bow(l),.039,oxide);
      if(j%3===0){
        b.oval(bow(f),.219,.229,.244,0xe9ac6c);
        if(j>3&&j<15)beam(b,bow(f),offset(bow(f),-4.26*s,0,0),.107,enamel);
      }
    }
    for(const z of [7,31]){
      b.rod(p(z,s*1.73,7.68),p(z,s*1.73,9.45),.46,.346,enamel,8);
      b.oval(p(z,s*1.73,9.58),.31,.36,.31,honey);
    }
  }
  for(let z=-38;z<52;z++){
    b.quad(p(z,-2.2,datum),p(z,2.2,datum),p(z+1,2.2,datum),p(z+1,-2.2,datum),z%3?deal:oak);
    beam(b,p(z,-2.26,8.06),p(z,2.26,8.06),.177,soot);
  }
  // The two old water mains now carry hot water across to the south bank.
  for(const y of [7.35,7.03])beam(b,p(-38,-1.7,y),p(52,-1.7,y),.14,oxide);
}

// A train shed cut into narrow inhabited bays. The original arched ribs
// remain exposed in front of the glazed end walls and carry the outer skin.
function bay(b,r,x,z,y,w,len,h,skin){
  const p=(i,j,k=0)=>V(x+i,y+j,z+k);
  const frame=(j,k,extra=0)=>p((w*.5+extra)*Math.cos(j*Math.PI/12),
    h+(w*.37+extra)*Math.sin(j*Math.PI/12),k);
  const wall=mix(0x975134,0xe5b978,r(.06,.91));
  b.box(p(0,h/2,len/2),w,h,len,wall);
  b.box(p(0,-.43,len/2),w+.26,.93,len+.27,brick);
  for(let j=0;j<12;j++){
    const arc=(i,k)=>frame(i,k,.19);
    b.quad(arc(j,-1.07),arc(j+1,-1.07),arc(j+1,len+.39),arc(j,len+.39),mix(skin,soot,Math.abs(5-j)*.071));
    for(const k of [0,len])b.tri(p(0,h,k),frame(j,k,.18),frame(j+1,k,.18),k===0?0x497375:wall);
    for(const k of [-1.08,-.08,2.4,5.1,len+.36]){
      beam(b,arc(j,k),arc(j+1,k),k<0?.094:.051,k<0?deal:enamel);
    }
    if(j>0)beam(b,p(w*.5*Math.cos(j*Math.PI/12),h,-.036),frame(j,-.036),.044,deal);
  }
  for(const s of [-1,1]){
    for(let j=0;j<9;j++)b.box(p(w*.5*s,h*.5,j+.33),.14,h,.088,oak);
    for(const d of [1.86,4.96,7.09]){
      b.box(p((w*.5+.08)*s,1.75,d),.16,1.94,1.48,oak);
      b.box(p((w*.5+.17)*s,1.75,d),.083,1.67,1.19,d<4?honey:enamel);
      b.box(p((w*.5+.22)*s,1.75,d),.094,1.73,.068,deal);
      b.box(p((w*.5+.22)*s,2,d),.089,.079,1.22,deal);
    }
  }
  // Some lightwells are louvred against the sun. Others are open.
  const shade=r();
  if(shade>.27){
    for(let j=1;j<=5;j++){
      const y=h+.38*j;
      const width=w*Math.sqrt(Math.max(.01,1-((y-h)/(w*.37))**2));
      b.box(p(0,y,-.23),width,shade<.63?.119:.286,.36,shade<.63?deal:oxide);
    }
  }
  if(r()<.37){
    for(let j=0;j<11;j++){
      const q=p(-w*.47,r(h-2,h+.32),-1.11);
      b.oval(q,r(.27,.58),.78,.44,mix(0x385432,0x91a546,r()),0,.43);
    }
  }
  const levels=h>5?2:1;
  for(let floor=0;floor<levels;floor++){
    const base=floor*h/levels;
    const c=r()<.48?oxide:enamel;
    for(let j=0;j<5;j++){
      const u=w*(j-2)*.174;
      b.box(p(u,base+1.36,-.034),w*.16,2.34,.11,soot);
      b.box(p(u,base+1.5,-.106),w*.133,1.84,.052,r()<.41?honey:0x548189);
      b.box(p(u,base+2.04,-.149),w*.157,.079,.061,deal);
      if(j===0||j===4){
        b.box(p(u,base+1.34,-.199),w*.151,2.28,.13,c);
        for(let k=0;k<8;k++)b.box(p(u,base+.47+k*.23,-.29),w*.146,.057,.117,oak);
      }
    }
    b.box(p(0,base,-.81),w+.36,.23,2.08,oak);
    if(floor)edging(b,p(-w*.5,base,-1.79),p(w*.5,base,-1.79));
    for(let j=0;j<4;j++){
      const u=r(-w*.4,w*.4),a=p(u,base+.19,-1.65);
      b.box(a,.89,.33,.46,brick);
      crown(b,r,offset(a,0,.34,0),.49,.41,0x657636,false);
      for(let k=0;k<6;k++)b.oval(offset(a,r(-.41,.41),r(.16,.56),-.37),.086,.11,.087,k%2?honey:oxide);
    }
  }
  for(const s of [-1,1]){
    beam(b,p(s*w*.5,0,-1),p(s*w*.5,h,-1),.135,deal);
    beam(b,p(s*w*.5,h,-1.07),p(s*w*.5,h,len),.12,enamel);
    b.rod(p(s*w*.3,h,len*.68),p(s*w*.3,h+w*.38,len*.68),.17,.17,soot,7);
    b.oval(p(s*w*.3,h+w*.38,len*.68),.31,.22,.29,oxide);
  }
  // Thin-film strips stop short of the gutters and ridge vents.
  for(let j=7;j<10;j++)for(let k=0;k<6;k++){
    const a=k*len/6,d=a+len/6-.11;
    b.quad(frame(j,a,.236),frame(j+.93,a,.236),frame(j+.93,d,.236),frame(j,d,.236),k%3?0x385573:0x588398);
  }
}

export function neighbourhood(b,r){
  // Built in two courts either side of the turning off the winter line.
  // A continuous porch ties the houses to the goods platform.
  slope(b,r,1904,2000,1);
  b.box(V(1933,6.87,51),101,2.86,6.2,brick);
  b.box(V(1933,8.32,51),102,.24,6.76,deal);
  for(let x=1884;x<1984;x+=4){
    const p=V(x,at(x,47.69,1)-.53,47.69);
    beam(b,p,V(x,8.3,47.69),.27,soot);
    b.box(V(x+2,7.75,47.76),3.57,.87,.18,oak);
    if(x<1896||x>1904)edging(b,V(x,8.48,47.83),V(x+4,8.48,47.83));
  }
  const roofs=[0x55857a,0xae4930,0x85543e,0x42605d];
  for(const [x,z,count] of [[1893,54,4],[1937,54,6],[1910,73,7]]){
    for(let j=0;j<count;j++){
      const u=x+j*7.68;
      bay(b,r,u,z,z===54?8.51:at(u,z,1)+.27,7.13,9.1,r()<.35?3.52:5.89,roofs[Math.floor(r(0,4))]);
    }
  }
  // A row of shared washing lines in the gap beside the tank.
  for(const z of [52,56]){
    for(const x of [1921,1932])beam(b,V(x,7,z),V(x,11.21,z),.082,oak);
    beam(b,V(1921,11.13,z),V(1932,11.13,z),.021,soot);
    for(let i=0;i<8;i++){
      const q=V(1921.26+i*1.28,11.1,z),h=r(.76,1.64);
      b.quad(q,offset(q,1.13,0,0),offset(q,1.19,-h,-.38),offset(q,.15,-h,-.39),[chalk,oxide,0x90b6bd,honey][i%4],.97);
    }
  }
  // The old water tank is now the hot store. Laced legs expose the pipes
  // that drop down through the middle of the tower to the deck.
  const p=(x,y,z)=>V(1925+x,8+y,59+z);
  for(let j=0;j<8;j++){
    const point=(i,h,d)=>p(d*Math.cos(i*tau/8),h,d*Math.sin(i*tau/8));
    beam(b,point(j,-1,3.48),point(j,12,2.65),.21,soot);
    for(let i=0;i<3;i++)beam(b,point(j,i*4,3.26),point(j+1,i*4+4,2.83),.098,oxide);
  }
  for(const d of [-1,1])beam(b,p(d,0,0),p(d,12,0),.36,oxide);
  b.rod(p(0,11,0),p(0,17,0),4.31,4.31,enamel,24);
  for(const y of [11,12,15.7,16.7])b.rod(p(0,y,0),p(0,y+.22,0),4.42,4.42,y<15?oxide:chalk,24);
  b.rod(p(0,17,0),p(0,18.71,0),4.66,.48,oxide,24);
  // Strips follow the slope. Each household cultivates the ground below its bay.
  for(let x=1894;x<1983;x+=4){
    const end=Math.max(32,48-(x-1890)*.43);
    for(let z=end;z<47;z+=1.2){
      const a=V(x,at(x,z,1),z);
      b.oval(a,1.76,r(.48,1.16),1.17,mix(0x406137,0xb4be49,r()));
      b.box(offset(a,0,-.29,-.58),3.79,.85,.14,oak);
    }
    if(x%12===2){
      const q=V(x,at(x,end-2,1),end-2);
      beam(b,q,offset(q,0,3.2,0),.17,oak);
      crown(b,r,offset(q,0,3.39,0),2.1,1.86,0x638736,true);
    }
  }
}

// Below the old rail level the terraces break into scrub, retaining
// courses of stone and the occasional small tree rooted in a joint.
function slope(b,r,x0,x1,s){
  for(let j=0;j<(x1-x0)*2;j++){
    const x=r(x0,x1),z=bank(x,s)+s*r(2,38);
    if(Math.abs(x-track(z))<4 || s>0&&z>45)continue;
    const q=V(x,at(x,z,s)-.31,z);
    const seam=Math.sin(x*.16+z*.31)+.61*Math.cos(z*.56-x*.042);
    if(seam>.63){
      const size=r(.7,2.14);
      b.oval(q,size,r(.71,1.43),size*.69,mix(0x68695d,0xb6a176,r()),1);
      crown(b,r,offset(q,.11,1,.25),size,1.07,mix(0x416534,0x95a54a,r()),false);
    }else if(seam<-.1){
      for(let i=0;i<9;i++){
        const a=offset(q,r(-.8,.8),.11,r(-.81,.8));
        const tip=offset(a,.17,r(.49,1.09),.27);
        b.tri(a,offset(a,.17,.03,-.06),tip,mix(0x63833f,0xd8b948,r()),.52);
        if(j%5===0)b.oval(tip,.094,.126,.092,j%2?0xecc467:0xc97469);
      }
    }
  }
  for(let j=0;j<18;j++){
    const x=r(x0,x1),z=bank(x,s)+s*r(8,23);
    if(Math.abs(x-track(z))<7||s>0&&z>39)continue;
    const q=V(x,at(x,z,s)-.41,z),h=r(3.1,6.9);
    for(let k=0;k<4;k++){
      const a=offset(q,r(-1.86,1.86),h*r(.71,1.1),r(-1.65,1.65));
      b.rod(q,a,.17,.055,oak);
      crown(b,r,a,1.94,1.64,mix(0x2c5441,0x8f9b3f,r()),false);
    }
  }
}
