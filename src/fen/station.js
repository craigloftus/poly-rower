import { crown } from './wood.js';
import { Brush, V, offset, along, tau, dice, mix } from './brush.js';
import { bank } from './river.js';

function receiver(b) {
  const steel=0x414458, red=0xe44e20, stone=0xa39084;
  const ring=(a,r,d=0)=>V(208+d-5*Math.sin(a),32+r*Math.sin(a),-63+r*Math.cos(a)-3.5*Math.sin(a));
  const n=80;
  for(let i=0;i<n;i++){
    const a=i*tau/n,z=(i+1)*tau/n;
    const p=ring(a,14,-1.1),q=ring(z,14,-1.1);
    const u=ring(a,12.5,.85),v=ring(z,12.5,.85);
    const l=ring(a,14,1.12),m=ring(z,14,1.12);
    for(const [x,y] of [[p,q],[u,v],[l,m],[p,u],[p,l],[l,u],[p,v],[q,l]])b.rod(x,y,.108,.108,steel,4);
    if(i%20<4 || i%20>15){
      const colour=i%20<4?red:0xe7d8ae;
      b.quad(p,q,v,u,colour);
      b.quad(p,q,m,l,mix(colour,0xffe5b1,.36));
    }
  }
  b.oval(V(208,-1,-63),38,21.5,22,0x5c743e,1);
  for(const s of [-1,1]){
    const hub=ring(s===1?0:Math.PI,13.2);
    b.box(offset(hub,0,-15.6,0),3.1,31.8,1.98,stone);
    b.box(hub,3.3,1.7,2.4,steel);
    for(const sign of [-1,1]){
      const end=offset(hub,sign*23,-25,s*6);
      let prev=hub;
      for(let j=1;j<=16;j++){
        const pt=along(hub,end,j/16);
        pt.y-=2.1*Math.sin(Math.PI*j/16);
        b.rod(prev,pt,.071,.071,steel,4);
        prev=pt;
      }
      b.rod(hub,offset(hub,sign*4.8,-26,0),.48,.72,stone);
    }
  }
}

