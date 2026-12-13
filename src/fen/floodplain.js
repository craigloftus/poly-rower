import { V, offset, along, radial, tau, mix, Brush } from './brush.js';
import { bank, centre, eyot } from './river.js';
import { at, drove } from './land.js';
import { crown } from './wood.js';

const bark=0x514438,sedge=0x90a13c,straw=0xd5a645,red=0xbd4529,cream=0xffe4b1;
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

// Belted cattle keep the open grazing between old pollards. Body axis +x.
// The heavy forelock, broad muzzle, hocks and saddle of white read at distance.
function beast(b,part,p,scale,turn,phase){
  const dir=(x,y,z)=>V(scale*(x*Math.cos(turn)+z*Math.sin(turn)),scale*y,scale*(z*Math.cos(turn)-x*Math.sin(turn)));
  const pt=(...xyz)=>dir(...xyz).add(p);
  const coat=0x382d2b;
  const ring=(x,h,w,y,a)=>pt(x,y+h*Math.cos(a),w*Math.sin(a));
  const ribs=[[-.96,.24,.26,1],[-.77,.51,.427,.98],[-.36,.49,.455,.98],[.14,.51,.46,.97],[.62,.49,.49,1],[.92,.29,.31,1.02]];
  for(let i=1;i<ribs.length;i++)for(let j=0;j<12;j++){
    const q=(u,v)=>ring(...ribs[u],v*tau/12);
    const c=i===3?0xf4dfb6:coat;
    b.quad(q(i,j),q(i-1,j),q(i-1,j+1),q(i,j+1),mix(c,0x171727,.25*(1-Math.cos(j*tau/12))));
  }
  b.oval(pt(-.8,.99,0),.32*scale,.41*scale,.31*scale,coat);
  b.rod(pt(-.96,1.24,0),pt(-1.12,.28,.09),.048*scale,.025*scale,coat);
  for(const s of [-1,1])for(const k of [-1,1]){
    const x=s*.64+k*.061,z=k*.26;
    b.path([pt(x,.96,z),pt(x-.08,.48,z),pt(x+.06*s,.04,z)],[.22*scale,.093*scale,.067*scale],coat,6);
    b.oval(pt(x+.06*s,.05,z),.105*scale,.071*scale,.082*scale,0x17151b);
  }
  const head=new Brush();
  head.rod(V(0,0,0),V(.536,-.055,0),.387,.224,coat,8);
  head.oval(V(.56,-.12,0),.25,.31,.254,coat,1);
  head.oval(V(.78,-.25,0),.199,.131,.186,0x846355);
  for(const s of [-1,1]){
    head.rod(V(.52,.05,0),V(.46,.19,.37*s),.146,.046,coat,6);
    head.oval(V(.688,-.034,.193*s),.042,.043,.037,0x19171b);
  }
  part(pt(.73,1.08,0),head,(m,t)=>{
    m.scale.setScalar(scale);
    m.rotation.set(0,turn+.12*Math.cos(phase+t*.72),-.51+.66*Math.sin(t*.33+phase),'YXZ');
  });
}

export function common(b,r,part){
  for(const s of [-1,1]){
    // The two gravel verges would meet in a straight line if the meander
    // had not taken the middle section. Trees stop at the eroded lip.
    for(let i=0;i<72;i++){
      const z=s*i,x=drove(z);
      if(s*(z-bank(x,s))<1.6)continue;
      const q=(d,k)=>V(x+d-.8*k*s,at(x+d-.8*k*s,z+s*k,s)+.056,z+s*k);
      for(const d of [-1,1]){
        b.quad(q(d,0),q(d*1.49,0),q(d*1.49,1),q(d,1),0xb59b66);
        if(i%10===0&&r()<.85)pollard(b,r,q(d*3.91,0));
      }
    }
    for(let j=0;j<56;j++){
      const x=r(651,842),z=bank(x,s)+s*r(29,49);
      b.oval(V(x,at(x,z,s),z),r(2,7),r(.9,3.6),4,mix(0x456233,0x8e9c3f,r()));
    }
  }
  for(const [x,z,size,turn] of [[726,-14,.93,2.3],[708,-18,1.1,2.8],[710,-20,.59,2.4],[783,8,1,.17],[789,12,1,1.53],[791,12,.54,2.2],[804,7,.92,.42]]){
    beast(b,part,V(x,at(x,z,Math.sign(z))-.04,z),size,turn,r(0,tau));
  }
}

