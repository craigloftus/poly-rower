import { Brush, V, along, dice, mix, offset, radial } from './brush.js';
import { limb } from './tree.js';
import { bank, eyot } from './river.js';
import { reed } from './reeds.js';

// Flow runs towards increasing x. A fallen alder catches drift at the
// constriction just upstream of the confluence on the first side braid.
export const sill=625, head=.37;
const left=eyot(sill,1),right=bank(sill,1);
const weir=z=>sill+.27*Math.sin(z*1.57)+.14*Math.cos(z*3.7);
const notches=[1.91,4.81,5.46];
const low=z=>Math.min(...notches.map(k=>Math.abs(z-k)));
const crest=z=>head+.027*Math.sin(z*11)+Math.min(.22,low(z)*.71)-.053;
export const level=x=>head*Math.min(1,Math.max(0,(x-606)/9));

export function pond(){
  // The mesh meets both sloping shores below the grass. The upstream
  // transition tapers to the main river, leaving the navigation channel flat.
  const b=new Brush();
  let previous;
  for(let x=606;x<=sill;x+=.5){
    const h=level(x);
    const row=[V(x,h,eyot(x,1)-.3-6.1*h),V(x,h,bank(x,1)+.3+6.1*h)];
    if(previous)b.quad(previous[0],previous[1],row[1],row[0],0xffffff);
    previous=row;
  }
  return b;
}

export function dam(b){
  const r=dice(3791);
  const timber=mix(0x4a3935,0x856449,.48);
  // Earth and gravel packed into the core, with a broad apron downstream.
  function section(z){
    const x=weir(z),h=crest(z);
    return [V(x-.91,-.11,z),V(x-.32,h-.053,z),V(x+.24,h-.015,z),V(x+1.17,-.09,z)];
  }
  let prev;
  for(let z=left-1.65;z<right+1.8;z+=.105){
    const face=section(z);
    if(prev)for(let i=0;i<3;i++)b.quad(prev[i],prev[i+1],face[i+1],face[i],mix(0x362727,0x735134,r()));
    prev=face;
    const toe=offset(face[3],r(-.38,.24),.13,0);
    b.oval(toe,r(.14,.38),r(.10,.25),r(.16,.35),mix(0x514138,0xa18a73,r()));
    if(low(z)>.34){
      b.oval(offset(face[2],.04,-.05,.02),.33,r(.05,.21),.28,mix(0x414330,0x755938,r()));
      if(r()<.32)reed(b,r,offset(face[1],.05,-.08,0),r(.39,.89),false);
    }
  }
  limb(b,[V(625.96,.01,left-.59),V(625.69,.27,2.47),V(625.73,.23,4.1),V(625.49,.4,right+.69)],
    [.27,.195,.139,.061],timber,9);
  for(let i=0;i<173;i++){
    const z=r(left-.97,right+1);
    if(low(z)<.18)continue;
    const rad=r(.017,.066);
    const p=V(weir(z)+r(.71,1.31),r(-.077,.084),z);
    const mid=V(weir(z)+.17,crest(z)+r(-.07,.094),z+r(-.31,.31));
    const q=offset(mid,-r(.42,1.29),r(-.21,.13),r(-.62,.62));
    const bark=mix(0x423329,0xa48054,r());
    limb(b,[p,mid,q],[rad,rad*.87,rad*.49],bark,5);
    if(i%3===0)b.rod(mid,offset(mid,-.44,.21,.23),rad*.52,.009,bark,4);
    if(i%5===0)b.rod(q,offset(q,-.045,.004,0),rad*.53,.006,0xeec486,5);
  }
  // Tangled crosspieces follow the bank-to-bank log.
  for(let i=0;i<85;i++){
    const z=r(left-.67,right+.57),f=r(.13,.89);
    const p=V(weir(z)+f,crest(z)*(1-f*.71)+.045,z);
    const q=offset(p,r(-.34,.19),r(-.21,.14),r(.41,1.27));
    limb(b,[p,offset(along(p,q,.52),.15,.061,.04),q],[.028,.025,.011],mix(0x35282b,0xc19768,r()),4);
  }
  for(let j=0;j<104;j++){
    const x=r(610,624.44),s=j%2;
    const z=s?bank(x,1)-r(-.7,.27):eyot(x,1)+r(-.58,.25);
    reed(b,r,V(x,level(x)-.12,z),r(.82,1.91),j%3===0);
  }
  // Stripped poles below the flooded roots and a raft of trapped leaves.
  for(let i=0;i<22;i++){
    const p=V(r(621.62,624.7),head+.014,r(left+.22,right-.18));
    b.rod(p,offset(p,-r(.51,1.43),.008,r(-.49,.49)),.034,.009,mix(timber,0xe4b276,r()),5);
    for(let j=0;j<7;j++){
      const u=radial(p,j*2.4,r(.1,.51),.006);
      b.tri(u,offset(u,.09,0,.091),offset(u,.04,0,-.079),mix(0x967139,0xb8b946,r()));
    }
  }
}

// Small leaks through the notches, each dividing into threads on the apron.
export function spills(){
  const b=new Brush(),r=dice(7519);
  for(const centre of notches){
    for(let j=0;j<9;j++){
      const z=centre+r(-.14,.14),w=r(.012,.049);
      const colour=mix(0x568d87,0xfdf5d9,r());
      const x=weir(z);
      let prev;
      for(const [dx,y] of [[-.33,head+.006],[.22,head+.021],[.53,.31],[.73,.19],[1.06,.024],[1.39,.009]]){
        const p=V(x+dx,y,z+.034*Math.sin(dx*5+j)),q=offset(p,0,.001,w);
        if(prev)b.quad(prev[0],prev[1],q,p,colour);
        prev=[p,q];
      }
      for(let i=0;i<7;i++){
        const p=V(x+r(1.08,1.97),.013,z+r(-.31,.31));
        b.tri(p,offset(p,.068,0,-.027),offset(p,.14,0,.029),0xe3f2cd);
      }
    }
  }
  return b;
}
