import { Group } from 'three/webgpu';
import { wood, copses, crown, birches, buttress } from './wood.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Brush, recycle, dice, mix, offset, radial, V, along, tau } from './brush.js';
import { bank, channel, eyot, meadow, scar, broad, islandStart, islandEnd, islandBank } from './river.js';

import { floodplain } from './floodplain.js';
import { ground, influence, openGround } from './land.js';

const willowUrl=import.meta.env.BASE_URL+'fen/willow.glb';
const {sin,cos}=Math;

function grass(b,r,p,h,col,flower=false){
  const theta=r(0,tau);
  for(let i=0;i<4;i++){
    const a=theta+i*2.4;
    const d=r(.22,.79)*h;
    const tip=radial(p,a,d,h*r(.57,1.08));
    const mid=radial(p,a,d*.38,(tip.y-p.y)*.66);
    const w=r(.035,.094)*h;
    const l=radial(mid,a+1.57,w),rr=radial(mid,a-1.57,w);
    b.tri(p,l,rr,mix(col,0x1d4844,.42),.07);
    b.tri(l,rr,tip,mix(col,0xffdf54,r(.05,.58)),.48);
  }
  if(!flower)return;
  const tip=radial(p,theta,h*.24,h*1.38);
  b.rod(p,tip,.008,.006,0x9ba24e,3,.34);
  for(let i=0;i<5;i++){
    const size=h*(.084-.009*i);
    const head=radial(tip,i*2.4,.048*h,(i-4)*h*.093);
    const f=mix(flower,0xffebde,i*.112);
    b.tri(offset(head,0,-size,-size),offset(head,0,size,0),offset(head,0,-size,size),f,.61);
    b.tri(offset(head,-size,0,0),offset(head,0,size,0),offset(head,size,-size,0),f,.61);
  }
}

function iris(b,r,p,h,gold){
  grass(b,r,p,h*.87,0x83a039);
  const head=offset(p,0,h,0);
  b.rod(p,head,.009,.006,0x939239,4,.22);
  if(gold){
    for(let i=0;i<6;i++){
      const a=i*2.4;
      const outer=i%2===0;
      const joint=radial(head,a,outer?.082:.039,outer?.049:.12);
      const tip=radial(head,a,outer?.131:.016,outer?-.069:.16);
      const left=radial(joint,a-1.57,.051),right=radial(joint,a+1.57,.051);
      b.quad(head,left,tip,right,outer?0xffc018:0xffdf38,.43);
      b.tri(head,left,joint,0xffe975,.44);
    }
  }else for(let i=0;i<9;i++){
    const end=radial(head,i*2.4,r(.04,.153),r(.033,.099));
    b.rod(head,end,.003,.002,0xf8d786,3,.47);
    b.oval(end,.046,.022,.035,0xfff8d9,0,.5);
  }
}

function lilies(b,r,p){
  // Keep a notch in each pad and leave short ribbons of open water between rafts.
  const radius=r(.098,.23), turn=r(0,tau), colour=mix(0x2e6c55,0x9cb43e,r());
  const rim=a=>radial(p,a,radius*(1+.08*cos(a*3)),.008+.007*sin(a));
  for(let i=0;i<8;i++){
    const a=turn+i*tau/9;
    b.tri(p,rim(a),rim(a+tau/9),mix(colour,0xcce375,.09+.084*cos(a)));
  }
  if(r()<.15){
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      b.tri(radial(p,a-.65,.036),radial(p,a+.65,.036),radial(p,a,.078,r(.084,.144)),i%2?0xffedd1:0xffffe8);
    }
    b.oval(offset(p,0,.056,0),.034,.041,.033,0xffc016);
  }
}

