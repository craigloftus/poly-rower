// Painted in the same light as the banks. Each species owns its habit,
// leaf colour and branching pattern. Only the growth primitives are shared.
import { V, up, along, mix, tau } from './brush.js';

const sun=V(.54,.72,-.65).normalize(), east=V(1,0,0);
const shade=(colour,f)=>f>0
  ?mix(colour,0xffdb82,Math.min(.54,f))
  :mix(colour,0x192f42,Math.min(.6,-f));

// Carry a section along the centreline without flipping the grain at elbows.
// Both sides of a joint reuse the same corners so even a bare fork reads cleanly.
export function limb(b,points,radii,colour,sides=7){
  const normal=V(0,0,0), axis=V(0,0,0), cross=V(0,0,0);
  let prev,tip;
  for(let i=0;i<points.length;i++){
    const p=points[i];
    axis.subVectors(points[i+1]||p,points[i-1]||p).normalize();
    if(!i)normal.copy(Math.abs(axis.y)>.91?east:up);
    cross.crossVectors(axis,normal);
    if(cross.lengthSq()<1e-8)cross.crossVectors(axis,Math.abs(axis.y)>.91?east:up);
    cross.normalize();
    normal.crossVectors(cross,axis);
    const ring=[];
    for(let k=0;k<sides;k++){
      const angle=k*tau/sides;
      const radius=radii[i]*(1+.085*Math.sin(k*13.1+points[0].x+i*.34));
      ring.push(p.clone().addScaledVector(normal,radius*Math.cos(angle)).addScaledVector(cross,radius*Math.sin(angle)));
    }
    if(prev)for(let k=0;k<sides;k++){
      const next=(k+1)%sides;
      const a=(k+.5)*tau/sides;
      const light=Math.cos(a)*normal.dot(sun)+Math.sin(a)*cross.dot(sun);
      const c=shade(colour,light*.28+.09*Math.sin(23*k+points[0].z)-.04);
      b.quad(prev[k],prev[next],ring[next],ring[k],c);
    }
    prev=ring;
    tip=p;
  }
  if(radii.at(-1)>0)for(let k=0;k<sides;k++)b.tri(tip,prev[k],prev[(k+1)%sides],shade(colour,.18));
}

// Closed irregular leaf masses. Tilt the lobes into the light and leave a
// broken fringe of little folded leaves along the outside of nearer crowns.
export function tuft(b,r,p,w,h,d,colour,detail=1){
  const n=6+2*detail, rows=2+detail;
  const spin=r(0,tau), tilt=r(-.21,.21);
  const low=V(p.x-w*tilt,p.y-h*.89,p.z),high=V(p.x+w*tilt,p.y+h,p.z);
  let previous;
  for(let j=0;j<rows;j++){
    const level=(j+.5)/rows*1.54-.77;
    const ring=[];
    for(let i=0;i<n;i++){
      const a=spin+(i+j*.42)*tau/n;
      const radius=r(.83,1.13)*Math.sqrt(1-level*level);
      const x=Math.cos(a)*radius,z=Math.sin(a)*radius;
      const q=V(p.x+w*(x+tilt*level),p.y+h*(level+r(-.14,.14)),p.z+d*z);
      const light=.48*x-.61*z+.78*level;
      const tint=light>0?mix(colour,0xffdf58,Math.min(.48,light*.34)):shade(colour,.45*light);
      ring.push({q,tint});
    }
    for(let i=0;i<n;i++){
      const next=(i+1)%n;
      const {q,tint}=ring[i],v=ring[next].q;
      const c=mix(tint,ring[next].tint,.4);
      if(!previous)b.tri(low,q,v,shade(c,-.22),.27);
      else{
        const a=previous[i],z=previous[next];
        b.tri(a.q,q,z.q,mix(a.tint,c,.33),.27);
        b.tri(z.q,q,v,c,.27);
      }
      if(j===rows-1)b.tri(q,high,v,mix(c,0xffde60,r(.09,.23)),.27);
      if(detail&&j>0&&(i+j)%2===0){
        const outer=along(p,q,r(1.06,1.24));
        outer.y-=r(.08,.43)*h;
        const fold=along(q,v,.43);
        fold.y+=.09*h;
        b.tri(q,outer,fold,tint,.41);
        b.tri(fold,outer,along(q,v,.73),shade(c,-.15),.45);
      }
    }
    previous=ring;
  }
}

// Pair folded blades along a tapering shoot with increasing wind movement.
export function spray(b,r,start,end,width,colour,count=7){
  const axis=end.clone().sub(start).normalize();
  const side=axis.clone().cross(Math.abs(axis.y)>.91?east:up).normalize();
  const face=side.clone().cross(axis);
  b.rod(start,end,width*.053,width*.013,shade(colour,-.38),3,.38);
  for(let i=0;i<count;i++){
    const f=(i+.5)/count, root=along(start,end,f);
    const reach=width*r(.7,1.16)*(1-.48*f);
    for(const s of [-1,1]){
      const tip=root.clone().addScaledVector(axis,.74*reach).addScaledVector(side,reach*s).addScaledVector(face,r(-.42,.38)*width);
      tip.y-=width*r(.1,.54);
      const ridge=along(root,tip,.53);
      const col=shade(colour,r(-.14,.24));
      const flex=.35+.4*f;
      b.tri(root,ridge.clone().addScaledVector(axis,.29*reach),tip,col,flex);
      b.tri(root,tip,ridge.addScaledVector(axis,-.23*reach).addScaledVector(face,.12*reach),shade(col,-.16),flex);
    }
  }
}
