import { bank, centre, heading, survey } from './river.js';
import { V, dice, along, offset, mix, radial, tau } from './brush.js';

const {sin,cos,abs}=Math;

// Pick depositional bends along the survey. The change in heading tells
// which bank is on the inside. Short head, longer downstream gravel tail.
// Columns are apex, upstream length, downstream length and shingle fraction.
const bars=[];
for(const [apex,head,tail,stone] of [
  [95,13,20,.81],[275,19,28,.32],[470,12,25,.57],[712,21,36,.19],
  [1010,17,30,.27],[1278,20,25,.62],[1570,14,23,.96],[1864,15,27,.87],
  [2143,18,34,.17],[2437,21,35,.44],[2718,14,27,.74],[3140,19,23,.8],
  [3425,19,22,.27],[3699,18,31,.21],[3934,16,27,.91],[4362,17,26,.55],
  [4581,21,32,.29],
]){
  const s=Math.sign(heading(apex+10)-heading(apex-10));
  const bar={apex,head,tail,s,stone};
  for(let i=apex-head;i<=apex+tail;i++)bars[i]=bar;
}

export function barWidth(x,s){
  const local=survey(x),bar=bars[Math.floor(local)];
  if(bar?.s!==s)return 0;
  const dx=local-bar.apex;
  const f=dx/(dx<0?bar.head:bar.tail);
  if(abs(f)>=1)return 0;
  const d=s*(bank(x,s)-centre(x));
  const reach=d-4.55-.17*sin(x*.76)-.1*cos(x*1.43);
  return Math.max(0,Math.min(5.8,reach))*(1-f*f)**2;
}

// Replace the steep turf lip with a continuous run of damp ochre and
// pale dry sand. The toes share the bank's seams between streamed reaches.
export function beach(b,stones,a,c,s){
  const r=dice(1573*c[0].x+s);
  const bar=bars[Math.floor(survey((a[0].x+c[0].x)*.5))];
  const shingle=bar?.stone??.5;
  const dry=mix(0xe6ce9e,0xb8a082,shingle);
  const wet=mix(0x98724e,0x67574c,shingle);
  const levels=[0,.19,.34,.57,.79,1];
  const cross=(row,t)=>{
    const p=along(row[0],row[1],t+.051*sin(t*3.14)*sin(row[0].x*1.29+t));
    p.y+=sin(t*Math.PI)*(.015*sin(p.x*.78+t*6)+.011*cos(p.x*2.1));
    return p;
  };
  let p=a[0],q=c[0];
  for(const t of levels.slice(1)){
    const u=cross(a,t),v=cross(c,t);
    const tone=mix(wet,dry,Math.min(1,Math.max(0,(t-.21)*2.74+r(-.17,.1))));
    b.tri(p,q,v,tone);
    b.tri(p,v,u,mix(tone,0xffedce,r(.02,.19)));
    p=u;q=v;
  }
  const w=abs(c[0].z-c[1].z);
  const wash=.5+.5*sin(c[0].x*.87);
  // Pioneer tussocks drift out onto the dry head of the bar.
  for(let i=0;i<wash*wash*7;i++){
    const root=along(cross(a,r(.72,1)),cross(c,r(.76,1)),r());
    root.y-=.021;
    const colour=mix(0x64733c,0xd9bf58,r());
    for(let j=0;j<8;j++){
      const mid=radial(root,j*2.4,r(.02,.09),r(.03,.12));
      const tip=radial(mid,j*2.4,r(.03,.14),r(.025,.18));
      const lip=offset(mid,.026,0,.022);
      stones.tri(root,mid,lip,mix(colour,0x39312d,.46));
      stones.tri(lip,mid,tip,colour,.38);
    }
  }
  for(let i=0;i<w*(1.2+shingle*shingle*(5+wash*17));i++){
    const f=r(),t=i%3?r(.16,.96):r(.25,.39);
    const root=along(cross(a,t),cross(c,t),f);
    const size=r(.022,.078)+r()**5*.25*shingle;
    const colour=mix(0x544c4a,0xe2d3b9,r(.04,t<.32?.61:.95));
    stones.oval(root,size,size*r(.34,.7),size*r(.47,.94),colour);
    if(i%4===0){
      const small=offset(root,size*1.24,-.007,-s*size*.58);
      stones.oval(small,size*.41,size*.26,size*.34,mix(colour,wet,.47));
    }
  }
}

// Clusters of exposed ledges interrupt the faster, outside line of bends.
// Place the high stone first. Its lower companions trail towards the bank.
const ledges=new Set([47,142,242,352,529,693,883,1074,1253,1385,1448,1523,1593,
  1725,1886,2068,2224,2407,2531,2677,2811,3002,3112,3340,3574,3736,3841,
  3902,3986,4059,4210,4350,4542,4725,4890,5056]);

