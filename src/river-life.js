import * as THREE from 'three';
import { placeSite, CHUNK } from './course.js';
import { sitesBetween } from './river-route.js';
import { sails, wheel } from './landmarks.js';
import { group, oval, rod, trim, oak } from './river-models.js';
import { batchScenery } from './static-batch.js';

// Bake each rigid piece separately so even a many-spoked wheel is one draw.
const bake = g => batchScenery(g, Infinity, true);
const ink = 0x251e1a;
const cream = 0xffe8be;

function deer(parent, x, size, stag) {
  const coat = stag ? 0xb26033 : 0xce803d;
  const g = group(parent,x,.78,0,stag ? -.52 : Math.PI+.32);
  g.scale.setScalar(size);
  oval(g,coat,0,1.14,0,.92,.45,.36,1);
  oval(g,cream,-.76,1.26,0,.18,.24,.27,1);
  oval(g,coat,-.9,1.37,0,.19,.09,.1).rotation.z=-.53;
  for (const s of [-1,1]) {
    for (const sign of [-1,1]) {
      const z=s*.19, hip=.55*sign, knee=hip+sign*.1, hoof=knee+s*.11;
      oval(g,coat,hip,1,z,.27,.41,.17,1);
      rod(g,coat,[hip,1,z],[knee,.54,z],.16,.067);
      rod(g,oak,[knee,.54,z],[hoof,.08,z],.066,.046);
      oval(g,ink,hoof+.026,.055,z,.106,.085,.074);
    }
    if (!stag) for (let i=0;i<7;i++) {
      oval(g,cream,-.49+i*.14,1.24+.08*(i%2),s*(.32-.052*(i%2)),.06,.056,.058);
    }
  }
  bake(g);
  const neck=group(g,.54,1.25,0);
  rod(neck,coat,[0,0,0],[.39,.88,0],.31,.16);
  rod(neck,cream,[.21,.06,0],[.49,.79,0],.13,.085);
  const head=group(neck,.41,.94,0,-.42);
  oval(head,coat,0,0,0,.31,.26,.217,1);
  rod(head,coat,[.08,0,0],[.45,-.12,0],.2,.115);
  oval(head,cream,.29,-.165,0,.22,.09,.128,1);
  oval(head,ink,.46,-.09,0,.09,.075,.115,1);
  for(const s of [-1,1]) {
    oval(head,ink,.14,.05,s*.176,.053,.057,.04,1);
    oval(head,trim,.16,.063,s*.206,.016,.015,.013);
    oval(head,coat,-.08,.26,.26*s,.105,.235,.1,1).rotation.x=s*.8;
    oval(head,cream,-.015,.26,.26*s,.062,.18,.07).rotation.x=s*.8;
    if (!stag) continue;
    const a=[-.18,.49,.22*s], b=[-.28,.69,.47*s];
    rod(head,oak,[-.085,.14,.095*s],a,.057,.044);
    rod(head,oak,a,b,.045,.035);
    rod(head,oak,b,[-.29,1,.61*s],.035,.01);
    rod(head,oak,a,[.08,.81,.27*s],.037,.009);
    rod(head,oak,b,[-.06,.98,.42*s],.034,.009);
  }
  bake(neck);
  return t => {
    const dip = THREE.MathUtils.smootherstep(Math.sin(.94*t+(stag ? -1 : 1.7)), -.45,.74);
    neck.rotation.z=-1.95*dip+.035*Math.sin(t*3);
    neck.rotation.y=-.3+.29*Math.cos(1.3*t);
  };
}