function hide(b,x,s){
  const r=dice(193);
  const box=(p,x,y,z,col)=>b.box(p,x,y,z,col,.767*s);
  const wood=0x965f3c, trim=0xf4bd78, dark=0x35363a;
  const local=(a,y,z)=>V(x+a*.72+z*.694,y,bank(x,s)+s*(1.4+z*.72-a*.694));
  const copper=0xb65e36, enamel=0x275159;
  const post=(u,y,z,h,d,c)=>box(local(u,y+h/2,z),d,h,d,c);
  const beam=(a,q,w,c)=>b.rod(local(...a),local(...q),w,w,c,6);
  // A deep work veranda faces the channel. The jetty starts at its open end.
  for(let i=-4;i<=4;i+=2)for(const z of [-2.92,1.9]){
    post(i,-.3,z,2.31,.2,dark);
    beam([i,.96,z],[i-Math.sign(i||1)*.92,2,z],.087,wood);
  }
  box(local(0,1.96,-.55),9.2,.23,6.68,dark);
  for(let i=-22;i<=22;i++)box(local(i*.203,2.1,-.55),.196,.068,6.69,mix(wood,trim,r(.11,.31)));
  box(local(0,3.27,0),7.6,2.29,4.24,0x4a3934);
  for(let i=0;i<48;i++){
    const a=(i-23.5)*.158;
    box(local(a,3.25,-2.14),.143,2.22,.08,mix(wood,trim,r(.06,.52)));
  }
  for(let i=-3;i<=3;i++){
    if(i===2){
      box(local(i,3.13,-2.24),.91,2,.12,enamel);
      box(local(i,3.54,-2.32),.68,.81,.06,0xf8c875);
      box(local(i-.31,3,-2.36),.042,.26,.052,trim);
      continue;
    }
    // Broad amber panes above storage shutters and a shaded clerestory.
    box(local(i,3.43,-2.21),1,1.42,.13,dark);
    for(const s of [-1,1]){
      const tint=i<0?mix(0xffb655,0xffedab,r()):mix(0x2b505c,0x8ebbb7,r());
      box(local(i+s*.229,3.35,-2.29),.427,1.01,.04,tint);
    }
    box(local(i,4,-2.285),.91,.17,.048,enamel);
    box(local(i,2.7,-2.36),1,.073,.24,trim);
  }
  for(const i of [-4,-2,0,2,4]){
    post(i,2.12,-3.37,1.96,.128,wood);
    beam([i,3.63,-3.37],[i,4.19,-2.61],.053,trim);
    if(i<2){
      for(const y of [2.59,3.03])box(local(i+1,y,-3.54),2,.073,.087,wood);
      box(local(i+1,2.55,-3.65),1.66,.23,.31,copper);
      for(let j=0;j<16;j++){
        const q=local(i+r(.19,1.81),2.74,-3.67);
        b.oval(q,.161,r(.12,.27),.16,mix(0x366744,0xb5c73c,r()));
        if(j%3===0)b.oval(offset(q,0,.18,0),.064,.069,.063,0xff9b45);
      }
    }
  }
  for(const side of [-1,1]){
    for(let i=-11;i<=11;i++){
      const h=3.71-Math.abs(i)*.113;
      box(local(side*3.82,2.11+h/2,i*.18),.093,h,.167,mix(wood,trim,r(.06,.42)));
    }
    box(local(side*3.9,3.54,.31),.1,.94,2.84,dark);
    for(let j=-1;j<=1;j++)box(local(side*3.97,3.54,.31+j*.89),.05,.78,.8,j===0?0xffdf92:0x4a6c71);
    for(const d of [-1,1]){
      beam([side*4.43,5.93,0],[side*4.43,4.05,d*3.48],.098,trim);
    }
  }
  for(const d of [-1,1]){
    const roof=(a,f,h=0)=>local(a,5.93-f*1.87+h,d*f*3.48);
    b.quad(roof(-4.46,0),roof(4.46,0),roof(4.46,1),roof(-4.46,1),0x25444a);
    b.rod(roof(-4.47,1),roof(4.47,1),.089,.089,copper);
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const a=i-3.976,f=.041+j*.27;
      b.quad(roof(a,f,.048),roof(a+.964,f,.048),roof(a+.964,f+.254,.048),roof(a,f+.254,.048),mix(0x214368,0x81bdd2,r(.11,.71)));
    }
    for(let j=0;j<130;j++){
      const q=roof(r(-4.4,4.4),r(.88,.99),.12);
      b.oval(q,.24,r(.08,.21),.22,mix(0x4b7136,0xb4b541,r()));
    }
  }
  // Copper gutter returns to a covered water butt. Instruments above the ridge.
  beam([-4.29,4.06,-3.48],[-4.29,4.06,-1.36],.061,copper);
  beam([-4.29,4.06,-1.36],[-4.29,3.1,-1.36],.061,copper);
  b.rod(local(-4.29,2.13,-1.36),local(-4.29,3.18,-1.36),.334,.334,enamel,12);
  b.oval(local(-4.29,3.17,-1.36),.37,.096,.37,copper);
  post(-2.92,5.73,0,2.14,.059,dark);
  for(let i=0;i<5;i++){
    const a=i*.298;
    b.rod(local(-2.92+a,7.78-a*.27,0),local(-2.62+a,7.699-a*.27,0),.181-i*.026,.155-i*.026,i%2?0xffe7a7:0xed612d,8);
  }
  // Plant the station into the bank. A changing waterline leaves the deck dry.
  for(let i=0;i<72;i++){
    const a=r(-7,8),d=r(-4.2,2);
    if(a<1&&d< -2.7)continue;
    crown(b,r,local(a,.43,d),1.16,r(.48,1.23),mix(0x264f41,0x819037,r()),false);
  }
  for(let i=0;i<300;i++){
    const p=local(r(-6.5,5),-.06,r(-5,-3.7));
    const h=r(.38,1.4);
    b.tri(p,offset(p,.09,0,-.052),offset(p,.14,h,.22),mix(0x256451,0xbdae36,r()),.51);
  }
  const trail=t=>local(2.94+1.72*Math.sin(t*5.71)-t*8.1,2.12-t*1.7,-3.86-t*10.4);
  for(let i=0;i<64;i++){
    const a=trail(i/64),c=trail((i+1)/64);
    const rail=(p,d,h)=>{
      const t=(i+(p===c?1:0))/64;
      const tangent=trail(t+.01).sub(trail(t-.01));
      const factor=d*.72/Math.hypot(tangent.x,tangent.z);
      return offset(p,tangent.z*factor,h,-tangent.x*factor);
    };
    b.quad(rail(a,1,0),rail(c,1,0),rail(c,-1,0),rail(a,-1,0),i%2?wood:0xb48658);
    for(const d of [-1,1]){
      if(!(i%6))b.box(rail(a,d,.24-a.y/2),.086,a.y+1.37,.086,wood);
      for(const h of [-.06,.52,.89])b.rod(rail(a,d,h),rail(c,d,h),.037,.037,trim,4);
    }
  }
  const mooring=trail(1);
  b.box(mooring,3,.24,2.65,wood);
  const p=offset(mooring,0,-.3,-2.27*s);
  for(const d of [-1,1]){
    const rim=offset(p,0,.07,d*.53);
    for(const k of [-1,1]){
      const end=offset(p,k*1.96,.18,0);
      b.quad(rim,end,offset(end,-k*.35,-.37,0),offset(p,0,-.23,d*.31),wood);
      b.rod(rim,end,.035,.035,trim);
    }
  }
  b.box(p,3,.05,.54,dark);
  b.box(offset(p,0,.086,0),.32,.056,1.04,trim);
}
export function station(scene,material){
  const b=new Brush();
  receiver(b);
  hide(b,36,1);
  const bridge=new Brush();
  crossing(bridge);
  scene.add(bridge.mesh(material));
  for(const x of [135,155,175,195,215])buoy(b,V(x,.093,bank(x,-1)+1.54));
  scene.add(b.mesh(material));
}

