import { barWidth } from './shore.js';
import { V, mix, offset, radial, along, dice, tau } from './brush.js';
import { bank, centre, channel, heading, survey } from './river.js';
import { ground, at } from './land.js';
import { limb } from './tree.js';

// Search the reach for a gently sloping shelf, away from the mouths of cuts.
// The same survey places the wood, its perch and the inspector camera.
export function shelfSite(start,span,seed){
  const r=dice(start*89+seed);
  let best,score=-Infinity;
  for(let i=0;i<18;i++){
    const x=Math.floor(start+r(.1,.9)*span),s=r()<.5?-1:1;
    const z=bank(x,s),d=s*(z-centre(x));
    const slope=(bank(x+2,s)-bank(x-2,s))*.25;
    const curve=Math.abs(bank(x-2,s)+bank(x+2,s)-2*z);
    const fit=r()-.63*Math.abs(slope)-.31*curve-.22*Math.abs(d-6.65)
      -(channel(x)?.[2]===s?8:0)-(barWidth(x,s)>.05?5:0)-(s<0&&Math.abs(survey(x)-1531)<31?6:0);
    if(fit>score){score=fit;best={x,z,s,slope};}
  }
  return best;
}

export function snagSite(i){
  const site=shelfSite(68+i*218,201,8421);
  const {x,z,s}=site;
  const r=dice(x*919);
  const high=r(3.45,6.86);
  const knee=V(x+r(-.45,.45),high*.59,z+s*.06);
  const fork=offset(knee,r(-.76,.71),high*r(.08,.18),-s*.47);
  const lean=fork.x>=knee.x?1:-1;
  const perch=V(fork.x+lean*r(.42,1.43),high,z-s*r(1.49,2.03));
  return {...site,knee,fork,perch,lean};
}

// Pale radial fractures show through a dark collar of bark.
function fracture(b,r,p,axis,radius){
  const normal=axis.clone().normalize();
  const u=normal.clone().cross(Math.abs(normal.y)>.89?V(1,0,0):V(0,1,0)).normalize();
  const v=normal.clone().cross(u);
  const foot=p.clone().addScaledVector(normal,radius*.055);
  for(let j=0;j<12;j++){
    const rim=a=>foot.clone().addScaledVector(u,Math.cos(a)*radius).addScaledVector(v,Math.sin(a)*radius);
    const l=rim(j*tau/12),h=rim((j+1)*tau/12);
    const tip=along(l,h,.32).addScaledVector(normal,r(.08,j%3?1.14:2.27)*radius);
    const c=mix(0x9a6945,0xffde91,r());
    b.tri(foot,l,h,c);
    b.tri(l,tip,h,mix(0x403538,c,.41));
    b.tri(l,tip,along(foot,h,.59),c);
  }
}

export function snag(b,site){
  const {x,s,z,knee,fork,perch,lean}=site;
  const r=dice(x*521);
  const bark=mix(0x483b35,0x927963,r());
  const base=V(x,ground(x,s,.81)-.16,z+s*.81);
  const crotch=along(base,knee,.42);
  crotch.x+=.19;
  const stump=offset(fork,-lean*r(.21,1.12),r(.64,2.25),s*.54);
  limb(b,[offset(base,0,-.46,0),base,crotch,knee,fork,stump],[.55,.46,.33,.24,.2,.126],bark,10);
  fracture(b,r,stump,stump.clone().sub(fork),.119);
  for(let j=0;j<8;j++){
    const toe=radial(base,j*2.4,r(.91,1.67));
    toe.y=at(toe.x,toe.z,s)-.14;
    const elbow=along(base,toe,.53);
    elbow.y+=.13;
    limb(b,[along(base,crotch,.62),elbow,toe],[.19,.12,.028],bark,5);
  }
  // A nearly horizontal last length gives the bird a real gripping surface.
  const shoulder=offset(along(fork,perch,.56),-.19*lean,.24,s*.11);
  const rest=offset(perch,-.29*lean,-.067,s*.218);
  const stub=offset(perch,.23*lean,-.046,-s*.172);
  const tip=offset(stub,lean*r(.21,.52),r(-.12,.16),-s*.126);
  const pale=0x9a8066;
  limb(b,[fork,shoulder,along(shoulder,rest,.69),rest,offset(perch,0,-.048,0),stub,tip],
    [.165,.127,.089,.069,.054,.049,.032],pale,8);
  fracture(b,r,tip,tip.clone().sub(stub),.031);
  const twig=offset(tip,-.02,.097,s*.17);
  limb(b,[stub,twig,offset(twig,.18*lean,.113,-s*.047)],[.028,.016,.003],pale,5);
  b.rod(twig,offset(twig,-.083,.16,.036),.012,.002,bark);
  const splinter=offset(shoulder,-.13,.36,s*.207);
  limb(b,[along(fork,shoulder,.8),shoulder,splinter],[.085,.063,.033],bark,6);
  fracture(b,r,splinter,splinter.clone().sub(shoulder),.034);
  const count=Math.floor(r(4,9));
  for(let j=0;j<count;j++){
    const root=along(crotch,knee,r(.03,1));
    const angle=x+j*2.4;
    const elbow=radial(root,angle,r(.36,1.03),r(.18,.64));
    const end=radial(elbow,angle+.34,r(.28,1.13),r(.14,1.43));
    const pale=mix(bark,0xd3c1a3,r(.14,.7));
    limb(b,[root,elbow,end],[.115,.071,.028],pale,6);
    if(j%3===0)fracture(b,r,end,end.clone().sub(elbow),.025);
    else{
      const spur=radial(end,angle-.47,.46,.54);
      limb(b,[along(elbow,end,.43),spur,offset(spur,.18,.42,.04)],[.044,.023,.006],pale,5);
      const spur2=radial(end,angle+1,.46,.21);
      b.rod(along(elbow,end,.81),spur2,.032,.011,pale,5);
      for(const p of [spur,spur2,end]){
        const twig=radial(p,angle+r(-1,1),r(.13,.57),r(.1,.49));
        limb(b,[p,twig,radial(twig,angle+.26,.12,r(.08,.28))],[.017,.009,.002],pale,5);
        b.rod(twig,radial(twig,angle-1.3,.16,.14),.008,.002,pale,4);
      }
    }
  }
}