function beaver(g) {
  const body = group(g);
  body.name = 'subject';
  const fur=0x76412b;
  oval(body,0x493125,-.9,.015,0,.51,.065,.24,1);
  oval(body,fur,-.12,.026,0,.74,.36,.41,1);
  oval(body,fur,.52,.19,0,.42,.36,.35,1);
  for(const s of [-1,1]) {
    oval(body,fur,.35,.46,.21*s,.099,.128,.105,1);
    oval(body,0xbb7851,.398,.49,.23*s,.064,.072,.073);
    oval(body,ink,.71,.33,.26*s,.071,.081,.059,1);
    oval(body,trim,.735,.36,.301*s,.023,.021,.016);
    oval(body,0xd99a65,.82,.175,.115*s,.18,.133,.135,1);
    oval(body,trim,.945,.074,.046*s,.036,.078,.041);
    for(const y of [.14,.21]) rod(body,oak,[.9,y,.14*s],[.81,y+.025,.45*s],.013,.004);
  }
  oval(body,ink,.966,.26,0,.086,.071,.109,1);
  bake(body);
  let ripple=-1;
  return (t,fx) => {
    const a=t*.49;
    body.position.set(2.65*Math.sin(a),.034+.034*Math.sin(t*4),3.76+1.04*Math.cos(a));
    body.rotation.y=Math.atan2(1.04*Math.sin(a),2.65*Math.cos(a));
    if (t<ripple || t-ripple>.38) {
      fx.ring(body.getWorldPosition(new THREE.Vector3()),.24,.57,1.52);
      ripple=t;
    }
  };
}

function fish(g) {
  const body=group(g);
  oval(body,0x367e80,0,0,0,.57,.21,.16,1);
  oval(body,0xffc986,.04,-.07,0,.47,.158,.165,1);
  oval(body,0x3c6459,-.06,.095,0,.44,.15,.144,1);
  for(const s of [-1,1]) {
    oval(body,0xe77539,-.54,.1*s,0,.21,.092,.049).rotation.z=-s*.62;
    oval(body,ink,.35,.048,.123*s,.052,.055,.038,1);
    oval(body,0xe77539,.05,-.096,s*.16,.16,.066,.04).rotation.z=.48;
    for (let i=0;i<5;i++) oval(body,oak,i*.106-.27,.069+.038*(i%2),s*.15,.026,.026,.025);
  }
  oval(body,0xbf572e,-.08,.212,0,.19,.11,.042);
  bake(body);
  let previous=2;
  return (t,fx) => {
    const u=t<0 ? 2 : (t%4.6)/1.18;
    body.visible=u<1;
    body.position.set(4.2*(u-.5),6.6*u*(1-u)-.19,.54*Math.sin(u*Math.PI));
    body.rotation.z=Math.atan2(6.6*(1-2*u),4.2);
    if (t>=0 && (u<previous || (previous<1 && u>=1))) {
      const pos=g.localToWorld(new THREE.Vector3(u<1 ? -2:2,0,0));
      fx.splash(pos,14,1.16);
      fx.ring(pos,.18,1.08,2.35);
      fx.ring(pos,.04,.74,1.7);
    }
    previous=u;
  };
}

