import { Brush,dice,mix,offset,radial,along,tau,V } from './brush.js';
import { bank, meadow, broad } from './river.js';

import { ground, openGround, at as surface } from './land.js';

// Unequal scallops around a shaded centre. The edge facing the morning light
// catches yellow leaf tips, while the low branches stay a dark blue-green.
export function crown(b,r,p,w,h,colour,detail){
  b.oval(p,w*.89,h*.92,w*.89,colour,0,.25,0xeed973,.29);
  const n=detail?11:6;
  const spin=r(0,tau);
  for(let i=0;i<n;i++){
    const a=spin+i*2.4, y=r(-.46,.56);
    const q=radial(p,a,w*(.77-.35*y*y),y*h);
    const facing=.56*Math.cos(a)-.7*Math.sin(a)+y;
    const rad=r(.28,.55);
    const tint=mix(colour,0xffda50,Math.max(0,facing)*.25);
    b.oval(q,rad*w,rad*h*1.13,w*rad,tint,0,.44,0xffda65,.33);
    if(!detail)continue;
    for(let j=0;j<9;j++){
      const theta=a+r(-1.45,1.45);
      const base=radial(q,theta,rad*w*.73,r(-.52,.63)*rad*h);
      const peak=radial(base,theta,w*r(.1,.29),h*r(-.26,.29));
      const lip=radial(peak,theta+1.57,w*.091,h*.07);
      const c=mix(tint,0xffdf57,Math.max(0,facing)*r(.025,.34));
      b.tri(base,peak,lip,c,.66);
      b.tri(base,lip,radial(base,theta+1.57,w*.14,h*.06),mix(c,0x183d3c,.21),.64);
    }
  }
}

// Spread the roots down the actual slope, keeping their ends buried even
// where the lip of the bank folds sharply around an inlet.
export function buttress(b,p,s,width,bark){
  const r=dice(Math.floor(p.x*1063));
  for(let j=0;j<8;j++){
    const angle=j*tau/8+r(-.16,.16);
    const ankle=radial(p,angle,width*1.48,.14);
    const toe=radial(p,angle+r(-.43,.43),width*r(2.7,5.6));
    toe.y=surface(toe.x,toe.z,s)-.12;
    ankle.y=Math.max(ankle.y,surface(ankle.x,ankle.z,s)+.05);
    const base=offset(p,0,width*r(.9,1.87),0);
    b.path([base,ankle,toe],[width*.65,width*.44,.028],bark,5);
    const tip=radial(toe,angle+.8,width*1.4);
    tip.y=surface(tip.x,tip.z,s)-.09;
    b.rod(along(ankle,toe,.39),tip,width*.22,.012,bark,4);
  }
}

function alder(b,r,p,h,near,s){
  const bark=mix(0x352c36,0x77614c,r());
  const base=mix(0x164447,0x557937,r());
  const shoots=near?3:1;
  if(near)buttress(b,p,s,h*.037,bark);
  for(let i=0;i<shoots;i++){
    const lean=i*2.4+p.x;
    const height=h*r(.72,1.1);
    const knee=radial(p,lean,h*.075,height*.18);
    const fork=radial(p,lean,near?h*.19:h*.08,height*.44);
    const top=radial(fork,lean,height*r(-.04,.13),height*.42);
    const width=h*(near?.023:.035);
    b.rod(p,knee,width*1.56,width,bark);
    b.rod(knee,fork,width*1.05,width*.76,bark);
    b.rod(fork,top,width*.78,width*.26,bark);
    if(near){
      b.oval(knee,width*1.18,width*1.6,width*1.16,bark);
    }
    for(let j=0;j<(near?4:3);j++){
      const a=lean+j*2.4,branch=radial(fork,a,h*r(.12,.27),height*r(.082,.37));
      const elbow=along(fork,branch,.62);
      elbow.y-=h*.057;
      b.rod(fork,elbow,width*.63,width*.3,bark,4);
      b.rod(elbow,branch,width*.36,.017,bark,4);
      if(near)crown(b,r,branch,h*r(.1,.168),h*.129,base,true);
      else {
        const w=h*(.149+.025*Math.sin(a));
        b.oval(branch,w,h*.157,w*1.17,base,0,.32);
        b.oval(radial(branch,a,w*.81,w*.4),w*.66,w*.71,w*.76,mix(base,0xa6bc49,.19),0,.41);
      }
    }
    crown(b,r,top,height*r(.146,.25),height*r(.19,.25),mix(base,0xa7ac37,r(.07,.25)),near);
  }
}

