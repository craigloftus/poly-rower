// Distances along the valley and offsets across it, in metres.
const bends = [[-30,0],[0,0],[32,-10],[95,6],[166,-21],[219,-4],[275,-17],[337,10],[401,-3],[470,18]];
export const finish = 360;
export const islandStart = 16, islandEnd = 53;
export function islandBank(x,s){
  const width=4.6*Math.min(1,(x-islandStart)*.32,(islandEnd-x)*.32);
  return 2.65+.21*(x-islandStart)+s*width;
}
export function centre(x) {
  const i=bends.findIndex(([d])=>d>x);
  if(i<1)return i===0?0:18;
  const [x0,z0]=bends[i-1], [x1,z1]=bends[i];
  return z0+(z1-z0)*(.5-.5*Math.cos(Math.PI*(x-x0)/(x1-x0)));
}
export const heading=x=>Math.atan((centre(x+.25)-centre(x-.25))*2);
export function bank(x,s){
  const spread = 8.4+1.45*Math.sin(x*.177+s)+1.1*Math.sin(x*.31)+.34*Math.sin(x*.78+s);
  const mouth = s>0? 21*Math.exp(-(((x-37)/27)**2)) : 0;
  const entry= Math.min(1,Math.max(0,(x-3)/14));
  const near=Math.max(2.85,4.72+x*.24);
  return centre(x)+s*(near*(1-entry)+(spread+mouth)*entry);
}

// Invert centre-line arc length so a monitor metre moves the boat one metre,
// including at the tight first bend.
const samples=[0];
for(let i=1;i<=finish*8;i++){
  const x=i/8;
  samples.push(samples[i-1]+Math.hypot(.125,centre(x)-centre(x-.125)));
}
export function riverX(distance){
  let a=0,b=samples.length-1;
  while(b-a>1){
    const m=(a+b)>>1;
    if(samples[m]<distance)a=m;
    else b=m;
  }
  return (a+(distance-samples[a])/(samples[b]-samples[a]))/8;
}
