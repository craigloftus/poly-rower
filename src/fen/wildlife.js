import { Group, MeshBasicMaterial, RingGeometry, Mesh, DoubleSide, MathUtils } from 'three/webgpu';
import { Brush, offset, V, dice } from './brush.js';
import { bank, cuts, eyot, heading } from './river.js';

const black=0x241e25, ivory=0xffe5b6;
function roe(parent,material,p,size,young,turn=young?-.95:-.21){
  const g=new Group();
  g.position.copy(p);
  g.scale.setScalar(size);
  g.rotation.y=turn;
  parent.add(g);
  const coat=young?0xbc6232:0x9f5731;
  const body=new Brush();
  const oval=(c,x,y,z,a,b,d)=>body.oval(V(x,y,z),a,b,d,c,1);
  oval(ivory,0,.726,-.02,.208,.229,.517);
  oval(coat,0,.81,-.022,.23,.278,.599);
  oval(coat,0,.828,-.395,.234,.301,.272);
  oval(ivory,0,.836,-.608,.138,.194,.085);
  body.rod(V(0,1.009,-.551),V(0,.868,-.714),.083,.019,coat);
  for(const s of [-1,1]){
    for(const side of [-1,1]){
      const fore=side===1;
      const x=s*.133,z=fore?.317:-.398;
      const top=V(x,.81,z),knee=V(x,.345,z-(fore?.017:.185)+s*.053);
      const ankle=V(x,.059,z+(fore?s*.092:-.082+s*.175));
      oval(coat,x,.715,z,.117,.222,fore?.139:.19);
      body.rod(top,knee,fore?.088:.123,.036,coat,7);
      body.rod(knee,ankle,.039,.022,0x693826);
      body.oval(knee,.043,.063,.043,0x75412d);
      body.oval(offset(ankle,0,-.034,.014),.041,.049,.062,black);
    }
    if(young)for(let i=0;i<12;i++){
      const z=-.43+i*.061,y=.877+.05*Math.sin(5*i);
      body.oval(V(s*(.219-.093*Math.abs(z)),y,z),.032,.027,.027,ivory);
    }
  }
  g.add(body.mesh(material));
  const n=new Brush(),h=new Brush();
  n.rod(V(0,0,0),V(0,-.52,.396),.19,.094,coat,8);
  n.rod(V(0,-.101,-.07),V(0,-.55,.332),.116,.059,ivory);
  n.oval(V(0,-.06,.027),.184,.179,.18,coat,1);
  const neck=n.mesh(material);
  neck.position.set(0,.899,.326);
  g.add(neck);
  h.oval(V(0,0,0),.136,.169,.146,coat,1);
  h.rod(V(0,-.042,.029),V(0,-.329,.181),.133,.068,coat,7);
  h.rod(V(0,-.09,-.046),V(0,-.354,.166),.081,.064,ivory);
  h.oval(V(0,-.341,.2),.074,.055,.068,black,1);
  for(const s of [-1,1]){
    h.oval(V(.113*s,-.066,.067),.031,.043,.037,black);
    h.oval(V(.136*s,-.059,.078),.008,.009,.009,ivory);
    const a=V(s*.063,.065,0),b=V(s*.202,.183,-.032),c=V(s*.257,.261,-.072);
    h.rod(a,b,.037,.066,coat);
    h.rod(b,c,.067,.001,coat);
    h.tri(offset(a,0,0,.041),offset(b,0,-.024,.068),c,0xfdd9a9);
  }
  const head=h.mesh(material);
  head.position.set(0,-.52,.396);
  neck.add(head);
  return t=>{
    const lift=young?1:MathUtils.smootherstep(Math.cos(t*.51-3.14),.34,.97);
    neck.rotation.order='YXZ';
    neck.rotation.x=-2.16*lift+.011*Math.sin(t*2.65);
    neck.rotation.y=-lift*(.26+.21*Math.sin(t*.87));
    head.rotation.x=1.37*lift;
    head.rotation.y=-.06+.3*lift*Math.sin(t*1.46);
    return lift;
  };
}