export const logSite=(i,wet)=>shelfSite(i*132+(wet?18:69),59,wet?127:461);
export function fallen(b,site,depth){
  const {x,z,s,slope}=site,wet=!!depth;
  const r=dice(731*x+s);
  const thickness=r(.15,.225);
  const run=r(2.66,4.55);
  const axis=V(1,0,wet?Math.tan(heading(x))*.6+slope*.4:slope).normalize();
  const place=f=>{
    const p=V(x,0,z+s*(wet?-2.25:.73)).addScaledVector(axis,(f-.5)*run);
    p.z+=s*(f-.5)*.63;
    if(wet){
      const margin=Math.max(4.18,Math.min(s*(p.z-centre(p.x)),s*(bank(p.x,s)-centre(p.x))-1.52));
      p.z=centre(p.x)+s*margin;
      p.y=-depth(p.x,p.z);
    }else p.y=at(p.x,p.z,s);
    return p;
  };
  const path=[0,.24,.48,.72,1].map(place);
  // Size the trunk to the shallowest gravel beneath it. Bury the underside
  // in the bed while leaving room for the broken ends below the surface.
  const radius=wet?Math.min(thickness,...path.map(p=>(-p.y-.07)/1.88)):thickness;
  for(const p of path)p.y+=radius*(wet?.55:.78);
  const colour=wet?0x513522:0x604031;
  limb(b,path,[1.17,1,.94,.78,.69].map(k=>radius*k),colour,9);
  fracture(b,r,path[4],path[4].clone().sub(path[3]),radius*.64);
  for(let i=0;i<8;i++){
    const q=offset(path[0],r(-.64,-.34),r(-.21,.29),r(-.51,.51));
    if(wet)q.y=Math.min(q.y,-.12);
    limb(b,[path[0],q,offset(q,-.21,r(-.15,.07),r(-.29,.29))],[.093,.045,.008],colour,5);
  }
  for(let i=0;i<4;i++){
    const p=along(path[i],path[i+1],r(.11,.82));
    const q=offset(p,r(.07,.42),wet?.095:r(.21,.56),(i%2?1:-1)*r(.23,.57));
    if(wet)q.y=Math.min(q.y,-.15);
    limb(b,[p,q,offset(q,.19,.059,r(-.13,.22))],[.078,.049,.015],colour,5);
    if(wet)continue;
    for(let k=0;k<6;k++){
      const moss=along(path[i],path[i+1],r());
      moss.y+=radius*(.94-.08*i);
      b.oval(moss,r(.08,.21),.061,.11,mix(0x49602f,0xabac44,r()));
    }
    if(i===1)for(let j=0;j<5;j++){
      const cap=offset(p,j*.077,.07*Math.sin(j*2),-s*.156);
      b.oval(cap,.097,.033,.104,0xe2b776);
      b.oval(offset(cap,0,.018,0),.086,.029,.093,0xa56231);
    }
  }
}

// The bed streams in five metre sections and the shore in thirties.
// Also return a neighbour that overlaps this section, for clearing plants.
export function nearbyLog(start,length,wet){
  const index=Math.max(0,Math.round((start+length*.5-(wet?47:98))/132));
  const site=logSite(index,wet);
  if(site.x>start+length+6)return;
  if(site.x>=start-6)return site;
}

export function standing(b,start){
  const i=Math.floor(start/218);
  for(const k of [i-1,i]){
    if(k<0)continue;
    const site=snagSite(k);
    if(site.x>=start&&site.x<start+30)snag(b,site);
  }
}
