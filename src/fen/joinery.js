// Common materials and construction details for the valley settlements.
// Local x runs along the quay, +z goes inland, y=0 is the waterline.
import { V, offset, mix, tau, radial } from './brush.js';
import { crown } from './wood.js';

export const oak=0x78442c, plank=0xb68049, slate=0x394551, teal=0x1f5759, copper=0xbb552d;
export const lime=0xf1d6a0, flint=0x84746b, iron=0x2d303b, lamp=0xffcb74;
export function post(b,p,h,w=.14,c=oak){
  b.box(offset(p,0,h/2,0),w,h,w,c);
}

export function rail(b,p,len,height=.91){
  const steps=Math.ceil(len/1.65);
  for(let i=0;i<=steps;i++)post(b,offset(p,len*i/steps,0,0),height+.08,.103);
  for(const y of [height,.49*height])b.box(offset(p,len/2,y,0),len,.076,.086,plank);
}

export function quay(b,p,len,width){
  const steps=Math.ceil(len*4);
  for(let i=0;i<steps;i++){
    b.box(offset(p,len*((i+.5)/steps-.5),-.07,0),len/steps-.009,.14,width,i%3?plank:0xa2754c);
  }
  for(const s of [-1,1]){
    const z=s*(width*.5-.17);
    b.box(offset(p,0,-.21,z),len,.21,.17,oak);
    const n=Math.ceil(len/2);
    for(let i=0;i<=n;i++){
      const q=offset(p,(len-.34)*(i/n-.5),0,z);
      b.rod(V(q.x,-.26,q.z),offset(q,0,.163,0),.124,.11,oak,7);
      b.oval(offset(q,0,.16,0),.13,.046,.125,iron);
    }
  }
}

export function chimney(b,p,h){
  b.box(offset(p,0,h*.5,0),.69,h,.63,0x984b34);
  b.box(offset(p,0,h,0),.79,.21,.75,copper);
  for(const d of [-1,1]){
    b.rod(offset(p,d*.17,0,0),offset(p,d*.17,.58,0),.152,.119,copper,8);
    b.oval(offset(p,d*.17,.57,0),.12,.036,.12,iron);
  }
}

export function windowBay(b,p,w,h,c,shutters=false){
  b.box(p,w+.14,h+.15,.12,oak);
  b.box(offset(p,0,0,-.075),w,h,.053,c);
  b.box(offset(p,0,0,-.121),.057,h,.059,plank);
  b.box(offset(p,0,h*.18,-.119),w,.057,.063,plank);
  b.box(offset(p,0,-h*.5,-.13),w+.28,.082,.32,lime);
  if(shutters)for(const s of [-1,1]){
    b.box(offset(p,s*(w*.5+.25),0,0),.36,h,.087,teal);
    for(const y of [-.32,.32])b.box(offset(p,s*(w*.5+.25),y*h,-.064),.37,.067,.091,iron);
  }
}

export function roof(b,p,w,d,rise,colour,panels=false){
  const point=(x,s,f,h=0)=>offset(p,x,rise*(1-f)+h,s*f*d/2);
  for(const s of [-1,1]){
    const q=(x,f,y=0)=>point(x,s,f,y);
    b.quad(q(-w/2,0),q(w/2,0),q(w/2,1),q(-w/2,1),colour);
    b.box(q(0,1),w,.14,.157,oak);
    for(const end of [-1,1]){
      b.rod(q(end*w/2,0),q(end*w/2,1),.103,.087,plank);
    }
    if(panels && s<0){
      const n=Math.floor(w/1.16);
      for(let i=0;i<n;i++)for(let j=0;j<3;j++){
        const a=(i-n/2)*1.045,f=.08+j*.27;
        b.quad(q(a,f,.046),q(a+1,f,.046),q(a+1,f+.245,.046),q(a,f+.245,.046),i%3?0x42678c:0x56819b);
      }
    }else{
      for(let j=1;j<=9;j++)b.box(q(0,j/10,.022),w,.047,.052,mix(colour,oak,.36));
    }
  }
  b.box(offset(p,0,rise,0),w+.12,.15,.16,copper);
}