function kingfisher(scene,material){
  const b=new Brush();
  const blue=0x096386,cyan=0x11bbd7,ochre=0xf57b0c;
  const perch=V(-3.08,.79,2.41);
  const root=V(-2.3,.074,3.98);
  b.path([root,V(-2.52,.62,3.51),V(-2.9,.722,2.89),perch,V(-3.07,.6,2.08),V(-3,.44,1.94)],[.209,.14,.081,.067,.029,.003],0x554033,7);
  b.path([V(-3.07,.6,2.08),V(-3.08,.524,2.04),V(-3.08,.352,2.083)],[.033,.017,.003],0x61462f);
  for(let i=0;i<10;i++){
    b.oval(V(-2.94+i*.05,.793,2.9+.066*i),.084,.051,.077,0x94a72e);
  }
  scene.add(b.mesh(material));
  const bird=new Brush();
  bird.oval(V(0,.175,.02),.092,.139,.113,ochre,1);
  bird.rod(V(0,.22,.028),V(0,.017,.204),.09,.024,blue,8);
  bird.oval(V(0,.249,-.038),.1,.076,.084,ivory);
  for(const s of [-1,1]){
    bird.rod(V(s*.032,.118,0),V(s*.034,.057,-.028),.014,.01,ochre);
    bird.rod(V(s*.034,.057,-.028),V(s*.041,.054,-.076),.011,.005,ochre);
    bird.oval(V(s*.061,.183,.087),.049,.092,.096,blue,1);
    bird.rod(V(s*.081,.219,.058),V(s*.066,.112,.187),.04,.014,cyan);
  }
  const body=bird.mesh(material);
  body.position.copy(perch);
  body.scale.setScalar(1.09);
  scene.add(body);
  const h=new Brush();
  h.oval(V(0,0,0),.103,.084,.125,cyan,1);
  h.rod(V(0,-.023,-.073),V(0,-.037,-.293),.035,.001,black);
  for(const s of [-1,1]){
    h.oval(V(.092*s,-.014,0),.021,.044,.076,ochre);
    h.oval(V(.092*s,.007,-.042),.021,.028,.071,blue);
    h.oval(V(.103*s,.006,-.06),.018,.019,.021,black);
    h.oval(V(.118*s,.012,-.059),.005,.005,.006,ivory);
  }
  const head=h.mesh(material);
  head.position.set(0,.306,-.065);
  body.add(head);
  const wing=new Brush();
  wing.tri(V(0,0,0),V(.29,.036,.052),V(.18,-.03,.16),blue);
  wing.tri(V(.18,-.03,.16),V(.29,.036,.052),V(.38,-.046,.21),cyan);
  const wings=[wing.mesh(material),wing.mesh(material)];
  wings[1].scale.x=-1;
  for(const side of wings){
    side.position.set(0,.22,0);
    body.add(side);
  }
  return (t,x)=>{
    const d=Math.max(0,x-1.7);
    const f=Math.min(1,d*.45);
    head.rotation.y=.19*Math.sin(2*t)+.04;
    head.rotation.x=-.21*Math.sin(3*t);
    body.rotation.y=f*-1.19;
    body.rotation.x=-f*.33;
    for(const side of wings){
      side.visible=d>0;
      side.rotation.z=side.scale.x*Math.sin(t*31);
    }
    body.position.set(perch.x+d*1.89,perch.y+f*(.77+.31*Math.sin(d*1.32))+.88*Math.max(0,d-6),perch.z-f*3.8);
  };
}

function skein(scene,material){
  const r=dice(13),flock=[];
  const wing=new Brush();
  wing.tri(V(0,0,0),V(.63,.12,.11),V(.19,0,-.23),0x313447);
  wing.tri(V(.19,0,-.23),V(.63,.12,.11),V(1.21,-.016,.36),0x313447);
  const proto=wing.mesh(material);
  for(let i=-4;i<6;i++){
    const g=new Group(),a=proto.clone(),b=proto.clone();
    a.scale.x=-1;
    g.add(a,b);
    scene.add(g);
    flock.push({g,a,b,i,y:r(-.77,.77)});
  }
  return (t,x)=>{
    const reach=Math.round((x-31)/397);
    for(const {g,a,b,i,y} of flock){
      const d=(t*1.84)%156+i*1.25;
      g.position.set(117+reach*397+i*.68,18+Math.abs(i)*.55+y+Math.sin(d*.16),-74+(d+38)%156);
      a.rotation.z=-(b.rotation.z=.14+.28*Math.sin(t*4.8+i));
    }
  };
}

