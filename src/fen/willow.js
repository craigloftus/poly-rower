import { V, along, mix, offset, radial, tau } from './brush.js';
import { limb, spray, tuft } from './tree.js';
import { buttress } from './wood.js';
import { centre, eyot, survey } from './river.js';
import { ground } from './land.js';

const { cos, sin, min, max }=Math;
const bark=0x614535, shade=0x1d4750, silver=0xc6d98d;

// Shared vertices take the same wind weight on both sides of a fold.
function panel(b,a,c,d,e,tint,w){
  b.vertex(a,tint,w-.106); b.vertex(c,tint,w-.106); b.vertex(d,tint,w);
  b.vertex(d,tint,w); b.vertex(e,tint,w); b.vertex(a,tint,w-.106);
}

// A hanging shoot springs up from a bough before its weight turns it down.
// A folded ridge catches light, then separates into narrow leaves at the tip.
function fall(b,r,p,a,span,width,drop,c){
  const curl=r(-.37,.39), tilt=r(-.21,.26);
  const peak=min(span*r(.33,.53),width*1.64);
  let left,right,fold,fork;
  for(const [i,[reach,y,w]] of [
    [.06,0,.36],[.51,peak,.98],[.9,peak*.73,1],[1.07,-drop*.21,.83],
    [1.04,-drop*.52,.59],[1+tilt,-drop*.78,.44],[1.06+tilt,-drop,.06],
  ].entries()){
    const angle=a+curl*i/6;
    const q=radial(p,angle,span*reach,y);
    const l=radial(q,angle-tau/4,width*w,-width*w*.25);
    const h=radial(q,angle+tau/4,width*w,-width*w*.15);
    const k=radial(q,angle,width*w*.47,width*w*.12);
    if(i===3)fork=k;
    const col=i<3?mix(c,0xffe272,i===1?.44:.24):mix(c,shade,(i-2)*.11);
    if(i){
      const flex=.22+i*.106;
      panel(b,left,fold,k,l,col,flex);
      panel(b,fold,right,h,k,mix(col,shade,.22),flex);
      if(i>=3){
        for(const side of [-1,1]){
          const root=side<0?left:right;
          const edge=side<0?l:h;
          const tip=radial(edge,angle+side*.92,width*r(.62,1.04),-width*r(.42,1.93));
          const notch=along(k,edge,.52);
          b.tri(root,tip,notch,mix(col,silver,r(.12,.42)),flex);
          if(i<6)b.tri(root,edge,tip,mix(col,shade,.25),flex);
        }
      }
    }
    left=l; right=h; fold=k;
  }
  return fork;
}

// A large bole leans into the light over the water. Its forks carry
// separate fans so the silhouette has windows through to the river.
export function willow(b,r,p,scale,turn){
  const lean=r(.78,1.08), stretch=r(.88,1.08);
  const to=(x,y,z)=>offset(p,(x*cos(turn)+z*sin(turn))*scale,y*scale*stretch,
    (z*cos(turn)-x*sin(turn))*scale);
  const trunk=[to(0,-.51,0),to(0,.26,0),to(.06,1,-.44*lean),
    to(.12,1.71,-1.08*lean),to(.28,2.36,-1.45*lean),to(.19,3.12,-1.25*lean),
    to(.04,4.19,-.89),to(-.18,5.15,-.54)];
  limb(b,trunk,[.91,.73,.56,.5,.46,.32,.23,.13].map(w=>w*scale),bark,10);
  const s=p.z>centre(p.x)?1:-1;
  // The shoulder of a snapped limb, exposed wood and regrowth below the scar.
  const stub=to(-.91,1.93,-.86*lean);
  const scar=to(-1.29,2.35,-.97*lean);
  limb(b,[trunk[2],stub,scar],[.34*scale,.21*scale,.149*scale],0x79573a);
  limb(b,[along(stub,scar,.92),along(stub,scar,1.035)],[.158*scale,.139*scale],0xd19e5b);

  for(let i=0;i<9;i++){
    const a=i*tau/9+r(-.17,.17);
    const ankle=radial(p,a,.86*scale,.18);
    const toe=radial(p,a+r(-.34,.34),r(1.39,2.13)*scale,-.51);
    const root=along(trunk[1],trunk[2],r(.48,.92));
    limb(b,[root,ankle,toe],[.3*scale,.21*scale,.028],bark,5);
  }
  const hue=mix(0x437959,0x95a840,r());
  // Fork number, horizontal reach, lift, lean, crown radius and skirt length.
  for(const [i,x,y,z,w,h] of [
    [2,-.31,4.09,2.33,1.6,3.48],[3,-.15,3.45,-3.7,1.28,2.94],
    [3,-1.32,4.15,-2.59,1.34,2.34],[4,-2.07,4.91,-.66,1.61,3.42],
    [4,1.82,4.73,-2.47,1.69,3.56],[4,1.86,4.69,1.42,1.59,3.02],
    [5,-1.04,5.32,1.32,1.68,2.59],[6,.5,5.93,-.14,1.93,2.41],
  ]){
    const from=trunk[i],head=to(x*r(.83,1.19),y+r(-.32,.35),z*lean);
    const elbow=along(from,head,.45);
    elbow.y-=r(.28,.61)*scale;
    elbow.x+=r(-.41,.39)*scale;
    const fork=along(elbow,head,.58);
    fork.y+=.12*scale;
    limb(b,[from,elbow,fork,head],[.28*scale,.21*scale,.13*scale,.04],bark);
    const size=w*scale*r(.86,1.09);
    const lit=min(1,max(0,(head.y-p.y+(head.x-p.x)*.4-(head.z-p.z)*.72)/scale/7));
    const colour=mix(shade,hue,.22+.77*lit);
    tuft(b,r,head,size*.99,size*.68,size*.91,colour,1);
    const phase=r(0,tau);
    for(let j=0;j<5;j++){
      const a=phase+j*tau/5;
      const bud=radial(head,a,size*r(.58,.81),size*r(-.23,.35));
      limb(b,[fork,bud],[.064*scale,.014],bark,4);
      const warm=max(0,cos(a)*.5-sin(a)*.81)*lit;
      const tint=mix(colour,0xf3d445,warm*.83+r(.01,.14));
      tuft(b,r,bud,size*.53,size*.5,size*.56,tint,0);
      const crown=along(head,bud,.36);
      crown.y+=.215*size;
      fall(b,r,crown,a+.25,size*.81,size*.245,size*.52,mix(tint,0xd6cd53,.24));
      for(let k=-1;k<=1;k++){
        const angle=a+k*.61;
        const reach=size*r(.44,.77);
        const end=radial(bud,angle,reach);
        // Lift the last few shoots over the blades, keeping the bankside skirt low.
        const clearance=(end.z-centre(end.x))*s;
        const limit=max(.54,min(3,12-2*clearance));
        const drop=min(h*scale*r(.44,1.18),max(.29,bud.y-limit));
        const foliage=mix(tint,shade,r(0,.21));
        const root=fall(b,r,bud,angle,reach,size*r(.09,.204),drop,foliage);
        if(!k){
          const tip=radial(end,angle,.12,-drop*1.03);
          spray(b,r,root,tip,.18*scale,mix(tint,silver,.34),5);
        }
      }
    }
  }
  spray(b,r,stub,to(-1.48,2.77,-.53*lean),.16*scale,0xa1bb59,5);
}

