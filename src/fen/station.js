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
  for(let i=-3;i<=3;i+=2)for(const z of [-1.9,1.9]){
    box(local(i,.81,z),.21,2.8,.21,dark);
    b.rod(local(i,1,z),local(i+1,2,z),.066,.066,wood);
  }
  box(local(0,2,0),8,.25,5.9,dark);
  box(local(0,2.98,0),7.4,1.94,4.2,wood);
  for(let i=0;i<40;i++){
    const a=(i-19.5)*.185;
    box(local(a,2.99,-2.126),.169,1.88,.08,mix(wood,0xe3ba82,r(.12,.51)));
  }
  for(let i=-3;i<=3;i++){
    const col=i<0?0xffda79:0x47616c;
    box(local(i,3.19,-2.2),.91,1.02,.08,dark);
    box(local(i,3.19,-2.25),.83,.88,.048,col);
    box(local(i,3.22,-2.29),.038,1.02,.06,trim);
  }
  for(const d of [-1,1]){
    const roof=(a,f,h=0)=>local(a,5.05-f*1.1+h,d*f*2.79);
    b.tri(local(d*3.7,3.92,-2.1),local(d*3.7,3.92,2.1),local(d*3.7,5.05,0),wood);
    b.quad(roof(-4,0),roof(4,0),roof(4,1),roof(-4,1),0x33454a);
    b.rod(roof(-4,1),roof(4,1),.072,.072,trim);
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const a=i-4+.078,f=.043+j*.318;
      b.quad(roof(a,f,.035),roof(a+.92,f,.035),roof(a+.92,f+.286,.035),roof(a,f+.286,.035),mix(0x20548c,0x86bed8,r(.12,.69)));
    }
  }
  // Accessible boardwalk descends at the inlet and wraps around the reed bed.
  // Plant the station into the bank. A changing waterline leaves the deck dry.
  for(let i=0;i<72;i++){
    const a=r(-7,8),d=r(-4.2,2);
    if(a<1&&d< -2.7)continue;
    b.oval(local(a,.43,d),1.27,r(.5,1.43),1.13,mix(0x264f41,0x819037,r()),0,.32);
  }
  for(let i=0;i<300;i++){
    const p=local(r(-6.5,5),-.06,r(-5,-3.7));
    const h=r(.38,1.4);
    b.tri(p,offset(p,.09,0,-.052),offset(p,.14,h,.22),mix(0x256451,0xbdae36,r()),.51);
  }
  const trail=t=>local(3.4-t*10,2.1-t*1.68,-2.64-Math.sin(t*3.14)*1.69-t*10.7);
  for(let i=0;i<64;i++){
    const a=trail(i/64),c=trail((i+1)/64);
    const rail=(p,d,h)=>offset(p,-d*.56,h,d*.56);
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
  crossing(b);
  for(const x of [135,155,175,195,215])buoy(b,V(x,.093,bank(x,-1)+1.54));
  scene.add(b.mesh(material));
}

// A bowstring footbridge carries the array's orange service conduit over
// the floodplain. Hang the deck from paired arches, clear of the tow path.
function crossing(b){
  const petrol=0x24505a, paint=0xecd9af, copper=0xde5728, wood=0x99532f;
  const x=290,z=(bank(x,-1)+bank(x,1))*.5;
  const at=(a,y,d)=>V(x+a,y,z+d);
  const height=d=>3.56-.003*d*d;
  const arch=d=>height(d)+4.6*(1-(d/11)**2);
  for(const s of [-1,1]){
    const end=s*11;
    b.box(at(0,1.44,end),3.4,3.24,1.64,0x9a7f70);
    b.box(at(0,2.87,end),3.66,.35,1.92,0xd3bb9d);
    b.box(at(0,2.17,end),3.54,.22,1.79,copper);
    for(let i=0;i<9;i++){
      b.box(at(0,1.57-i*.123,s*(12+i)),2.61,2.88-i*.26,1.03,wood);
    }
  }
  for(let i=-22;i<22;i++){
    const d=i*.5, next=d+.5;
    b.box(at(0,height(d),d+.25),2.35,.19,.494,wood);
    for(const s of [-1,1]){
      const a=1.16*s;
      const beam=(h,w,c)=>b.rod(at(a,height(d)+h,d),at(a,height(next)+h,next),w,w,c,6);
      beam(.98,.053,paint);
      beam(.54,.028,petrol);
      beam(-.15,.214,petrol);
      b.rod(at(a*1.16,height(d)-.21,d),at(a*1.16,height(next)-.21,next),.09,.09,copper);
      const u=at(a,arch(d),d),v=at(a,arch(next),next);
      b.rod(u,v,.135,.135,i%11===0?copper:paint,8);
      if(i%2===0){
        b.rod(at(a,height(d),d),at(a,height(d)+1,d),.043,.043,petrol);
        b.rod(at(a,height(d),d),u,.028,.028,paint);
        if(i%4===0)b.box(u,.31,.18,.19,petrol);
      }
    }
    if(i%4===0)b.box(at(0,height(d)-.2,d),2.71,.18,.16,petrol);
    if(i%6===0 && Math.abs(i)<14)b.rod(at(-1.16,arch(d),d),at(1.16,arch(d),d),.08,.08,paint);
  }
  for(const s of [-1,1]){
    const p=at(-1,3.03,10*s);
    b.rod(p,offset(p,0,3.65,0),.063,.045,petrol);
    b.box(offset(p,0,3.54,0),.42,.16,.65,petrol);
    b.box(offset(p,0,3.39,0),.34,.21,.47,0xffdb71);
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
