// Displayed metres follow the curved centreline, not the valley axis.
const bends = [
  [-30,0],[0,0],[32,-10],[95,6],[166,-21],[219,-4],[275,-17],[337,10],[401,-3],[470,18],
  [535,12],[623,-16],[712,8],[819,-18],[899,3],[1010,22],[1112,-14],[1170,-5],
  [1278,18],[1385,-15],[1451,2],[1570,-22],[1669,10],[1765,-12],[1864,20],
  [1958,-9],[2045,15],[2143,-16],[2250,5],[2330,19],[2437,-11],[2516,11],
  [2605,-13],[2718,21],[2806,-8],[2900,14],[3026,-18],[3140,9],[3235,-12],
  [3322,18],[3425,-8],[3498,7],[3610,-21],[3699,8],[3820,-16],[3934,17],
  [4021,-8],[4140,21],[4239,-14],[4362,16],[4490,-13],[4581,12],[4691,-12],
  [4775,4],[4876,-7],[4971,14],[5096,-13],[5201,-3],
];
export const finish=5000;
export const islandStart=16, islandEnd=53;
export function islandBank(x,s){
  const width=4.6*Math.min(1,(x-islandStart)*.32,(islandEnd-x)*.32);
  return 2.65+.21*(x-islandStart)+s*width;
}
// Keep the launch shallows unique. Beyond the survey the bends join at
// two level tangents. World coordinates keep increasing, so nothing jumps
// and each stretch gets its own trees, gravel and bank contours.
const join=401, end=bends.at(-1)[0], span=end-join;
export const survey=x=>x<end?x:join+(x-end)%span;
const intervals=new Uint8Array(end+40);
for(let i=1;i<bends.length;i++)intervals.fill(i,bends[i-1][0]+40,bends[i][0]+40);
export function centre(x) {
  x=survey(x);
  const i=intervals[Math.floor(x)+40];
  if(!i)return x<0?0:bends.at(-1)[1];
  const [x0,z0]=bends[i-1], [x1,z1]=bends[i];
  return z0+(z1-z0)*(.5-.5*Math.cos(Math.PI*(x-x0)/(x1-x0)));
}
export const heading=x=>Math.atan((centre(x+.25)-centre(x-.25))*2);
const ramp=t=>Math.min(1,Math.max(0,t));
function fringe(x,a,b,w){
  const t=ramp(Math.min(x-a,b-x)/w);
  return t*t*(3-2*t);
}
export const meadow=p=>meadowAt(survey(p));
const meadowAt=x=>fringe(x,525,950,96)+fringe(x,2040,2450,85)+fringe(x,3270,3720,98);
export const broad=p=>broadAt(survey(p));
const broadAt=x=>fringe(x,845,1330,105)+fringe(x,2810,3170,90)+fringe(x,4520,5096,98);
export const scar=p=>scarAt(survey(p));
const scarAt=x=>fringe(x,1340,1770,108)+fringe(x,3790,4090,93);

// One low island per cut. The additional water is taken out of the far
// bank, leaving an uninterrupted fairway on the main stem.
export const cuts=[
  [604,653,1],[912,978,-1],[1152,1232,1],[1640,1710,-1],[1915,2006,1],
  [2288,2360,-1],[2555,2636,1],[2855,2960,-1],[3178,3253,1],
  [3450,3538,-1],[3741,3800,1],[4085,4160,-1],[4400,4500,1],[4636,4707,-1],
];
const channels=[];
for(const cut of cuts)for(let i=cut[0]-24;i<=cut[1]+24;i++)channels[i]=cut;
export function channel(x){
  const local=survey(x);
  const cut=channels[Math.floor(local)];
  if(!cut||x<end)return cut;
  const shift=x-local;
  return [cut[0]+shift,cut[1]+shift,cut[2]];
}
export function eyot(x,side){
  const [a,b,s]=channel(x);
  return centre(x)+s*(12.3+2.7*broad(x)+.72*Math.sin(.14*x))+side*4.6*fringe(x,a,b,8);
}

export const views=[
  ['roots','Under the oak',0,1.75,0],
  ['willow','Willow island',12,2.2,48],
  ['meadow','Water meadow',712,2.2,12],
  ['cliff','The cut bank',1525,1.85,-69],
  ['osiers','The withy beds',2580,2.38,75],
  ['reeds','Reed beds',4762,1.75,0],
  ['wake','Oars and wake',55,5.85,12],
];
export function bank(x,s){
  const spread=8.4+1.45*Math.sin(x*.177+s)+1.1*Math.sin(x*.31)+.34*Math.sin(x*.78+s);
  if(x<360){
    const mouth=s>0?21*Math.exp(-(((x-37)/27)**2)):0;
    const entry=ramp((x-3)/14);
    const near=Math.max(2.85,4.72+x*.24);
    return centre(x)+s*(near*(1-entry)+(spread+mouth)*entry);
  }
  const cut=channel(x);
  const inlet=cut&&cut[2]===s?17*fringe(x,cut[0]-24,cut[1]+24,23):0;
  return centre(x)+s*(spread+inlet+broad(x)*(6+2.4*Math.sin(.072*x)));
}

// Invert centre-line arc length so a monitor metre moves the boat one metre,
// including at the tight first bend.
const samples=[0];
for(let i=1;i<=end*8;i++){
  const x=i/8;
  samples.push(samples[i-1]+Math.hypot(.125,centre(x)-centre(x-.125)));
}
const length=samples.at(-1), loop=length-samples[join*8];
export function riverX(distance){
  const laps=distance<length?0:1+Math.floor((distance-length)/loop);
  distance-=laps*loop;
  let a=0,b=samples.length-1;
  while(b-a>1){
    const m=(a+b)>>1;
    if(samples[m]<distance)a=m;
    else b=m;
  }
  return span*laps+(a+(distance-samples[a])/(samples[b]-samples[a]))/8;
}

export function metres(x){
  const local=survey(x);
  const laps=Math.round((x-local)/span);
  return Math.round(samples[Math.round(local*8)]+laps*loop);
}