export function colony(b,r,part){
  // A sand cliff faces the pool. Holes occur along the soft layer below
  // the turf, with a scatter of freshly collapsed material at the toe.
  const top=x=>.13+Math.max(0,Math.sin(Math.PI*(x-1507)/50.34))**.72*
    (4.1+.59*Math.sin(.53*x)+.34*Math.cos(2.1*x));
  const face=(x,f)=>{
    const y=f*top(x);
    return V(x,y,bank(x,-1)-.81+.39*Math.sin(x*1.8)+.18*Math.cos(3*y-x*.38)+.11*y);
  };
  for(let i=0;i<74;i++){
    const x=1507+i*.68;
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
    if(top(x)>2.8&&r()<.66){
      const p=face(x, r(.58,.83));
      b.oval(offset(p,0,0,.06),.093,.075,.215,0x50301c);
    }
  }
  const bird=new Brush();
  bird.oval(V(0,0,0),.148,.049,.056,0x3e3840);
  bird.oval(V(.026,-.023,0),.093,.038,.052,0xfff6d9);
  for(const s of [-1,1]){
    bird.tri(V(.08,0,0),V(-.026,.085,.32*s),V(-.064,0,0),0x362e38);
    bird.tri(V(-.048,.02,0),V(-.197,0,s*.077),V(-.153,0,0),0x3b3033);
  }
  for(let j=0;j<15;j++){
    const a=r(0,tau),x=1519+r(0,22),speed=r(.63,1.24);
    part(face(x,2),bird,(m,t)=>{
      const u=a+t*speed,k=x+Math.sin(u)*8;
      const h=.34+3.88*(.5+.5*Math.cos(u))**3;
      m.position.set(k,h,centre(k)-1.9-4.3*Math.cos(u));
      m.rotation.y=-Math.atan2(4.3*Math.sin(u),8*Math.cos(u));
      m.rotation.x=.38*Math.cos(u)+.16*Math.sin(t*26+j);
    });
  }
}

export function harvest(b,r,part,lo){
  const wet=lo>2700,s=wet?-1:1;
  const start=wet?2857:2557;
  // A patchwork of last year's cut stools, this year's rods and the
  // uncut fringe on the outside of two islands.
  for(let j=0;j<146;j++){
    const x=start+r(7,wet?93:69),z=eyot(x,s)-s*r(.5,6.7);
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
  if(!wet)return;
  // A low scow made for shallow water, secured in the lee of the cut.
  const x=2891,z=eyot(x,1)+1.43;
  const hull=new Brush();
  for(const s of [-1,1]){
    hull.box(V(0,.34,s*.98),8.05,.74,.126,0x304f4a);
    hull.box(V(s*4,.34,0),.16,.72,2,0x5f483a);
    hull.box(V(0,.74,s*.98),8.2,.121,.13,red);
  }
  hull.box(V(0,.12,0),8,.24,2,0x594436);
  for(let j=0;j<31;j++){
    const p=V(r(-3.41,.21),r(.46,1.25),r(-.72,.72)),q=offset(p,2.99,.26,.09);
    hull.rod(p,q,.173,.246,j%3?straw:0xb16b32,7);
    hull.rod(along(p,q,.45),along(p,q,.48),.234,.234,bark);
    for(let k=0;k<5;k++)hull.rod(q,radial(q,k,.15,.12).add(V(r(.12,.6),0,0)),.045,.014,straw,4);
  }
  for(const d of [-1,1]){
    b.rod(V(x+3.8*d,-.6,z-1.2),V(x+3.8*d,1.7,z-1.2),.097,.086,bark);
    hull.rod(V(0,1.67,d*.74),V(2.3,.57,d*.88),.04,.04,bark);
  }
  part(V(x,0,z),hull,(m,t)=>{m.position.y=.042*Math.sin(t*1.79);m.rotation.x=.029*Math.sin(t);});
}

// A moored wind sounding balloon. The aerostat moves in a small arc around
// a winch on the down. Its envelope is stitched from alternating fabric gores.
export function survey(b,r,part){
  const base=V(3914,at(3914,52,1),52);
  const balloon=new Brush(),length=28;
  const point=(i,j)=>{
    const a=i*tau/30,u=j*tau/24;
    const radius=4.26*Math.sin(u)*(1-.34*Math.cos(u));
    return V(11*Math.cos(u),radius*Math.cos(a),radius*Math.sin(a));
  };
  for(let i=0;i<30;i++)for(let j=0;j<12;j++){
    const c=j===1||j===3||j===10?red:cream;
    balloon.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),mix(c,0x534443,(1-Math.cos(i*tau/30))*.17+.04*(i%2)));
  }
  for(let j=0;j<3;j++){
    const tail=(x,d)=>V(x,d*Math.cos(j*tau/3),d*Math.sin(j*tau/3));
    balloon.quad(tail(5,0),tail(8,4.39),tail(11,4.39),tail(10,0),red);
  }
  for(const s of [-1,1])balloon.rod(V(s*4,-2.32,0),V(0,-6.34,0),.081,.071,bark);
  balloon.box(V(0,-6.31,0),1.56,1.26,1.22,0x344344);
  const tether=new Brush();
  tether.rod(V(0,0,0),V(0,length,0),.086,.056,0x394951);
  const tilt=t=>.42+.12*Math.sin(.14*t);
  part(base,tether,(m,t)=>m.rotation.z=tilt(t));
  part(base,balloon,(m,t)=>{
    m.position.copy(base).add(V(-length*Math.sin(tilt(t)),length*Math.cos(tilt(t))+6.33,0));
    m.rotation.y=.2*Math.sin(t*.177);
  });
  b.box(base,5,3,4,0x635148);
  for(let j=0;j<88;j++){
    const x=r(3830,4060),z=r(31,94);
    if(Math.abs(x-3914)<24)continue;
    b.oval(V(x,at(x,z,1),z),r(2,7),r(.9,3.4),r(2,5),mix(0x437146,sedge,r()));
  }
}