// Old cuts have grown over into knobs. A younger, upright generation of
// rods rises out of the rim, the older outside shoots beginning to bow.
export function pollard(b,r,p,side){
  const size=r(.68,1.24);
  const head=offset(p,r(-.8,.83),r(2.18,3.12)*size,r(-.5,.6));
  const knee=offset(along(p,head,.46),.16,0,-side*.17);
  buttress(b,p,side,.44*size,bark);
  limb(b,[p,knee,along(knee,head,.63),head],[.58,.38,.39,.61].map(w=>w*size),bark,8);
  const age=r(.38,1),n=Math.floor(r(6,9));
  for(let j=0;j<n;j++){
    const a=j*2.4+p.x;
    const knot=radial(head,a,.37*size,r(-.16,.04));
    b.oval(knot,.32*size,.38*size,.32*size,bark);
    const end=radial(head,a,size*r(.85,2.72),size*age*r(2.9,5.73));
    const fork=along(knot,end,.6);
    fork.y-=.44*size;
    limb(b,[knot,fork,end],[.151*size,.074*size,.017],0x624f37,5);
    const colour=mix(0x426d45,0x9cb648,r(.05,.84));
    const radius=size*r(.48,.84);
    tuft(b,r,end,radius,radius*1.19,radius,colour,0);
    const shoulder=radial(end,a+2.2,radius*.73,.14*size);
    tuft(b,r,shoulder,radius*.69,radius*.87,radius*.69,mix(colour,silver,.2),0);
    const bud=radial(along(fork,end,.54),a+.72,radius,.08);
    b.rod(fork,bud,.04,.01,bark,4);
    tuft(b,r,bud,radius*.76,radius*.86,radius*.72,colour,0);
    for(const angle of [a-.76,a+.63]){
      fall(b,r,bud,angle,radius*.92,.23*size,size*r(.49,1.28),colour);
    }
    spray(b,r,shoulder,radial(shoulder,a-1.2,radius,.92*radius),.19*size,silver,5);
  }
}

// Regrowth follows the damp margins of the eyot. Successive stools have
// different ages and heights, but each fan springs from one rooted crown.
export function osiers(b,r,lo){
  const wet=survey(lo)>2700,s=wet?-1:1;
  const start=(wet?2857:2557)+lo-survey(lo);
  const first=max(lo,start+7),end=min(lo+30,start+(wet?93:69));
  for(let j=0;j<end-first;j++){
    const x=first+j+r(.04,.96),d=r(.87,6.76);
    const z=eyot(x,s)-s*d;
    const p=V(x,ground(x,s,min(d,9.2-d))-.18,z);
    const age=.51+.32*sin((x-start)*.31)+.17*cos(d*1.48);
    const height=r(.61,1.28)*(.61+age*3.16);
    const colour=mix(0x426748,0xb8bd58,r(.15,.73));
    b.oval(p,.48,.47,.52,bark);
    for(let k=0;k<7;k++){
      const a=k*2.4+x;
      const knee=radial(p,a,.27,height*.34);
      const tip=radial(p,a,r(.21,1.11),height*r(.71,1.18));
      limb(b,[p,knee,tip],[.046,.027,.009],mix(0x8e5837,0xc89641,r()),4);
      const bud=along(knee,tip,.67);
      const width=min(.48,height*.24);
      const c=mix(colour,0xe6d652,max(0,.4*cos(a)-.46*sin(a)));
      const head=radial(tip,a,width*.32,height*.075);
      if(k%2)tuft(b,r,along(knee,tip,.56),width*.84,height*.32,width*.93,mix(c,shade,.23),0);
      spray(b,r,bud,head,width*.68,mix(c,silver,.19),5);
      fall(b,r,bud,a,width*.86,width*.43,height*.21,colour);
      const inner=radial(bud,a+1.68,width*.55,-.11*height);
      b.tri(knee,inner,bud,mix(c,shade,.37),.53);
      b.tri(knee,bud,radial(bud,a-1.71,width*.62,-.13*height),c,.48);
    }
  }
}
