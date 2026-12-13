// Coordinate x runs along the valley. A stone on the bank and a house on its
// terrace use the same survey. Displayed metres follow the longer curved path.
const bends = [
  [-30,0],[0,0],[32,-10],[95,6],[166,-21],[219,-4],[275,-17],[337,10],[401,-3],[470,18],
  [535,12],[623,-16],[712,8],[819,-18],[899,3],[1010,22],[1112,-14],[1170,-5],
  [1278,18],[1385,-15],[1451,2],[1570,-22],[1669,10],[1765,-12],[1864,20],
  [1958,-9],[2045,15],[2143,-16],[2250,5],[2330,19],[2437,-11],[2516,11],
  [2605,-13],[2718,21],[2806,-8],[2900,14],[3026,-18],[3140,9],[3235,-12],
  [3322,18],[3425,-8],[3498,7],[3610,-21],[3699,8],[3820,-16],[3934,17],
  [4021,-8],[4140,21],[4239,-14],[4362,16],[4490,-13],[4581,12],[4691,-12],
  [4775,4],[4876,-7],[4971,14],[5096,-13],
];
export const finish=5000;
export const islandStart=16, islandEnd=53;
export function islandBank(x,s){
  const width=4.6*Math.min(1,(x-islandStart)*.32,(islandEnd-x)*.32);
  return 2.65+.21*(x-islandStart)+s*width;
}
const intervals=new Uint8Array(5300);
for(let i=1;i<bends.length;i++)intervals.fill(i,bends[i-1][0]+40,bends[i][0]+40);
export function centre(x) {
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
export const meadow=x=>fringe(x,525,950,96)+fringe(x,2040,2450,85)+fringe(x,3270,3720,98);
export const broad=x=>fringe(x,845,1330,105)+fringe(x,2810,3170,90)+fringe(x,4520,5096,98);
export const scar=x=>fringe(x,1340,1770,108)+fringe(x,3790,4090,93);

// One low island per cut. The additional water is taken out of the far
// bank, leaving an uninterrupted fairway on the main stem.
export const cuts=[
  [572,640,1],[912,978,-1],[1152,1232,1],[1640,1710,-1],[1915,2006,1],
  [2288,2360,-1],[2555,2636,1],[2855,2960,-1],[3178,3253,1],
  [3450,3538,-1],[3741,3800,1],[4085,4160,-1],[4400,4500,1],[4636,4707,-1],
];
const channels=[];
for(const cut of cuts)for(let i=cut[0]-24;i<=cut[1]+24;i++)channels[i]=cut;
export const channel=x=>channels[Math.floor(x)];
export function eyot(x,side){
  const [a,b,s]=channel(x);
  return centre(x)+s*(12.3+2.7*broad(x)+.72*Math.sin(.14*x))+side*4.6*fringe(x,a,b,8);
}

// Level stretches of bank where people can step ashore.
export const places=[
  [490,1,'mill','Upper Leat Mill'],
  [815,-1,'cottages','Honeysuckle Row'],
  [1017,1,'ferry','Reedwater Ferry'],
  [1265,1,'heron','The Heronry'],
  [1564,-1,'falls','Chalk Springs'],
  [1852,1,'tram','The Orchard Line'],
  [2142,-1,'orchard','Apiary Orchard'],
  [2425,1,'sails','Windpump Common'],
  [2724,1,'library','Seed Exchange'],
  [3023,-1,'rafts','Floating Allotments'],
  [3319,1,'kilns','Coppice Pottery'],
  [3602,-1,'market','Market Quay'],
  [3930,1,'observatory','Downs Observatory'],
  [4236,-1,'arches','Three Arches'],
  [4547,1,'boats','The Boat Works'],
  [4785,-1,'regatta','Regatta Green'],
].map(([x,side,id,name])=>({x,side,id,name}));
const lots=[];
for(const site of places)for(let i=site.x-33;i<=site.x+33;i++)lots[i]=site;
export function landing(x,s){
  const lot=lots[Math.floor(x)];
  if(s===1 && x>2371 && x<2425)return true; // windpump approach
  if(lot && (lot.id==='tram'||lot.id==='arches') && Math.abs(x-lot.x)<6)return true;
  return lot?.side===s && Math.abs(x-lot.x)<24;
}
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
  let z=centre(x)+s*(spread+inlet+broad(x)*(6+2.4*Math.sin(.072*x)));
  const lot=lots[Math.floor(x)];
  if(lot?.side===s){
    const u=lot.x;
    z+=(centre(u)+s*(9.6+4*broad(u))-z)*fringe(x,u-33,u+33,17);
  }
  return z;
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

export const metres=x=>Math.round(samples[Math.round(x*8)]);
