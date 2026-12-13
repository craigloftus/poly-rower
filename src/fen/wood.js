import { Brush,dice,mix,offset,radial,along,tau,V } from './brush.js';
import { bank, meadow, broad } from './river.js';
import { ground, openGround, at as surface } from './land.js';
import { limb, tuft, spray } from './tree.js';

// The broad inner canopy shades a broken, sunlit rim. Allow light through
// between the outlying shoots rather than filling the whole tree with leaves.
export function crown(b,r,p,w,h,colour,detail){
  const spin=r(0,tau);
  tuft(b,r,p,w*.83,h*.92,w*.79,colour,detail?1:0);
  for(let i=0;i<(detail?6:4);i++){
    const a=spin+i*2.4;
    const q=radial(p,a,w*r(.52,.79),h*r(-.42,.53));
    const facing=.54*Math.cos(a)-.71*Math.sin(a);
    const tint=mix(colour,0xffdb56,Math.max(0,facing)*.23);
    const size=r(.36,.56);
    tuft(b,r,q,w*size,h*size,w*size,tint,detail?1:0);
    if(detail)spray(b,r,radial(q,a,w*size*.72),radial(q,a,w*size*1.34,-h*.28),w*.082,tint,5);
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
    limb(b,[base,ankle,toe],[width*.65,width*.44,.028],bark,5);
    const tip=radial(toe,angle+.8,width*1.4);
    tip.y=surface(tip.x,tip.z,s)-.09;
    b.rod(along(ankle,toe,.39),tip,width*.22,.012,bark,4);
  }
}

// Give a fork an exact seat on the straight segment between two trunk rings.
function onStem(points,t){
  const step=t*(points.length-1),i=Math.floor(step);
  return along(points[i],points[i+1],step-i);
}

// Damp-ground alder. One stool sends up unequal stems, each with its own
// leading shoot. Lower boughs spread furthest into the light over the river.
function alder(b,r,p,h,s){
  const bark=mix(0x372f39,0x655144,r());
  const green=mix(0x16514d,0x567335,r());
  const shoots=r()<.58?2:3;
  const turn=-s*Math.PI*.5+r(-.82,.82);
  buttress(b,p,s,h*.04,bark);
  for(let i=0;i<shoots;i++){
    const angle=turn+i*tau/shoots;
    const H=h*(i?r(.62,.93):1), lean=H*r(.13,.28);
    const width=H*r(.021,.028);
    const stem=[p,radial(p,angle,lean*.42,H*.18),radial(p,angle+.14,lean*.72,H*.36),
      radial(p,angle,lean,H*.56),radial(p,angle-.09,lean*.97,H*.77),radial(p,angle,lean*1.14,H*.92)];
    limb(b,stem,[1.68,1.1,.86,.62,.35,.09].map(k=>k*width),bark,7);
    const top=stem.at(-1);
    crown(b,r,top,H*.134,H*.169,mix(green,0xaabb41,.28),false);
    for(let j=0;j<7;j++){
      const a=angle+j*2.4+r(-.31,.31);
      const t=.29+j*.086+r(-.03,.03);
      const length=H*r(.18,.32)*(1.29-t);
      const start=onStem(stem,t);
      const elbow=radial(start,a-.16,length*.47,length*r(.08,.36));
      const end=radial(elbow,a,length*.53,length*r(.41,.82));
      const spur=radial(elbow,a+(j%2?.96:-.96),length*.52,length*r(.17,.57));
      limb(b,[start,elbow,end],[width*(1-t)*.76,width*.26,.013],bark,5);
      b.rod(elbow,spur,width*.19,.012,bark,4);
      const c=mix(green,0x9eb73e,(t-.29)*.61+r(0,.14));
      const radius=H*r(.097,.151);
      tuft(b,r,end,radius,radius*.92,radius*1.09,c);
      tuft(b,r,spur,radius*.76,radius*.59,radius*.72,mix(c,0x263c39,.17));
      for(let k=0;k<5;k++){
        const u=k%2?end:spur;
        const dir=a+r(-1.63,1.63);
        const root=radial(u,dir,radius*.49,-radius*.16);
        const tip=radial(u,dir,radius*r(.98,1.46),radius*r(-.88,.24));
        if(k===0)spray(b,r,root,tip,radius*.24,c,5);
        else{
          const cheek=along(root,tip,.5);
          const l=radial(cheek,dir+1.57,radius*.21);
          const v=radial(cheek,dir-1.57,radius*.26);
          const lip=offset(tip,0,radius*.13,0);
          const tint=mix(c,0xd0d244,.12+.12*Math.cos(dir));
          b.quad(root,l,lip,v,tint,.37);
          b.tri(l,lip,tip,mix(tint,0x223d46,.23),.47);
          b.tri(v,lip,tip,c,.47);
          veil(b,r,cheek,dir,radius*.19,radius*.5,c);
        }
      }
    }
    // A snapped branch below the living crown and a flush of new growth.
    const fork=onStem(stem,.21), nub=radial(fork,angle-.73,H*.081,H*.047);
    b.rod(fork,nub,width*.43,width*.18,bark,6);
    spray(b,r,nub,offset(nub,.31,.33,-s*.17),.14,green);
    // Fronds gathered at the back of each stool soften the exposed roots.
    const ferns=radial(p,angle,width*2,.21);
    ferns.y=surface(ferns.x,ferns.z,s)-.04;
    for(let j=0;j<7;j++)spray(b,r,ferns,radial(ferns,angle+j*2.4,r(.39,.84),r(.27,.81)),.169,0x729138,4);
  }
}