export function rockSite(x){
  const r=dice(811*x);
  const s=Math.sign(heading(x-12)-heading(x+12))||1;
  const width=r(.49,.97);
  const d=Math.max(4.24+width,s*(bank(x,s)-centre(x))-r(1.3,2.69));
  return {x,z:centre(x)+s*d,s,width};
}

// Irregular planes, a darker wet collar and an off-centre cap. Carry
// the same profile down through the water to the gravel.
function slab(b,submerged,x,z,w,h,c){
  const r=dice(x*941+z*32);
  const count=9;
  const spin=r(0,tau),lean=r(-.32,.32),depth=r(.58,.93);
  const corners=[];
  for(let i=0;i<count;i++){
    const angle=spin+(i+r(-.21,.21))*tau/count;
    const l=r(.75,1.19);
    corners.push([w*l*cos(angle),w*l*sin(angle)*depth,r(-.17,.09)]);
  }
  let prior;
  const layered=w>.64&&r()<.61;
  const rings=submerged?[[-.95,2.1,0,.21],[-.29,1.64,0,.47],[-.13,1.19,0,.46],[0,1,0,.25]]:[
    [0,1,0,.15],[.14*h,.98,.12,.38],
    ...(layered?[[h*.48,.86,.39,.9],[h*.56,.71,.49,.51]]:[]),
    [h*r(.59,.85),r(.64,.89),.71,.91],[h,r(.24,.56),1,1],
  ];
  for(const [y,k,shift,tint] of rings){
    const row=corners.map(([dx,dz,j])=>V(x+dx*k+w*shift*lean,y+shift*h*(j+lean*dz/w),z+dz*k));
    if(prior)for(let i=0;i<count;i++){
      const j=(i+1)%count;
      const side=cos(spin+i*tau/count+1.52);
      const base=mix(0x383739,c,tint);
      const light=mix(base,side>0?0xffda9d:0x262e47,abs(side)*.38);
      b.tri(prior[i],prior[j],row[j],light);
      b.tri(prior[i],row[j],row[i],mix(light,c,r(.09,.38)));
      if(layered&&shift===.49&&r()<.65){
        const seam=mix(light,0xd8bb88,r(.16,.51));
        const lip=along(prior[i],row[i],.37);
        b.tri(prior[i],along(prior[i],prior[j],r(.43,.97)),offset(lip,0,.009,0),seam);
      }
    }
    prior=row;
  }
  const cap=submerged?0x524d43:mix(c,0xffe6a8,.27);
  for(let i=1;i<count-1;i++)b.tri(prior[0],prior[i],prior[i+1],mix(c,cap,r(.53,1)));
}

export function outcrops(b,start,span,submerged){
  for(let x=start;x<start+span;x++){
    if(!ledges.has(survey(x)))continue;
    const {z,s,width}=rockSite(x);
    const r=dice(x*781);
    const rock=mix(0x817e80,0xb59f81,r());
    const high=r(.42,.85)*width;
    if(submerged){
      // Broken stone at the foot of the ledge, diminishing into gravel.
      const scatter=dice(911*x);
      for(let i=0;i<34;i++){
        const a=i*2.4;
        const dist=width*scatter(.81,1.89);
        const p=radial(V(x,-.24-.17*dist,z),a,dist);
        const rad=scatter(.09,.38);
        b.oval(p,rad*1.27,rad,rad*.89,mix(rock,0x534c3a,scatter()));
      }
    }
    slab(b,submerged,x,z,width,high,rock);
    slab(b,submerged,x-.66*width,z-s*.19*width,width*.65,high*.53,mix(rock,0xbca380,.3));
    slab(b,submerged,x+.69*width,z-s*.29*width,width*.56,high*.32,mix(rock,0x494438,.37));
    for(let i=0;i<9;i++){
      const dx=r(-1.4,2.82)*width;
      const w=r(.16,.57)*width;
      const u=x+dx;
      const v=z+s*r(.15,1.57)+centre(u)-centre(x);
      slab(b,submerged,u,v,w,r(.28,.97)*w,mix(rock,0x51484b,r(0,.58)));
    }
  }
}

// Store the lateral position and downstream extent of disturbed water
// in the two spare channels of the river profile texture.
export function riffles(bytes,first){
  for(let x=first-9;x<first+516;x++){
    if(!ledges.has(survey(x)))continue;
    const {width,z}=rockSite(x);
    for(let i=Math.max(0,x-first-4);i<Math.min(512,x-first+10);i++){
      const dx=(first+i-x)/width;
      bytes[i*4+2]=128+4*(z-centre(x));
      bytes[i*4+3]=255*Math.max(0,1-Math.abs(dx/(dx<0?3.1:8.2)))**1.55;
    }
  }
}