function kingfisher(g) {
  const bird=group(g);
  bird.name = 'subject';
  const blue=0x0555a1, cyan=0x08afca, orange=0xfa731a;
  oval(bird,blue,0,0,0,.39,.234,.22,1);
  oval(bird,orange,.104,-.079,0,.327,.195,.213,1);
  oval(bird,cyan,-.08,.116,0,.31,.149,.18,1);
  oval(bird,blue,-.41,.024,0,.23,.057,.156,1);
  oval(bird,blue,.256,.182,0,.25,.219,.229,1);
  oval(bird,cyan,.243,.28,0,.233,.144,.21,1);
  oval(bird,trim,.393,.045,0,.127,.105,.16,1);
  rod(bird,ink,[.43,.17,0],[.91,.145,0],.081,.004);
  for(const s of [-1,1]) {
    oval(bird,orange,.229,.125,.207*s,.11,.074,.027,1);
    oval(bird,trim,.124,.097,.18*s,.064,.082,.033);
    oval(bird,ink,.357,.216,.197*s,.054,.053,.04,1);
    oval(bird,trim,.372,.231,.229*s,.012,.013,.01);
    rod(bird,orange,[.05,-.19,.09*s],[.16,-.29,.09*s],.029);
  }
  bake(bird);
  const wings=[-1,1].map(s=>{
    const wing=group(bird,0,.06,s*.16);
    oval(wing,blue,-.08,0,.225*s,.22,.075,.33,1);
    for(let j=0;j<4;j++) {
      oval(wing,j===3 ? cyan : blue,-.28+j*.092,0,(.47-j*.029)*s,.078,.046,.3,1).rotation.y=-s*.31;
    }
    return bake(wing);
  });
  let diving=false;
  return (t,fx)=>{
    const u=t<0 ? 1 : Math.min(1,(t%7.6)/3.8);
    const angle=2*Math.PI*u;
    const flying=Math.min(1,Math.sin(Math.PI*u)*6);
    bird.position.set(2.65*Math.sin(angle),1.86-1.62*Math.sin(Math.PI*u)**6+.47*Math.sin(angle)**2,1.58+2.66*(1-Math.cos(angle)));
    bird.rotation.order='YXZ';
    bird.rotation.y=-angle-.38*(1-flying);
    bird.rotation.z=.66*(1-flying)-.63*Math.sin(angle)**3*Math.sin(Math.PI*u);
    wings.forEach((wing,i)=>{
      const s=i ? 1 : -1;
      wing.rotation.order='YXZ';
      wing.rotation.y=-1.31*s*(1-flying);
      wing.rotation.x=s*(.36*(1-flying)+.91*flying*Math.sin(t*32));
      wing.scale.z=.44+.56*flying;
    });
    if (!diving && bird.position.y<.38) {
      const pos=bird.getWorldPosition(new THREE.Vector3());
      pos.y=0;
      fx.ring(pos,.14,.96);
      fx.splash(pos,7,.69);
    }
    diving=bird.position.y<.38;
  };
}

const animate = {
  fish, beaver, kingfisher,
  deer(g) {
    const stag=deer(g,-1.37,1.23,true), fawn=deer(g,1.56,.79,false);
    return t=>{ stag(t); fawn(t); };
  },
  wheel(g) {
    wheel(g);
    bake(g);
    g.position.set(1,2.8,6.8);
    return t=>{ g.rotation.z=-t*.4; };
  },
  sails(g) {
    sails(g);
    bake(g);
    g.position.set(0,9.7,3.86);
    return t=>{ g.rotation.z=t*.24; };
  },
};

// At most one nearby instance of each type. Keep the six small rigs across
// chunk changes and start the wildlife action as it enters the chase view.
export class RiverLife {
  constructor(scene, fx) {
    this.scene=scene;
    this.fx=fx;
    this.rigs=new Map();
  }

  subjectPosition(type, out) {
    return this.rigs.get(type).subject.getWorldPosition(out);
  }

  update(dist,time) {
    const index=Math.floor(dist/CHUNK);
    if (index!==this.index) {
      this.index=index;
      this.nearby=sitesBetween(index*CHUNK-160,(index+1)*CHUNK+620).filter(s=>s.motion);
    }
    for (const rig of this.rigs.values()) rig.root.visible=false;
    for (const site of this.nearby) {
      const type=site.motion, ahead=site.at-dist;
      const mill=type==='wheel' || type==='sails';
      if (ahead < (mill ? -160 : -62) || ahead > (mill ? 620 : 125)) continue;
      if (!this.rigs.has(type)) {
        const root=group(this.scene);
        const move=animate[type](group(root));
        root.traverse(m=>m.layers.enable(1));
        this.rigs.set(type,{root,move,subject:root.getObjectByName('subject')});
      }
      const rig=this.rigs.get(type);
      if (site.at!==rig.at) {
        placeSite(rig.root,site);
        rig.at=site.at;
        rig.start=null;
      }
      rig.root.visible=true;
      if (type==='fish' || type==='kingfisher') {
        if (ahead<=32 && rig.start===null) rig.start=time;
        rig.move(rig.start===null ? -1 : time-rig.start,this.fx);
      } else {
        rig.move(time,this.fx);
      }
    }
  }
}