function rings(scene){
  const geo=new RingGeometry(.95,1,48);
  const waves=Array.from({length:3},()=>{
    const m=new Mesh(geo,new MeshBasicMaterial({color:0xffebc6,side:DoubleSide,transparent:true,depthWrite:false}));
    m.rotation.x=-Math.PI/2;
    scene.add(m);
    return m;
  });
  return (t,p,alpha)=>{
    for(const [i,m] of waves.entries()){
      const phase=(t*.55+i/3)%1;
      m.position.set(p.x,.013,p.z);
      m.scale.setScalar(.065+phase*.52);
      m.material.opacity=alpha*(1-phase);
    }
  };
}
// Quiet water just inside the island makes a refuge out of the line of
// the blades. One family can serve all the cuts, which are well separated.
function backwaters(scene,material){
  const swan=new Brush(),white=0xfff4d8;
  swan.oval(V(0,.14,0),.55,.231,.219,white,1);
  for(const s of [-1,1])swan.oval(V(-.12,.248,.141*s),.364,.199,.11,white,1);
  swan.path([V(.32,.19,0),V(.48,.47,0),V(.39,.77,0),V(.43,.95,0),V(.55,.99,0)],[.107,.069,.055,.057,.071],white,7);
  swan.oval(V(.55,.98,0),.117,.076,.078,white,1);
  swan.oval(V(.624,.996,0),.067,.047,.071,black);
  swan.rod(V(.64,.97,0),V(.77,.933,0),.045,.018,0xf58c2d);
  const cygnet=new Brush();
  cygnet.oval(V(0,.078,0),.216,.131,.117,0xb6a798,1);
  cygnet.oval(V(.147,.225,0),.086,.092,.087,0xd5c3a8,1);
  cygnet.rod(V(.19,.213,0),V(.29,.191,0),.043,.021,0x474953);
  const family=[swan.mesh(material),cygnet.mesh(material)];
  family.push(family[1].clone(),family[1].clone());
  const otter=new Brush(),fur=0x55392d;
  otter.oval(V(0,.005,0),.48,.145,.16,fur,1);
  otter.oval(V(.38,.114,0),.161,.132,.15,fur,1);
  otter.oval(V(.475,.081,0),.122,.084,.117,0xb07a51);
  otter.oval(V(.566,.125,0),.046,.035,.041,black);
  for(const s of [-1,1]){
    otter.oval(V(.312,.209,s*.104),.046,.051,.038,fur);
    otter.oval(V(.49,.166,s*.093),.018,.02,.018,black);
  }
  otter.rod(V(-.37,0,0),V(-.92,-.025,.177),.081,.018,fur);
  const swimmer=otter.mesh(material),trail=rings(scene);
  scene.add(...family,swimmer);
  const seed=Math.random()*20;
  return (t,x)=>{
    const cut=cuts.find(([a,b])=>a-85<x && x<b+28);
    const young=cut && (cut[0]%3)!==0;
    family.forEach(m=>m.visible=!!young);
    swimmer.visible=!!cut&&!young;
    trail(t,swimmer.position,0);
    if(!cut)return;
    const [a,b,s]=cut;
    const mid=(a+b)*.5;
    const phase=t*(young?.082:.25)+seed+a;
    const u=mid+Math.sin(phase)*7;
    const direction=Math.atan2(s*Math.sin(phase)*.29,Math.cos(phase));
    const place=(m,i)=>{
      const d=i*(young?.67:0);
      const k=u-d*Math.cos(direction);
      const y=young?.013*Math.cos(t*2+i):-.44*MathUtils.smootherstep(Math.cos(phase*3),.21,.76);
      m.position.set(k,y,eyot(k,-s)-s*(1.85+.46*Math.sin(phase+i*2)));
      m.rotation.y=-heading(k)-direction;
    };
    if(young)family.forEach(place);
    else place(swimmer,0);
    const lead=young?family[0]:swimmer;
    trail(t,lead.position,.51+lead.position.y);
  };
}

export function wildlife(scene,material){
  const swim=backwaters(scene,material);
  const doe=roe(scene,material,V(2.1,0,-4.96),1.20,false);
  const calf=roe(scene,material,V(2.54,.205,-6.05),.78,true);
  const bird=kingfisher(scene,material),birds=skein(scene,material);
  const sip=rings(scene),port=rings(scene),starboard=rings(scene);
  const splash=V(1.88,0,-3.86);
  const other=[84,243,316,727,1443,2042,2653,3096,3402,3859,4316,4580].map((x,i)=>{
    const s=i%2?1:-1;
    return roe(scene,material,V(x,0,bank(x,s)-s*.38),1.08,false,s===1?Math.PI:0);
  });
  return (t,x,shell,boat)=>{
    swim(t,x);
    calf(t); bird(t,x);birds(t,x);
    sip(t,splash,1-doe(t));
    for(const play of other)play(t+x*.11);
    const opacity=shell.visible?1:0;
    port(t,shell.localToWorld(boat.bladeL.clone()),opacity*MathUtils.smootherstep(.18-boat.bladeL.y,0,.15));
    starboard(t,shell.localToWorld(boat.bladeR.clone()),opacity*MathUtils.smootherstep(.18-boat.bladeR.y,0,.15));
  };
}
