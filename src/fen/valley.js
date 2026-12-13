import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Brush, dice, mix, offset, radial, V, along, tau } from './brush.js';
import { bank, islandStart, islandEnd, islandBank } from './river.js';

const willowUrl=import.meta.env.BASE_URL+'fen/willow.glb';
const {sin,cos}=Math;

function tree(b,r,p,h,near){
  const top=offset(p,r(-.16,.16)*h,h*.77,0);
  b.rod(p,top,h*.049,h*.018,0x584452,5);
  const base=mix(0x18424b,0x447454,r());
  for(let i=0;i<(near?8:4);i++){
    const a=i*2.4, reach=r(.15,.35);
    const branch=radial(top,a,h*reach,(.27-reach)*h*1.43);
    const elbow=along(along(p,top,.44),branch,.59);
    elbow.y-=h*.078;
    b.rod(along(p,top,.34),elbow,h*.026,.015*h,0x493c46,4);
    b.rod(elbow,branch,h*.016,h*.005,0x50444a,4);
    const hue=mix(base,0x8e9f41,Math.max(0,-sin(a)*.39+r(-.15,.26)));
    const radius=h*r(.19,.296);
    b.oval(branch,radius,radius*.89,radius,hue,0,.22,0xffdd69,.48);
    if(near){
      for(let j=0;j<6;j++){
        const theta=j*2.4;
        const leaf=radial(branch,theta,radius*.81,r(-.26,.63)*radius);
        const lit=theta>3&&theta<6?0xd2bb45:hue;
        b.oval(leaf,.46*radius,.5*radius,.47*radius,mix(hue,lit,r(.21,.65)),0,.48,0xffdf5c,.41);
      }
    }
  }
}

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
  for(let i=0;i<8;i++){
    const a=turn+i*tau/9;
    b.tri(p,radial(p,a,radius),radial(p,a+tau/9,radius),colour);
  }
  if(r()<.15){
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      b.tri(radial(p,a-.65,.036),radial(p,a+.65,.036),radial(p,a,.078,r(.084,.144)),i%2?0xffedd1:0xffffe8);
    }
    b.oval(offset(p,0,.056,0),.034,.041,.033,0xffc016);
  }
}

function shelf(b,r,start,end,edge,s,island=false){
  const pads=dice(55+start*12+s);
  const steps=Math.ceil((end-start)*1.35);
  const p=(x,d,h)=>V(x,h,edge(x)+s*d);
  let last;
  for(let i=0;i<=steps;i++){
    const x=start+i*(end-start)/steps;
    const m=island?Math.min(1,(x-start)*.32,(end-x)*.32):1;
    const height=m*(.61+.13*sin(x*.94)+.18*sin(.37*x));
    const row=[p(x,0,-.05),p(x,.62*m,.21*m),p(x,2.4*m,height),p(x,island?4.6*m:7,.91*m)];
    if(!island)row.push(p(x,27,2.1+1.5*cos(x*.18)),p(x,68,8+3*sin(x*.11)));
    if(last){
      const meadow=mix(0x658637,0xd8c848,.5+.45*sin(x*.6));
      const cols=[0x857563,meadow,mix(meadow,0x42664a,.41),0x557548,0x406249];
      for(let j=1;j<row.length;j++){
        const colour=mix(cols[j-1],0xffd565,r(0,.14));
        b.quad(last[j-1],last[j],row[j],row[j-1],colour);
      }
    }
    last=row;
    if(m<.32)continue;
    if(sin(x*.65+s)>.13 || x<0){
      const rad=r(.17,.67);
      b.oval(p(x,.14,.012),rad*1.51,rad*.51,rad, mix(0x555460,0xb8907a,r()),0,0,0xffcc91,.64);
    }
    if(!island && x>47 && cos(x*.107+s)>.59 && sin(x*.76)>-.58){
      for(let j=0;j<7;j++){
        const pad=p(x+pads(-.38,.38),-pads(.48,1.86),pads(.012,.024));
        lilies(b,pads,pad);
      }
    }
    const reed=sin(x*.63+s)>.14;
    const patch=sin(x*.37+s*2)+cos(x*1.89);
    const yellow=patch>.82;
    const col=reed?0x718641:mix(0x5f8037,0xf6d64f,r(.18,.78));
    for(let j=0;j<(x<42?19:8);j++){
      const d=r(reed?-.33:.32,2.37)*m;
      const root=p(x+r(-.38,.38),d,Math.max(-.09,d*height/2.4-.028));
      const flower=patch>.22&&d>.69&&r()<.55 ? (yellow?0xffbf19:0xa365c1) : false;
      grass(b,r,root,r(.27,reed?.92:.55),col,flower);
    }
    if((!island && x>-5 && x<-3) || (x>14 && r()<.018)){
      for(let j=0;j<6;j++)iris(b,r,p(x+r(-.4,.4),r(.1,.5),.06),r(.46,.96),j<4);
    }
  }
}

function ridge(b,r,dist,base,colour){
  let last;
  for(let i=0;i<=180;i++){
    const a=i*tau/180;
    const d=dist*(1+.054*cos(a*11));
    const y=base*(.89+.28*cos(a*5-2)+.16*sin(a*14)+r(-.052,.052));
    const point=V(140+cos(a)*d,y,d*sin(a));
    const foot=V(point.x,-1,point.z);
    if(last)b.quad(last.foot,last.point,point,foot,colour);
    last={foot,point};
    for(let j=0;j<4;j++){
      const q=offset(point,r(-9,9),r(-1,2),r(-9,9));
      b.oval(q,8,r(3,9),8,colour);
    }
  }
}