// A lower-cost version of the same habit on the far side of the wood.
function canopy(b,r,p,h){
  const bark=mix(0x392d32,0x706151,r());
  const green=mix(0x214649,0x657e3b,r());
  const spin=r(0,tau);
  const fork=radial(p,spin,h*.075,h*.38);
  const top=radial(fork,spin-.4,h*.057,h*.49);
  limb(b,[p,fork,top],[h*.04,h*.026,h*.006],bark,5);
  tuft(b,r,top,h*.15,h*.208,h*.147,green,0);
  for(let j=0;j<5;j++){
    const a=spin+j*2.4, t=j*.126;
    const base=along(fork,top,t);
    const tip=radial(base,a,h*r(.12,.26)*(1-t),h*r(.11,.23));
    b.rod(base,tip,h*.015,.02,bark,4);
    const w=h*r(.121,.208);
    tuft(b,r,tip,w,w*.87,w,mix(green,0x93a63b,t*.46),0);
    tuft(b,r,radial(tip,a,w*.84,-w*.38),w*.61,w*.53,w*.74,green,0);
  }
}

// Hazel suckers arch under their own weight. Leave narrow gaps at ground
// level to break up the continuous dark lower edge along the shore.
function hazel(b,r,p,h){
  const spin=r(0,tau),green=mix(0x2a5846,0x8c9f39,r());
  for(let i=0;i<4;i++){
    const angle=spin+i*2.4;
    const tip=radial(p,angle,h*r(.28,.79),h*r(.48,1));
    const knee=along(p,tip,.48);
    knee.y+=h*.19;
    limb(b,[p,knee,tip],[.046,.027,.008],0x564437,4);
    const c=mix(green,0xd2ce49,r(0,.2));
    tuft(b,r,tip,h*.54,h*.46,h*.58,c,i%2);
    const root=radial(tip,angle,h*.31);
    spray(b,r,root,radial(tip,angle,h*.74,-.23*h),h*.17,c,5);
    veil(b,r,root,angle,h*.21,h*.49,c);
    veil(b,r,root,angle+.94,h*.14,h*.34,green);
  }
}