// The spring's high-water mark is repeated on the bridge piers. The old
// access used to continue across the meadow. Willow rods hold the new lip.
export function headwater(b,r){
  for(const [x,s] of [[5,-1],[43,-1],[163,1],[342,-1]]){
    for(let j=0;j<13;j++){
      const u=x+j*.51;
      const p=V(u,0,bank(u,s));
      const height=j===0?2.86:r(.49,.93);
      b.rod(p,offset(p,0,height,0),j?.049:.109,j?.033:.098,bark,6);
      if(!j)for(let k=0;k<10;k++){
        const q=offset(p,-.098,.38+.24*k,-s*.079);
        b.box(q,.061,.24,.139,k%2?cream:red);
        b.box(offset(q,-.041,.059,0),.027,.017,.085,bark);
      }
      for(let k=0;k<6;k++){
        const end=V(u+.51,.057*k+.09,bank(u+.51,s));
        const sway=k%2===j%2?.067:-.067;
        b.rod(offset(p,0,end.y,sway),offset(end,0,0,-sway),.033,.029,k%3?0x89502d:0xa47a43,5);
      }
      if(j%3===0)crown(b,r,offset(p,0,.38,s*.76),.64,.61,0x73913c,false);
    }
  }
}

// The washes open out into shallow reed pans. The deepest patches of reed
// are deliberately beyond the flowered bank, under the flock's flight.
export function reedPan(b,r,start,s){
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

// The centre section of the former earth bank now stands on an island.
// Two missing lengths admit water to the old pasture behind it.
export function breach(b,r){
  for(const [start,end,island] of [[3354,3434,false],[3459,3529,true],[3558,3644,false]]){
    const section=(x,w,h)=>{
      const z=island?(eyot(x,-1)+eyot(x,1))*.5:bank(x,-1)-5.1;
      const lip=Math.min(1,(x-start)/2,(end-x)/2);
      const spread=island?3.67:4.76;
      return V(x,.16+h*lip,z+w*spread);
    };
    const edge=[[-1,0],[-.24,2.78],[.21,2.81],[.78,.84],[1,0]];
    let prev;
    for(let x=start;x<=end;x++){
      const pts=edge.map(([u,h])=>section(x,u,h));
      if(prev)for(let i=1;i<edge.length;i++){
        const clay=x<=start+2||x>end-2;
        const col=clay?0x9d6948:[0,0x627234,0xb8aa58,0x929941,0x526132][i];
        b.quad(prev[i-1],prev[i],pts[i],pts[i-1],mix(col,bark,r(.01,.14)));
      }
      prev=pts;
      if((x-start)%4===0&&x>start&&x<end-1){
        const p=section(x,.16,2.62);
        b.rod(p,offset(p,.08,1.37,.16),.112,.074,0x625142);
        if(x<end-5)b.rod(offset(p,.08,1.27,.15),offset(section(x+4,.16,2.62),.08,1.27,.15),.049,.047,bark);
      }
      if(r()<.34)crown(b,r,section(x,.7,1.04),1.83,r(.61,1.96),0x5f7737,false);
      if(x-start<5||end-x<5){
        for(let i=0;i<9;i++){
          const q=section(x,r(.18,.89),r(.24,1.4));
          b.oval(q,r(.41,.75),.61,.75,mix(bark,0xab7958,r()));
        }
      }
    }
  }
}