export function house(b,r,p,w,d,h,colour,tiles,panels=false){
  const rise=d*.386;
  b.box(offset(p,0,-.56,0),w+.23,1.32,d+.22,flint);
  b.box(offset(p,0,h/2,0),w,h,d,colour);
  for(const s of [-1,1]){
    const gable=offset(p,s*w/2,h,0);
    b.tri(offset(gable,0,-.03,-d/2),offset(gable,0,rise,0),offset(gable,0,-.03,d/2),colour);
    for(const sign of [-1,1]){
      post(b,offset(p,s*w/2,0,sign*d/2),h,.17);
      const q=offset(p,s*(w/2+.01),1.53,sign*d*.244);
      b.box(q,.15,1.31,1.12,oak);
      b.box(offset(q,.084*s,0,0),.046,1.16,.92,sign>0?0x528188:lamp);
      b.box(offset(q,.12*s,0,0),.036,1.21,.053,plank);
    }
  }
  roof(b,offset(p,0,h-.13,0),w+.85,d+.92,rise+.23,tiles,panels);
  const front=(x,y,z=0)=>offset(p,x,y,z-d/2-.06);
  b.box(front(0,1.036),1.24,2.09,.126,oak);
  b.box(front(0,1,-.063),1.016,2,.09,teal);
  b.box(front(0,1.54,-.12),.61,.49,.071,lamp);
  b.box(front(0,2.16,-.14),1.68,.14,.85,tiles);
  for(let j=0;j<4;j++)b.box(front(0,-.12-j*.145,-.18-j*.26),1.45,.18,.31,flint);
  const levels=h>4?2:1;
  for(let j=0;j<levels;j++){
    for(const s of [-1,1]){
      const q=front(s*w*.302,1.46+j*2.41);
      windowBay(b,q,w*.14,1.2,r()<.52?lamp:0x54828b,w>6);
    }
    if(j)b.box(front(0,2.63),w,.18,.18,oak);
  }
}

export function punt(b,p,length,colour){
  const w=length*.164;
  for(const s of [-1,1]){
    const lip=offset(p,0,.29,w*s);
    for(const k of [-1,1]){
      const tip=offset(p,length*k*.5,.47,0);
      b.quad(lip,tip,offset(tip,-k*.26,-.51,0),offset(lip,0,-.39,-s*.19),colour);
      b.rod(lip,tip,.041,.041,plank);
    }
  }
  b.box(offset(p,0,.088,0),length*.74,.1,w*.92,oak);
  for(const s of [-1,1])b.box(offset(p,s*length*.14,.237,0),.272,.072,w*1.35,plank);
}

export function garden(b,r,p,length){
  const n=Math.ceil(length*1.8);
  for(let i=0;i<n;i++){
    const q=offset(p,i*length/n,0,r(-.23,.23));
    b.oval(q,.57,r(.41,.72),.52,mix(0x2c6243,0x89a135,r()),0,.33);
    const bloom=r()<.5?0xffcd4b:0xd58899;
    for(let j=0;j<8;j++)b.oval(radial(q,r(0,tau),r(.18,.47),r(.25,.51)),.11,.109,.113,bloom,0,.54);
  }
}

export function orchard(b,r,p,count){
  for(let i=0;i<count;i++){
    const q=offset(p,i*3.62,0,r(-.86,.86));
    const fork=offset(q,r(-.33,.33),1.4,0);
    b.rod(q,fork,.18,.116,oak);
    for(let j=0;j<4;j++){
      const a=j*2.38;
      const top=radial(fork,a,.88,r(.72,1.66));
      b.rod(fork,top,.093,.047,oak);
      crown(b,r,top,1.06,.94,mix(0x558343,0xaab63a,r()),false);
      for(let k=0;k<8;k++)b.oval(radial(top,a+k,.79,-.52),.094,.11,.097,0xe67232);
    }
  }
}