// Coppiced stools follow damp hollows. Leave sightlines through the meadows.
export function wood(scene,material,start){
  const b=new Brush(), close=new Brush(), far=dice(start*921+197);
  for(const s of [-1,1]){
    const at=(x,d,y)=>V(x,y,bank(x,s)+s*d);
    for(let j=0;j<15;j++){
      const x=start+far(0,30),d=far(9,51);
      if((x<42&&d<21)||Math.abs(x-290)<4)continue;
      if(x>360&&(openGround(x,s,d) || (d<26&&far()<meadow(x)*.87+broad(x)*.45)))continue;
      const h=far(6,13)*(x<119&&s<0?.58:1),p=at(x,d,ground(x,s,d)-.46);
      canopy(b,far,p,h);
      for(let i=0;i<2;i++){
        const q=offset(p,far(-4,4),0,far(-4,4));
        q.y=surface(q.x,q.z,s)+.37;
        const c=mix(0x1c4746,0x66803e,far());
        const w=far(1.5,2.7);
        tuft(b,far,q,w,w*.93,w*1.15,c,0);
        tuft(b,far,offset(q,.63*w,.14,-s*w*.6),w*.84,w*.55,w*.91,mix(c,0xb2bc52,.17),0);
      }
    }
    // Seed each stool separately so refining a leaf never moves another tree.
    for(let j=0;j<8;j++){
      const r=dice(201749*start+76801*j+40521*s);
      const x=start+(j+r(.07,.93))*3.75;
      if(openGround(x,s,3) || (x>360&&r()<meadow(x)*.81) || x<22 || (s>0&&x<50) || Math.abs(x-290)<5)continue;
      const grove=Math.sin(x*.091+s)+.6*Math.sin(x*.28);
      const d=r(1.86,6),p=at(x,d,ground(x,s,d)-.13);
      if(grove<-.29 && j%3===0){
        alder(close,r,p,r(6,10)*(x<98&&s<0?.67:1),s);
      }else if(grove<.73){
        const h=r(.72,2.03);
        hazel(close,r,p,h);
      }
    }
  }
  if(b.points.length)scene.add(b.mesh(material));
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

// Fold a loose pendant spray into three tapering planes. The steep
// return at the tip breaks up the silhouette in the water reflection.
function veil(b,r,start,a,w,len,c){
  const mid=radial(start,a,w*.84,-len*.36);
  const tip=radial(mid,a+r(-.29,.29),w*.36,-len*.64);
  const lip=radial(mid,a,.54*w,-.21*len);
  for(const s of [-1,1]){
    const side=radial(mid,a+s*1.57,w*r(.56,1));
    const edge=along(side,tip,r(.42,.67));
    const tine=radial(edge,a+s*1.57,w*.42,-len*r(.2,.4));
    const colour=s===1?mix(c,0xd7d641,.13):mix(c,0x1b4252,.2);
    b.tri(start,side,lip,colour,.46);
    b.tri(side,lip,tip,mix(colour,0x164947,.21),.64);
    b.tri(side,tine,edge,colour,.74);
  }
}

// Birch has a ragged dark foot and chalky upper bole. Place narrow dark
// diamonds at old branch scars, never full rings around the trunk.
function birch(b,r,p,h){
  const width=h*r(.012,.017), drift=r(-.14,.14),lean=r(-.13,.13);
  const foot=offset(p,lean*h*.09,h*.09,drift*h*.09);
  const stem=[foot];
  for(let i=1;i<=5;i++){
    const t=i/5;
    stem.push(offset(foot,h*(lean*t+.029*Math.sin(5*t)),h*.86*t,h*(drift*t+.031*Math.sin(7*t))));
  }
  const bark=mix(0xc9c0ad,0xfff7dd,r());
  const dark=0x443744;
  limb(b,[p,along(p,foot,.41),foot],[width*1.6,width*1.14,width],dark);
  // Ragged peeling bark across the transition from rough foot to white stem.
  for(let j=0;j<11;j++){
    const a=j*tau/11;
    const lower=radial(along(foot,p,r(.07,.6)),a,width*1.24);
    const upper=radial(along(foot,stem[1],r(.04,.69)),a,width);
    const l=radial(foot,a-.43,width*1.1),v=radial(foot,a+.43,width*1.1);
    b.tri(lower,l,v,bark);
    b.tri(upper,radial(foot,a,width*1.17),v,dark);
  }
  limb(b,stem,[1,.88,.67,.49,.29,.08].map(k=>k*width),bark);
  for(let i=0;i<26;i++){
    const t=r(0,.78),a=r(0,tau);
    const w=width*(1.21-.91*t);
    const root=onStem(stem,t);
    const q=radial(root,a,w*1.06);
    const left=radial(root,a-.73,w),right=radial(root,a+.75,w);
    b.quad(left,offset(q,0,(i%3?.42:1.79)*w,0),right,offset(q,0,-w*.31,0),dark);
  }
  const spin=r(0,tau);
  const green=mix(0x65923b,0xa4ba42,r());
  const top=stem.at(-1);
  tuft(b,r,top,h*.106,h*.12,h*.1,green);
  for(let j=0;j<8;j++){
    const a=spin+j*2.39+r(-.38,.38),t=.12+j*.109;
    const start=onStem(stem,t);
    const length=h*r(.16,.28)*(1.32-t);
    const joint=radial(start,a-.17,length*.46,length*.57);
    const end=radial(joint,a,length*.54,length*r(.12,.42));
    limb(b,[start,joint,end],[width*(1-t)*.57,width*.16,.008],t<.54?bark:dark,4);
    const w=h*r(.086,.123);
    const tint=mix(0x345740,green,.32+t*.75);
    tuft(b,r,end,w*.93,w*.69,w*.94,tint,0);
    // Small, off-axis leaf fans interrupt the outline of the hanging veil.
    const fringe=dice(p.x*1739+j*3277);
    for(const side of [-1,1]){
      const angle=a+side*fringe(.68,1.43);
      const q=radial(end,angle,w*fringe(.76,1.02),w*fringe(-.41,.32));
      const yellow=mix(tint,0xe0c744,fringe(.07,.36));
      b.rod(end,q,.016,.006,dark,3);
      tuft(b,fringe,q,w*.52,w*.44,w*.58,yellow,0);
      spray(b,fringe,q,radial(q,angle,w*.28,-w*fringe(.57,1.16)),w*.19,yellow,5);
    }
    tuft(b,r,along(joint,end,.39),w*.77,w*.65,w*.75,mix(tint,0x495944,.17),0);
    for(let k=0;k<8;k++){
      const dir=a+k*2.4+r(-.29,.29);
      const root=radial(end,dir,w*r(.41,.83),w*r(-.22,.25));
      const c=mix(tint,0xffdc42,r(.05,.36));
      veil(b,r,root,dir,w*r(.11,.23),w*r(.46,1.63),c);
      if(k===0)spray(b,r,root,radial(root,dir,w*.45,-w*1.65),w*.21,c,4);
    }
  }
}

export function birches(scene,material,sites){
  for(const [x,s] of sites){
    const r=dice(479+x*83+s);
    const b=new Brush();
    const count=r()<.66?3:4;
    for(let i=0;i<count;i++){
      const a=x+(i-(count-1)*.5)*2.64+r(-.54,.54);
      const d=r(4.63,9.52);
      const p=V(a,ground(a,s,d)-.18,bank(a,s)+s*d);
      birch(b,r,p,r(6.1,10.58));
      if(i===1&&count===3){
        const twin=offset(p,.14,0,.14);
        twin.y=surface(twin.x,twin.z,s)-.18;
        birch(b,r,twin,r(4.1,6.24));
      }
      for(let j=0;j<3;j++){
        const root=radial(p,j*2.4,r(.32,.86));
        root.y=surface(root.x,root.z,s)-.03;
        tuft(b,r,root,r(.33,.68),r(.37,.75),.51,mix(0x345944,0x94a93d,r()),0);
      }
    }
    scene.add(b.mesh(material));
  }
}
