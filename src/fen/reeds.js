import { barWidth } from './shore.js';
import { V, along, dice, mix, radial, offset, tau } from './brush.js';
import { bank, broad, centre, meadow } from './river.js';
import { ground } from './land.js';

// Phragmites spreads from rhizomes. Interlocking tongues grow out from the
// wet bank, breaking up into scattered shorter shoots at the open-water edge.
export function reedCover(x,s){
  const sheltered=s*(bank(x-3,s)+bank(x+3,s)-2*bank(x,s));
  const band=.56*Math.sin(x*.135+2*s)+.29*Math.cos(x*.39-s)+.14*Math.sin(x*.84);
  return Math.max(0,Math.min(1,band+.46*broad(x)+.21*meadow(x)-.4-.11*sheltered));
}

export function reed(b,r,root,h,seedHead){
  const a=r(0,tau),dry=r()<.19;
  const c=dry?0xbd904d:mix(0x547544,0xb6b541,r());
  const tip=offset(root,h*r(.06,.23),h,r(-.15,.15));
  const lip=along(root,tip,.58);
  lip.x-=h*.045;
  // Flex increases up the culm. Fold the leaves over a lighter midrib.
  const stem=mix(c,0xffdda0,.47);
  for(const turn of [a,a+1.57]){
    const l=radial(lip,turn,.014),u=radial(lip,turn,-.014);
    b.vertex(root,0x635b37,0); b.vertex(l,stem,.21); b.vertex(u,c,.21);
    b.vertex(l,stem,.21); b.vertex(u,c,.21); b.vertex(tip,stem,.75);
  }
  for(let j=0;j<6;j++){
    const f=.19+j*.118;
    const t=a+j*3.04+r(-.38,.38);
    const p=f<.58?along(root,lip,f/.58):along(lip,tip,(f-.58)/.42);
    const reach=r(.14,.31)*h;
    const elbow=radial(p,t,reach*.52,h*r(.09,.18));
    const q=radial(elbow,t,reach*.61,h*r(-.13,.034));
    const l=radial(elbow,t+1.57,.021*h),u=radial(elbow,t-1.57,.021*h);
    const fold=offset(elbow,0,.017,0);
    const shade=mix(0x274638,c,f),sun=mix(c,0xffdf63,f*.42);
    const w=f<.58?f*.36:.21+(f-.58)*1.29;
    for(const [edge,col] of [[l,c],[u,sun]]){
      b.vertex(p,shade,w); b.vertex(edge,col,w+.06); b.vertex(fold,sun,w+.07);
      b.vertex(edge,col,w+.06); b.vertex(fold,sun,w+.07); b.vertex(q,col,w+.22);
    }
  }
  if(!seedHead)return;
  const plumes=mix(0x774751,0xe5b774,r());
  for(let j=0;j<8;j++){
    const f=j/8;
    const start=along(lip,tip,.68+.32*f);
    const end=radial(start,a+2.4*j,h*(1-f)*.054,h*(.07-.028*f));
    const side=radial(along(start,end,.55),a+2.4*j+1.57,.023);
    const w=.58+.17*f;
    b.tri(start,side,end,mix(plumes,0xffdc8a,f*.7),w);
    b.tri(start,offset(side,.017,.015,.012),end,plumes,w);
  }
}

export function reedbed(b,start,s,log){
  const r=dice(start*808+s*61);
  for(let j=0;j<60;j++){
    const x=start+j*.5;
    if(x<54)continue;
    const density=reedCover(x,s);
    if(density<.08||barWidth(x,s)>.14)continue;
    const width=Math.min(.32+density*2.28,Math.abs(bank(x,s)-centre(x))-4.26);
    for(let i=0;i<density*9;i++){
      const u=x+r(0,.5),d=r(-width,1.16);
      if(log?.s===s&&Math.abs(u-log.x)<2.04&&d>-.75)continue;
      const p=V(u,Math.max(-.075,ground(u,s,d)-.08),bank(u,s)+d*s);
      const h=(1+.65*density+.38*Math.sin(u*.77+s))*r(.59,1.41)*(d<0?1+d/width*.41:1);
      reed(b,r,p,h,h>1.26&&r()<.62);
    }
  }
}
