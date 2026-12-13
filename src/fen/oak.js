import { V, along, offset, radial, mix, dice } from './brush.js';
import { limb, tuft, spray } from './tree.js';
import { at } from './land.js';

const bark=0x584638;

// Short, eased bends leave a broad plane between the knuckles.
function arm(b,points,radii,sides){
  const path=[points[0]], widths=[radii[0]];
  for(let i=1;i<points.length-1;i++){
    for(const sign of [-1,1]){
      path.push(along(points[i],points[i+sign],.14));
      widths.push(radii[i]*.92+radii[i+sign]*.08);
    }
  }
  path.push(points.at(-1));
  widths.push(radii.at(-1));
  limb(b,path,widths,bark,sides);
}

// A broad, low fork over the eroded bank. The roots on the river side
// turn down through the gravel, those behind it run along the slope.
function stool(b,r){
  const foot=V(-1.72,.08,-4.77);
  const neck=V(-1.46,1.47,-4.57);
  const fork=V(-1.28,2.19,-4.43);
  const crotch=V(-1.57,3.57,-4.97), bole=V(-1.01,4.06,-4.67);
  const leader=V(-.79,5.45,-4.52);
  arm(b,[offset(foot,0,-.43,0),foot,V(-1.65,.61,-4.61),neck,fork,V(-1.67,2.97,-4.67),
    crotch,bole,V(-.66,4.87,-4.48),leader],[.85,.79,.65,.55,.56,.41,.43,.38,.34,.32],12);
  for(let j=0;j<11;j++){
    const a=j*2.4,run=r(1.45,2.28);
    const root=radial(neck,a,.34,r(-.68,.39));
    const heel=radial(foot,a+.16,.61,r(.33,.71));
    const toe=radial(foot,a,run*.69);
    const end=radial(foot,a-.23,run);
    toe.y=Math.max(-.06,at(toe.x,toe.z,-1)+.04);
    end.y=at(end.x,end.z,-1)-.12;
    const width=r(.16,.31);
    limb(b,[root,heel,toe,end],[.12,width,width*.49,.023],mix(bark,0x877953,r(0,.33)),6);
    const split=radial(toe,a+.76,.78);
    split.y=at(split.x,split.z,-1)-.06;
    limb(b,[along(heel,toe,.61),toe,split],[width*.52,width*.37,.02],bark,5);
  }
  // The flutes narrow up the bole, twisting across the old branch collar.
  const grain=dice(271);
  for(let i=0;i<10;i++){
    const a=i*.628+grain(-.06,.06);
    const toe=radial(foot,a,.73,.13);
    const hip=radial(V(-1.65,.61,-4.61),a+.09,.64);
    const waist=radial(along(neck,fork,.21),a+.31,grain(.47,.56));
    const ridge=radial(fork,a+.27,.514);
    const end=radial(along(fork,crotch,.48),a+.14,.29);
    const base=mix(0x423230,0x735d46,grain(.09,.61));
    limb(b,[toe,hip,along(hip,waist,.39),waist,ridge,end],
      [.18,.14,.096,grain(.051,.127),.073,.024],base,5);
  }
  // A weathered scar where a river-facing limb broke away.
  const scar=V(-1.7,1.98,-4.01);
  limb(b,[neck,offset(scar,.14,-.15,-.13),scar],[.31,.248,.195],0x5e473a,9);
  limb(b,[scar,offset(scar,-.031,.024,.027)],[.174,.14],0x80634a,9);
  limb(b,[offset(scar,-.016,.02,.012),offset(scar,-.043,.037,.053)],[.139,.113],0x292328,7);
  return {fork,crotch,bole,leader};
}

// A folded blade with broad lobes on each side of the midrib.
// Only the most exposed outer tips need this silhouette.
function leafTip(b,root,angle,size,colour){
  const end=radial(root,angle,size*.58,-size);
  const ridge=along(root,end,.51);
  for(const sign of [-1,1]){
    const face=sign<0?colour:mix(colour,0xffdf68,.34);
    const edge=(f,w)=>radial(along(root,end,f),angle+sign*1.57,size*w,.04);
    const base=edge(.22,.29), cleft=edge(.48,.17), lobe=edge(.66,.33);
    b.tri(root,base,ridge,face,.58);
    b.tri(base,cleft,ridge,face,.65);
    b.tri(cleft,lobe,ridge,face,.65);
    b.tri(lobe,end,ridge,face,.73);
  }
}

function fringe(b,r,p,theta,scale,leaf){
  const fork=radial(p,theta,scale*r(.48,.83),-scale*r(.37,.62));
  const tip=radial(fork,theta+.61,scale*r(.24,.41),-scale*r(.21,.42));
  limb(b,[p,fork,tip],[.032,.023,.007],0x494030,4);
  const tint=mix(leaf,0xb9bc38,r(.21,.67));
  for(let j=-1;j<=1;j++){
    const root=j===0?tip:fork;
    const a=theta+j*1.16;
    const end=radial(root,a,r(.15,.32),r(-.24,.07));
    spray(b,r,root,end,.185,tint,3);
    leafTip(b,end,a,r(.14,.26),tint);
    leafTip(b,along(root,end,.38),a+1.24,r(.13,.23),leaf);
  }
}