function shelf(terrain,b,r,start,end,edge,s,island=false){
  const pads=dice(55+start*12+s);
  const steps=Math.ceil((end-start)*1.35);
  const p=(x,d,h)=>V(x,h,edge(x)+s*d);
  let last;
  for(let i=0;i<=steps;i++){
    const x=start+i*(end-start)/steps;
    const m=Array.isArray(island)?(eyot(x,1)-eyot(x,-1))/9.2:
      island?Math.min(1,(x-start)*.32,(end-x)*.32):1;
    const height=m*(.61+.13*sin(x*.94)+.18*sin(.37*x));
    const row=[p(x,0,-.05),p(x,.62*m,.21*m),p(x,2.4*m,height),p(x,island?4.6*m:7,.91*m)];
    if(!island){
      for(const d of [10,14,18,23,27,32,38,44,50,56,62,68,77,88,105,130]){
        row.push(p(x,d,ground(x,s,d)));
      }
    }
    if(last){
      const meadow=mix(0x658637,0xd8c848,.5+.45*sin(x*.6));
      const cols=[0x857563,meadow,mix(meadow,0x42664a,.41),0x557548,0x406249];
      for(let j=1;j<row.length;j++){
        const pasture=mix(0x547241,0x9da640,.48+.39*cos(x*.034+j*.29));
        const base=j<4?cols[j-1]:mix(j<9?cols[3]:cols[4],pasture,influence(x,s));
        const colour=mix(base,0xffd565,j<5?r(0,.14):.072+.043*sin(i*.39+j));
        terrain.quad(last[j-1],last[j],row[j],row[j-1],colour);
      }
    }
    last=row;
    if(m<.32)continue;
    if(sin(x*.65+s)>.13 || x<0){
      const rad=r(.17,.67);
      b.oval(p(x,.14,.012),rad*1.51,rad*.51,rad, mix(0x555460,0xb8907a,r()),0,0,0xffcc91,.64);
    }
    // Pads collect in the slack water on the inside of a bend.
    const bend=bank(x-3,s)+bank(x+3,s)-2*bank(x,s);
    if(!island && x>47 && s*bend>-.23 && cos(x*.107+s)>.48 && sin(x*.76)>-.58){
      for(let j=0;j<7;j++){
        const pad=p(x+pads(-.38,.38),-pads(.48,1.86),pads(.012,.024));
        lilies(b,pads,pad);
      }
    }
    const reed=sin(x*.63+s)>.14-broad(x)*.51;
    const patch=sin(x*.37+s*2)+cos(x*1.89)+meadow(x)*.41;
    const yellow=patch>.82;
    const col=reed?0x718641:mix(0x5f8037,0xf6d64f,r(.18,.78));
    for(let j=0;j<(x<42?19:8);j++){
      const d=r(reed?-.33:.32,2.37)*m;
      const u=x+r(-.38,.38);
      const root=p(u,d,island?Math.max(-.09,d*height/2.4-.028):Math.max(-.09,ground(u,s,d)-.038));
      const flower=patch>.22&&d>.69&&r()<.55 ? (yellow?0xffbf19:0xa365c1) : false;
      if(!island && j===0 && meadow(x)>.23){
        for(let k=0;k<12;k++){
          const u=x+r(-.37,.37),d=r(2,6.9);
          const hue=sin(u*.18+d*.62)>.3?0xfff3ce:0xab72b6;
          grass(b,r,p(u,d,ground(u,s,d)-.04),r(.28,.74),0x8aa043,hue);
        }
      }
      grass(b,r,root,r(.27,reed?.92:.55),col,flower);
    }
    if((!island && x>-5 && x<-3) || (x>14 && r()<.018)){
      for(let j=0;j<6;j++)iris(b,r,p(x+r(-.4,.4),r(.1,.5),.06),r(.46,.96),j<4);
    }
  }
}

function ridge(b,r,dist,base,colour){
  let last;
  for(let i=0;i<=256;i++){
    const a=i*tau/256;
    const d=dist*(1+.054*cos(a*11));
    const y=base*(.89+.28*cos(a*5-2)+.16*sin(a*14)+r(-.022,.022));
    const point=V(140+cos(a)*d,y,d*sin(a));
    const foot=V(point.x,-1,point.z);
    if(last)b.quad(last.foot,last.point,point,foot,colour);
    last={foot,point};
    for(let j=0;j<4;j++){
      const q=offset(point,r(-9,9),r(-1,2),r(-9,9));
      b.oval(q,7,r(1.1,3.7),7,colour);
    }
  }
}