export async function landscape(scene,material){
  const r=dice(2409);
  const model=await new GLTFLoader().loadAsync(willowUrl);
  const geo=model.scene.children[0].geometry;
  geo.setAttribute('pigment',geo.attributes.color);
  function willow(p,scale,turn){
    const tree=model.scene.children[0].clone();
    tree.material=material;
    tree.position.copy(p);
    tree.scale.setScalar(scale);
    tree.rotation.y=turn;
    scene.add(tree);
  }
  const far=new Brush();
  ridge(far,r,476,93,0x9aa2cc);
  ridge(far,r,353,37,0x7186a8);
  // The receiver sits on a long wooded escarpment.
  far.oval(V(208,-5,-87),88,31,48,0x537854,1);
  for(let i=0;i<260;i++){
    const x=r(120,296),z=r(-112,-39);
    const y=31*Math.sqrt(Math.max(0,1-((x-208)/88)**2-((z+87)/48)**2))-6;
    if(y>0)far.oval(V(x,y,z),5,r(2,5),5,0x345951);
  }
  // Distant woodland in descending rows down the right shoulder of the valley.
  for(let i=0;i<260;i++){
    const x=r(72,264),z=r(48,112);
    const y=(z-43)*.49+5+3*sin(x*.072);
    far.oval(V(x,y-10,z),10,12,9,0x325956);
    for(let j=0;j<3;j++)far.oval(V(x+r(-6,6),y,z+r(-4,4)),4,r(2,6),4,0x365f50);
  }
  scene.add(far.mesh(material));
  for(let start=-24;start<456;start+=30){
    const b=new Brush(), edge=new Brush();
    for(const s of [-1,1]){
      shelf(edge,r,start,start+30,x=>bank(x,s),s);
      for(let j=0;j<16;j++){
        const x=start+r(0,30);
        const d=r(8,54);
        const p=V(x,.02*d,bank(x,s)+s*d);
        if(x<42 && d<20)continue;
        const h=r(5,11)*(x<120&&s<0?.67:1);
        tree(b,r,p,h,false);
        if(d>24)b.oval(offset(p,0,1.3,0),7,h*.52,7,0x25514e);
        for(let i=0;i<6;i++) {
          const q=offset(p,r(-4,4),.95,r(-4,4));
          b.oval(q,r(1.4,2.7),r(1.3,3.7),2.5,mix(0x1c4746,0x66803e,r()),0,.09,0xd4c752,.36);
        }
      }
      if(start>72){
        for(let j=0;j<5;j++){
          const x=start+r(0,30);
          if(Math.abs(x-290)<5)continue;
          const p=V(x,1.03,bank(x,s)+s*r(5,12));
          const h=1.31+Math.cos(x*.117);
          for(let k=0;k<6;k++){
            const q=radial(p,k*2.4,r(.86,2.71),r(-.39,.52));
            b.oval(q,1.86,r(.8,1.31)*h,1.45,mix(0x22584c,0x849e3c,r()),0,.2,0xffcd4e,.39);
          }
        }
      }
      for(let j=0;j<4;j++){
        const x=start+r(0,30);
        if(x<26 || (s>0 && x<62) || Math.abs(x-290)<4)continue;
        const p=V(x,.34,bank(x,s)+s*r(1.8,6.5));
        if(sin(x*.092+s)<-.25)tree(b,r,p,r(4,8)*(x<120&&s<0?.68:1),true);
        else b.oval(p,2,r(.8,2.3),1.8,0x548443,1,.35,0xe8d747,.62);
      }
    }
    scene.add(b.mesh(material));
    const bankMesh=edge.mesh(material);
    bankMesh.userData.edge=start;
    scene.add(bankMesh);
  }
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
    shelf(island,r,start,end,x=>islandBank(x,-s),s,true);
  }
  for(let i=0;i<18;i++)island.oval(V(r(23,32),.8,r(1.9,4.1)),r(.6,1.7),r(.45,1.01),1,0x698d36,1,.34,0xffdb51,.68);
  scene.add(island.mesh(material));
  willow(V(24,.71,5.62),1.02,0);
  willow(V(49,.72,9.3),1.24,-1.4);
  for(const [x,s,k] of [[64,-1,1],[91,1,1.47],[124,-1,1.27],[144,1,1],[183,1,1.32],[204,-1,1.3],[257,1,1],[268,1,1.31],[309,-1,1],[356,1,1.14],[403,-1,1.5]]){
    willow(V(x,.45,bank(x,s)+s*2.4),k,s<0?Math.PI:0);
  }
  const oak=new Brush();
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
  for(let i=0;i<53;i++){
    const p=V(r(-1,1.1),r(4.37,5.3),r(-5,.3));
    oak.oval(p,.72,.48,.72,mix(0x344726,0x899f33,r()),0,.48);
    for(let j=0;j<8;j++){
      const q=radial(p,j*2.4,.36,r(-.49,.01));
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
  scene.add(oak.mesh(material));
}