// Shoots grow in loose fans from the outside of each branch. Give a
// backlit edge to each branch while retaining cool pockets underneath.
function fan(b,r,p,a,size){
  const edge=dice(Math.floor(p.x*762+p.y*439+p.z*98));
  const light=Math.min(1,Math.max(0,(p.y-3.7)*.145+.19*Math.cos(a)+r(-.08,.32)));
  const leaf=mix(0x284a3a,0x98ab36,light);
  tuft(b,r,p,size*1.07,.75*size,size*.87,leaf,2);
  for(let j=0;j<5;j++){
    const theta=a+j*2.4;
    const tip=radial(p,theta,size*r(.72,1.13),size*r(-.45,.47));
    const scale=size*r(.39,.72);
    const tint=mix(leaf,0xc3c441,r(.01,.33));
    tuft(b,r,tip,scale*1.16,scale*r(.61,1.01),scale,tint,j>1?0:1);
    if(j%2===0)fringe(b,edge,tip,theta,scale,tint);
  }
}

// The large boughs have unequal reaches, with a dip and a second lift.
// Smaller forks take their bearings from the last turn of their parent.
function bough(b,r,points,radius,width){
  const end=points.at(-1), elbow=points.at(-2);
  const a=Math.atan2(end.z-elbow.z,end.x-elbow.x);
  const radii=[1,.82,.62,.39,.16].map(f=>radius*f);
  arm(b,points,radii,9);
  fan(b,r,end,a,width);
  for(const sign of [-1,1]){
    const j=sign<0?2:3;
    const base=along(points[j],along(points[j-1],points[j+1],.5),.14);
    const angle=a+sign*r(.68,1.48);
    const tip=radial(base,angle,r(1.08,2.03)*width,r(.48,1.64)*width);
    const knee=radial(along(base,tip,.44),angle+1.57,sign*.31,-.27);
    const lift=radial(along(knee,tip,.56),angle,.13,.22);
    arm(b,[base,knee,lift,tip],[radius*.49,.104,.071,.019],6);
    fan(b,r,tip,angle,width*r(.73,1.06));
    const twig=radial(knee,angle+sign*.88,.63,r(-.49,.13));
    limb(b,[along(knee,along(base,lift,.5),.14),twig],[.051,.014],bark,5);
    for(let k=-1;k<=1;k++){
      const hue=mix(0x37533a,0x95a53b,r());
      spray(b,r,twig,radial(twig,angle+k*.76,r(.26,.56),r(-.38,.22)),.124,hue,6);
    }
  }
}

export function oldOak(b){
  const r=dice(4701);
  const {fork,crotch,bole,leader}=stool(b,r);
  const shoulder=V(-.73,3.04,-3.84);
  // Two low arms frame the launch and reach out over open water.
  bough(b,r,[fork,shoulder,V(-.15,3.24,-3.02),V(.66,3.88,-2.69),V(2.21,4.51,-2.58)],.36,1.05);
  bough(b,r,[shoulder,V(-.64,3.79,-3.48),V(-.87,4.37,-2.1),V(-.08,4.92,-1.64),V(.23,5.38,-1.18)],.28,1.04);
  // The heavier landward arms are older and spread farther from the bole.
  bough(b,r,[crotch,V(-2.74,4.01,-4.63),V(-3.82,3.79,-4.68),V(-4.72,4.48,-4.11),V(-6.14,4.67,-4.28)],.31,1.18);
  bough(b,r,[crotch,V(-1.77,4.39,-5.89),V(-2.22,4.73,-6.83),V(-1.84,5.54,-7.79),V(-2.68,5.83,-8.77)],.286,1.32);
  bough(b,r,[bole,V(.15,4.82,-4.46),V(1.61,4.79,-4.89),V(2.33,5.76,-4.3),V(3.72,6.14,-4.66)],.32,1.29);
  bough(b,r,[leader,V(-1.59,6.04,-4.77),V(-2.61,6.47,-4.32),V(-3.31,7.13,-4.72),V(-4.18,7.43,-4.2)],.24,1.32);
  bough(b,r,[leader,V(-.33,6.29,-4.04),V(-.64,6.91,-3.29),V(.17,7.42,-2.4),V(.53,7.37,-1.26)],.247,1.27);
  bough(b,r,[leader,V(-.46,6.47,-5.11),V(.48,6.97,-5.32),V(.62,7.67,-5.71),V(1.62,8.11,-5.74)],.263,1.51);
}