export async function landscape(scene,material){
  const r=dice(2409);
  const model=await new GLTFLoader().loadAsync(willowUrl);
  const geo=model.scene.children[0].geometry;
  geo.setAttribute('pigment',geo.attributes.color);
  const willows=[];
  function willow(parent,p,scale,turn){
    const tree=willows.pop()||model.scene.children[0].clone();
    tree.material=material;
    tree.position.copy(p);
    tree.scale.setScalar(scale);
    tree.rotation.y=turn;
    parent.add(tree);
  }
  const far=new Brush();
  ridge(far,r,476,93,0x9aa2cc);
  ridge(far,r,353,37,0x7186a8);
  // The outer skyline is a distant backdrop. Only the close slopes have
  // parallax. Shared willow geometry survives eviction of its parent reach.
  const skyline=far.mesh(material);
  scene.add(skyline);
  const escarpment=new Brush();
  escarpment.oval(V(208,-5,-87),88,31,48,0x537854,1);
  for(let i=0;i<260;i++){
    const x=r(120,296),z=r(-112,-39);
    const y=31*Math.sqrt(Math.max(0,1-((x-208)/88)**2-((z+87)/48)**2))-6;
    if(y>0)escarpment.oval(V(x,y,z),5,r(2,5),5,0x345951);
  }
  copses(escarpment);
  const slopes=escarpment.mesh(material);
  scene.add(slopes);
  function reach(start){
    const group=new Group();
    const random=dice(start*719+1995);
    const edge=new Brush(),margin=new Brush();
    const thicket=wood(group,material,start);
    for(const s of [-1,1]){
      shelf(edge,margin,random,start,start+30,x=>bank(x,s),s);
      floodplain(edge,start,s);
      for(let i=0;i<16;i++){
        const x=start+random(0,30);
        if(x<342)continue;
        if(influence(x,s)>random(.07,.73)||openGround(x,s,10))continue;
        const wall=scar(x)*(s<0?1:.42);
        const z=bank(x,s);
        const height=3+wall*16+2.5*sin(.053*x+s);
        const d=random(27,55);
        edge.oval(V(x,height*.15,z+s*d),13,height+random(1,5),13,mix(0x30594b,0x778751,random()));
        if(wall>.04){
          // A broken face of bedded rock, with scree below the tree line.
          const toe=V(x,-.34,z+s*random(8,15));
          const h=wall*random(5,12);
          const bed=mix(0x74695d,0xc3bb98,random());
          for(let j=0;j<4;j++){
            const ledge=offset(toe,.27*j,h*(.06+j*.22),s*j*.88);
            edge.oval(ledge,random(2.63,4.65),h*.27,3.48,mix(bed,0x474645,random(0,.3)),1);
          }
          const peak=offset(toe,.81,h*.91,s*2.64);
          crown(edge,random,peak,3.3,2.42,0x536c38,false);
          for(let j=0;j<4;j++){
            const rubble=offset(toe,random(-2.6,2.6),.86,-s*random(2.6,4.7));
            edge.oval(rubble,random(.66,2.1),random(.62,1.61),1.5,bed);
          }
        }
      }
      const mid=start+15;
      if(mid>420 && !openGround(mid,s,6) && !openGround(start,s,6) && influence(mid,s)<.39){
        if(random()<.29)birches(group,material,[[mid,s]]);
        if(random()<.52-meadow(mid)*.32)willow(group,V(mid,.42,bank(mid,s)+s*2.6),random(.84,1.39),s<0?Math.PI:0);
      }
    }
    // Each cut includes 24 m of approach, so the midpoint finds any
    // island crossing this 30 m section, including on longer rows.
    const cut=channel(start+15);
    if(cut && cut[1]>start && cut[0]<start+30){
      const [lo,hi]=cut;
      const a=Math.max(start,lo),b=Math.min(start+30,hi);
      for(const s of [-1,1])shelf(edge,margin,random,a,b,x=>eyot(x,-s),s,[lo,hi]);
      const mid=(a+b)*.5;
      if(mid>lo+8 && mid<hi-8){
        const z=(eyot(mid,1)+eyot(mid,-1))*.5;
        if(random()<.47 && (lo<2500||lo>3000))willow(group,V(mid,.74,z),random(.65,1.1),random(0,tau));
        for(let i=0;i<7;i++)crown(edge,random,V(mid+random(-3,3),.81,z+random(-1,1)),1.5,random(.51,1.66),0x638343,false);
      }
    }
    const fringe=margin.mesh(material);
    group.add(edge.mesh(material),fringe);
    return {group,fringe,thicket};
  }
  const launch=new Group();
  scene.add(launch);
  birches(launch,material,[[21,-1],[35,1],[73,1],[113,-1],[173,1],[225,-1],[275,-1],[302,1],[341,-1]]);
  const island=new Brush();
  for(let i=0;i<740;i++){
    const x=r(16.8,23),z=2.65+.21*(x-16);
    const d=r(-1,1),m=Math.min(1,(x-16)*.32);
    const p=V(x,.83*m*(1-Math.abs(d)*.85),z+d*4.4*m);
    grass(island,r,p,r(.18,.5),mix(0x71a038,0xffdf3e,r()),i%5===0?0xbf62e7:false);
    if(i%29===0)island.oval(V(x,.065,z+d*4.7*m),.6,r(.13,.27),.48,0x796568,0,0,0xffce93,.61);
  }
  const start=islandStart,end=islandEnd;
  for(const s of [-1,1]){
    shelf(island,island,r,start,end,x=>islandBank(x,-s),s,true);
  }
  for(let i=0;i<18;i++)island.oval(V(r(23,32),.8,r(1.9,4.1)),r(.6,1.7),r(.45,1.01),1,0x698d36,1,.34,0xffdb51,.68);
  launch.add(island.mesh(material));
  willow(launch,V(24,.71,5.62),1.02,0);
  willow(launch,V(49,.72,9.3),1.24,-1.4);
  for(const [x,s,k] of [[64,-1,1],[91,1,1.47],[124,-1,1.27],[144,1,1],[183,1,1.32],[204,-1,1.3],[257,1,1],[268,1,1.31],[309,-1,1],[356,1,1.14],[403,-1,1.5]]){
    willow(launch,V(x,.45,bank(x,s)+s*2.4),k,s<0?Math.PI:0);
  }
  const oak=new Brush();
  const leaves=dice(721);
  buttress(oak,V(-1.61,.02,-4.66),-1,.49,0x534039);
  // Lower boughs branch out from the crook. Keep the channel open over
  // both oars and the launch camera.
  for(const [i,sign] of [-1,1].entries()){
    const elbow=V(-1.08+sign*1.06,3.85,-3.78);
    const end=offset(elbow,sign*1.42,.68,i?.74:-.62);
    oak.path([V(-.91,2.91,-3.99),elbow,end],[.21,.146,.065],0x59433b,7);
    for(let j=0;j<5;j++){
      const tip=radial(end,j*2.4,leaves(.52,1.33),leaves(-.26,.64));
      oak.rod(along(elbow,end,.54),tip,.081,.022,0x49383a);
      crown(oak,leaves,tip,.92,.63,mix(0x25433c,0x889937,leaves()),true);
    }
  }
  for(let j=0;j<14;j++)crown(oak,leaves,V(leaves(-.8,.2),leaves(4.66,4.9),leaves(-4.8,.16)),.62,.58,mix(0x355536,0x839933,leaves()),true);

  oak.path([V(-1.7,-.25,-4.71),V(-1.33,1.9,-4.49),V(-.76,3.2,-3.73),V(-.13,4.76,-2.42),V(.4,5.1,.22)],[.52,.35,.31,.17,.08],0x47383c,9);
  oak.path([V(-1.3,1.55,-4.54),V(-.5,3.33,-4.72),V(.25,4.72,-4.85)],[.37,.26,.08],0x554143);
  // Slender shoots and backlit leaves underneath the canopy.
  for(let i=0;i<12;i++){
    const a=V(-.85,3.15,-3.76),tip=offset(a,r(.34,1.31),r(.55,1.4),r(-.46,2.95));
    const elbow=along(a,tip,.49);
    elbow.y+=.22;
    oak.path([a,elbow,tip],[.061,.038,.009],0x433437);
    for(let j=0;j<9;j++){
      const leaf=radial(tip,j*2.4,.23,r(-.22,.17));
      oak.oval(leaf,.098,.134,.093,mix(0x385832,0xbcbf49,r()),0,.68);
    }
  }
  for(let i=0;i<19;i++){
    const p=V(r(-1,1.1),r(4.72,5.3),r(-5,.3));
    oak.oval(p,.72,.48,.72,mix(0x344726,0x899f33,r()),0,.48);
    for(let j=0;j<8;j++){
      const q=radial(p,j*2.4,.36,r(-.39,.01));
      oak.oval(q,.129,.19,.125,mix(0x335439,0xa8a030,r()),0,.87);
    }
  }
  for(let j=0;j<240;j++){
    const p=V(r(2.24,6.8),-.025,r(-5.4,-4.83));
    grass(oak,r,p,r(.33,1.02),mix(0x668244,0xffda56,r()));
  }
  for(const s of [-1,1]){
    for(let j=0;j<84;j++)grass(oak,r,V(r(-5.7,-2.8),.02,s*r(2.65,3.33)),r(.25,.76),mix(0x3c663f,0xe9cf3e,r()),j%4?false:0x864bdb);
    for(let j=0;j<6;j++)iris(oak,r,V(r(-4.62,-4.06),.06,s*r(1.97,2.38)),r(.52,.96),j<5);
    oak.oval(V(-4.88,.02,s*2.19),.43,.32,.66,0x766667,1,0,0xffce96,.67);
  }
  launch.add(oak.mesh(material));
  const reaches=new Map();
  return x=>{
    skyline.position.x=Math.max(0,x-160);
    slopes.visible=x<520;
    launch.visible=x<565;
    const here=30*Math.floor((x+24)/30)-24;
    for(const [start,{group}] of reaches){
      if(Math.abs(start-here)<=150)continue;
      scene.remove(group);
      for(const child of group.children){
        if(child.geometry===geo)willows.push(child);
        else recycle(child);
      }
      group.clear();
      reaches.delete(start);
    }
    for(let start=Math.max(-24,here-150);start<=here+150;start+=30){
      if(!reaches.has(start)){
        const section=reach(start);
        reaches.set(start,section);
        scene.add(section.group);
      }
      // Grass, flowers and pads disappear into the mist long before
      // the actual bank. Never cull the ground with the grass.
      const {fringe,thicket}=reaches.get(start);
      const distance=Math.abs(x-start-15);
      fringe.visible=distance<84;
      if(thicket)thicket.visible=distance<117;
    }
  };
}