// Coppiced stools follow damp hollows. Leave sightlines through the meadows.
export function wood(scene,material,start){
  const b=new Brush(), close=new Brush(), r=dice(start*921+197);
  for(const s of [-1,1]){
    const at=(x,d,y)=>V(x,y,bank(x,s)+s*d);
    for(let j=0;j<15;j++){
      const x=start+r(0,30),d=r(9,51);
      if((x<42&&d<21)||Math.abs(x-290)<4)continue;
      if(x>360&&(openGround(x,s,d) || (d<26&&r()<meadow(x)*.87+broad(x)*.45)))continue;
      const h=r(6,13)*(x<119&&s<0?.58:1),p=at(x,d,ground(x,s,d)-.46);
      alder(b,r,p,h,false);
      for(let i=0;i<4;i++){
        const q=offset(p,r(-4,4),.96,r(-4,4));
        q.y=surface(q.x,q.z,s)+.39;
        b.oval(q,r(1.4,2.7),r(1.3,3.7),2.5,mix(0x1c4746,0x66803e,r()),0,.09,0xd4c752,.36);
      }
    }
    for(let j=0;j<8;j++){
      const x=start+r(0,30);
      if(openGround(x,s,3) || (x>360&&r()<meadow(x)*.81) || x<22 || (s>0&&x<50) || Math.abs(x-290)<5)continue;
      const grove=Math.sin(x*.091+s)+.6*Math.sin(x*.28);
      const d=r(1.86,6),p=at(x,d,ground(x,s,d)-.13);
      if(grove<-.36 && j%3===0){
        alder(close,r,p,r(6,10)*(x<98&&s<0?.67:1),true,s);
      }else if(grove<.73){
        const h=r(.72,2.03);
        crown(close,r,p,h*1.31,h,mix(0x326449,0x86a439,r()),false);
      }
    }
  }
  scene.add(b.mesh(material));
  if(!close.points.length)return;
  const thicket=close.mesh(material);
  scene.add(thicket);
  return thicket;
}

export function copses(b){
  const r=dice(3946);
  // Staggered treetops break up the far hills without drawing individual trunks.
  for(let i=0;i<520;i++){
    const x=r(-62,324),z=r(46,118);
    const y=(z-46)*.43+5+4*Math.sin(x*.064);
    const c=mix(0x17404a,0x497352,r());
    b.oval(V(x,y-18,z),12,20,12,c);
    for(let j=0;j<3;j++)b.oval(V(x+r(-5,5),y,z+r(-3,3)),r(1.7,3.96),r(2,6),3,c);
  }
  for(let i=0;i<110;i++){
    const x=r(38,121),z=r(-59,-38);
    crown(b,r,V(x,r(2,4),z),r(2.6,4.4),r(3.1,5.6),mix(0x2c5144,0x708a47,r()),false);
  }
}

// Silver birch colonise the high, drier side of the reed beds. Narrow pale stems
// and pendulous sprays read through the darker, spreading alder crowns.
export function birches(scene,material,sites){
  for(const [x,s] of sites){
    const r=dice(479+x*83+s);
    const b=new Brush();
    for(let i=0;i<6;i++){
      const a=x+r(-5,5);
      const p=V(a,.29,bank(a,s)+s*r(4.9,9.4));
      const h=r(5.8,10.3),lean=r(-1.44,1.44),drift=r(-1,1);
      const at=t=>offset(p,t*lean+.18*Math.sin(t*6),t*h,t*drift);
      const width=t=>.124-.101*t;
      for(let j=0;j<9;j++){
        const t=j/10;
        b.rod(at(t),at(t+.1),width(t),width(t+.1),j<2?0x585150:0xd5c4a1,6);
        const band=t+r(.02,.07);
        b.rod(at(band),at(band+.009),width(band)*1.12,width(band)*1.16,0x413839,6);
      }
      for(let j=0;j<9;j++){
        const angle=j*2.39, t=.24+j*.068;
        const q=radial(at(t),angle,h*r(.16,.27)*(1.36-t),h*.21);
        b.rod(at(t),q,.041,.014,0x63534a,4);
        const colour=mix(0x437a47,0xb5bd42,r());
        b.oval(q,.89,.75,.81,colour,0,.48,0xffdd54,.54);
        for(let k=0;k<12;k++){
          const u=radial(q,k*2.4,r(.42,.88),r(-.23,.49));
          const v=radial(u,k*2.4,.21,-r(.36,1.26));
          const c=mix(colour,0xffdc54,r(.03,.42));
          b.tri(u,offset(u,.16,.12,-.16),v,c,.72);
          b.tri(u,offset(u,.16,.12,.16),v,colour,.75);
        }
      }
      crown(b,r,at(.92),1.13,1.46,0x759f3b,false);
    }
    scene.add(b.mesh(material));
  }
}