// Low chestnut footway on flint abutments. The laminated ribs spring from
// the high-water stones. A copper-jacketed pipe runs under the outer beam.
function crossing(b){
  const r=dice(6437);
  const timber=0x804632, honey=0xd2914e, green=0x274c47, copper=0xb96236;
  const x=290,z=(bank(x,-1)+bank(x,1))*.5;
  const at=(a,y,d)=>V(x+a,y,z+d);
  const deck=d=>3.94-1.95*(d/11)**2;
  const arch=d=>deck(d)-.44-1.13*(d/11)**2;
  for(const s of [-1,1]){
    const end=s*10.76;
    b.box(at(0,.68,end),3.5,1.92,2.16,0x534a47);
    for(let j=0;j<6;j++){
      const y=.126+j*.281;
      for(let k=0;k<5;k++){
        const a=(k-2)*.69+.096*(j%2);
        const c=mix(0x4a4a4b,0xb5a188,r(.11,.89));
        b.box(at(a,y,end-s*1.059),.679,.266,.23,c);
        for(const d of [-1,1])b.box(at(1.757*d,y,end+(k-2)*.42),.24,.267,.41,c);
      }
    }
    b.box(at(0,1.81,end),3.93,.236,2.62,0xc69d75);
    for(let j=0;j<25;j++){
      const a=r(-4,4),d=s*r(9.55,14.9);
      if(Math.abs(a)<1.7)continue;
      const q=at(a,.3,d);
      b.oval(q,r(.34,.98),r(.39,1.02),.84,0x7b6857,0);
      crown(b,r,offset(q,0,.55,0),.86,.65,mix(0x2d6543,0x89a343,r()),false);
    }
    // Walkways continue over the damp ground until they meet the rising bank.
    for(let j=0;j<19;j++){
      const h=1.967-j*.061,d=(11.13+j*.27)*s;
      b.box(at(0,h,d),2.37,.126,.263,timber);
      for(const side of [-1,1]){
        if(!(j%5))b.box(at(side*1.09,(h+1)*.5,d),.14,h+1,.14,timber);
        b.rod(at(1.09*side,h+1,d),at(1.09*side,h+.939,d+s*.27),.052,.052,honey);
      }
    }
    for(const side of [-1,1]){
      const p=at(side*1.13,deck(end),end);
      b.box(offset(p,0,.87,0),.174,1.82,.174,green);
      b.box(offset(p,0,1.84,0),.268,.39,.268,0xffd277);
      b.rod(offset(p,0,2.02,0),offset(p,0,2.22,0),.3,.043,copper,6);
    }
  }
  for(let i=-44;i<44;i++){
    const d=i*.25,v=d+.25;
    b.box(at(0,deck(d+.125),d+.125),2.42,.13,.245,mix(timber,honey,r(.04,.58)));
    for(const s of [-1,1]){
      const a=s*1.09;
      const rail=(h,w,c)=>b.rod(at(a,deck(d)+h,d),at(a,deck(v)+h,v),w,w,c,6);
      rail(1,.072,honey); rail(.48,.026,green);rail(-.14,.14,timber);
      b.rod(at(a,arch(d),d),at(a,arch(v),v),.177,.177,timber,8);
      b.rod(at(a*1.14,arch(d),d),at(a*1.14,arch(v),v),.044,.044,copper,5);
      if(i%4===0){
        b.box(at(a,(deck(d)+1+arch(d))*.5,d),.118,deck(d)+1-arch(d),.118,timber);
        b.box(at(a,deck(d)+.155,d),.151,.24,.151,green);
        b.rod(at(a,deck(d)+.063,d),at(a,deck(d+1)+.98,d+1),.031,.031,honey);
        if(Math.abs(d)>3)b.rod(at(a,arch(d),d),at(a,deck(d+1)-.14,d+1),.073,.073,honey);
      }
      if(Math.abs(d)>6 && r()<.65){
        const p=at(a*1.14,deck(d)+.16,d);
        b.oval(p,.27,r(.19,.44),.29,mix(0x436736,0x97a839,r()),0,.51);
        for(let j=0;j<4;j++){
          const tip=offset(p,s*.14,-r(.27,1.16),r(-.14,.14));
          b.tri(p,offset(p,.12,.084,.123),tip,0x59733b,.47);
          b.oval(tip,.062,.099,.06,0x789036,0,.47);
        }
      }
    }
    if(i%4===0)b.box(at(0,deck(d)-.23,d),2.6,.15,.158,green);
  }
}

// A small floating hydrophone buoy under the array with its own solar supply.
function buoy(b,p){
  const caseColour=0xe35719;
  const pt=(x,y,z)=>offset(p,x,y,z);
  b.oval(p,.59,.23,.59,caseColour,1);
  b.rod(pt(0,.09,0),pt(0,.61,0),.25,.14,0xffe1a5,10);
  b.box(pt(0,.6,0),.43,.21,.43,caseColour);
  b.rod(pt(0,.68,0),pt(0,1.64,0),.034,.019,0x364356);
  b.oval(pt(0,1.66,0),.056,.074,.056,0xff6925);
  for(const s of [-1,1]){
    b.rod(pt(0,.48,0),pt(0,.72,.46*s),.03,.03,0x434e4e);
    b.quad(pt(-.24,.79,.17*s),pt(-.24,.67,.69*s),pt(.24,.67,.69*s),pt(.24,.79,.17*s),0x386594);
  }
}
