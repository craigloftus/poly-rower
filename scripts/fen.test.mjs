import test from 'node:test';
import assert from 'node:assert/strict';
import { bank, centre, cuts, eyot, views, metres, finish, heading, riverX, islandBank, islandStart, islandEnd } from '../src/fen/river.js';
import { G } from '../src/stroke.js';

test('Fen route credits true metres through the bends', () => {
  let travelled = 0;
  let prev = riverX(0);
  assert.equal(prev, 0);
  for (let i=1; i<=finish*10; i++) {
    const x = riverX(i/10);
    travelled += Math.hypot(x-prev, centre(x)-centre(prev));
    assert.ok(x > prev);
    assert.ok(Math.abs(i/10 - travelled) < .001);
    prev = x;
  }
});

test('Both outstretched blades clear the main banks and the island', () => {
  for (let i=0; i<=finish*4; i++) {
    const x = riverX(i/4), a = heading(x);
    for (const s of [-1,1]) {
      const span = s*(G.pinZ+G.outboard+.25);
      const tip = x - Math.sin(a)*span;
      const z = centre(x) + Math.cos(a)*span;
      assert.ok(s*(bank(tip,s)-z)>0, 'main bank at '+tip);
      if (tip>=islandStart && tip<=islandEnd) {
        const island = islandBank(tip,-1);
        assert.ok(z<island, 'island at '+tip);
      }
    }
  }
});

test('Fen has shallow margins and a continuous sculling channel over riffles and pools', async () => {
  const { depth } = await import('../src/fen/bed.js');
  let shallow = Infinity, deep = 0;
  for (let i = 0; i <= finish * 8; i++) {
    const x = riverX(i / 8);
    const mid = depth(x, centre(x));
    shallow = Math.min(shallow, mid);
    deep = Math.max(deep, mid);
    assert.ok(mid > .35 && mid < 1.75, 'clear channel at ' + x);
    for (const side of [-1, 1]) {
      assert.ok(depth(x, bank(x, side)) < .2);
    }
    if (x >= islandStart + 3 && x <= islandEnd - 3) {
      assert.ok(depth(x, islandBank(x, -1)) < .2);
    }
  }
  assert.ok(shallow < .55 && deep > 1.25);
});

test('Jittered sand meshes face upwards and agree across streamed joins', async () => {
  const {sand}=await import('../src/fen/bed.js');
  const {Brush}=await import('../src/fen/brush.js');
  for(const x of [-5,0,35,415,1160,3780,5240]){
    function edge(start){
      const b=new Brush(), vertices=new Set();
      sand(b,start);
      const p=b.points;
      for(let i=0;i<p.length;i+=9){
        const up=(p[i+5]-p[i+2])*(p[i+6]-p[i])-(p[i+3]-p[i])*(p[i+8]-p[i+2]);
        assert.ok(up>0,'folded sand at '+p[i]);
      }
      for(let i=0;i<b.points.length;i+=3){
        if(Math.abs(b.points[i]-x)<.25)vertices.add(b.points.slice(i,i+3).join(','));
      }
      return vertices;
    }
    const left=edge(x-5);
    assert.ok(left.size>2);
    assert.deepEqual(left,edge(x));
  }
});

test('Water slopes and focused light have no shorter repeating rows or diagonals', async () => {
  const {waterMap}=await import('../src/fen/water.js');
  const map=waterMap();
  const {width:n,data}=map.image;
  for(const c of [0,1,3]){
    const field=data.filter((_,i)=>i%4===c);
    const mean=field.reduce((a,b)=>a+b,0)/field.length;
    const energy=field.reduce((s,v)=>s+(v-mean)**2,0);
    // Compare a patch to translated copies, beyond a single crest.
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]])for(let d=12;d<=n/2;d+=4){
      let dot=0;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const j=(x+dx*d)%n+n*((y+dy*d+n)%n);
        dot+=(field[x+y*n]-mean)*(field[j]-mean);
      }
      assert.ok(dot<.4*energy,`channel ${c} repeats at ${dx*d}, ${dy*d}`);
    }
  }
  map.dispose();
});

test('Every island leaves a deep main fairway and an open backwater', async () => {
  const { depth } = await import('../src/fen/bed.js');
  for (const [a,b,s] of cuts) {
    for (let x=a; x<=b; x+=.25) {
      const inner=eyot(x,-s), outer=eyot(x,s);
      assert.ok(s*(inner-centre(x))>G.pinZ+G.outboard+2);
      assert.ok(s*(bank(x,s)-outer)>4);
      assert.ok(depth(x,inner)<.2 && depth(x,outer)<.2);
      assert.ok(depth(x,(outer+bank(x,s))/2)>.35);
    }
  }
});

test('All landscape views lie on the course', () => {
  assert.equal(finish,5000);
  assert.equal(new Set(views.map(([id])=>id)).size,views.length);
  for(const [id,,x] of views)assert.ok(metres(x)>=0 && metres(x)<finish,id);
});

test('Floodplain plants and banks have finite geometry across the course', async () => {
  const { Brush }=await import('../src/fen/brush.js');
  const { floodplain }=await import('../src/fen/floodplain.js');
  let vertices=0;
  for(let start=-24;start<=riverX(finish)+150;start+=30){
    for(const side of [-1,1]){
      const b=new Brush();
      floodplain(b,start,side);
      assert.ok(b.points.every(Number.isFinite),'bank at '+start);
      assert.equal(b.points.length/3,b.paint.length/4);
      vertices+=b.points.length/3;
    }
  }
  assert.ok(vertices>0);
});

test('Long sessions keep moving through continuous bends and side channels past 5 km', () => {
  let prev=riverX(finish);
  for(let d=finish+1;d<=30000;d++){
    const x=riverX(d);
    assert.equal(metres(x),d);
    assert.ok(x>prev);
    assert.ok(Math.abs(Math.hypot(x-prev,centre(x)-centre(prev))-1)<.001);
    for(const side of [-1,1])assert.ok((bank(x,side)-centre(x))*side>G.pinZ+G.outboard);
    prev=x;
  }
  for(const [start,end,s] of cuts){
    const x=(start+end)/2+4800;
    assert.ok((eyot(x,-s)-centre(x))*s>G.pinZ+G.outboard+2);
    assert.ok((bank(x,s)-eyot(x,s))*s>4);
  }
});

test('The Fen skinning palette keeps millimetre detail after kilometres of travel', async () => {
  const { Matrix4 } = await import('three');
  const { makePalette } = await import('../src/volume-skinning.js');
  const bone = { matrixWorld: new Matrix4() };
  const rig = { bones:[bone], boneInverses:[new Matrix4()] };
  const mesh = { bindMatrix:new Matrix4(), bindMatrixInverse:new Matrix4() };
  const palette = makePalette(rig, mesh);
  const pose = new Matrix4().makeRotationZ(.57).setPosition(-.3752, .3175, .1003);
  function sample(distance) {
    const x = riverX(distance);
    const frame = new Matrix4().makeRotationY(-heading(x)).setPosition(x,.01,centre(x));
    mesh.bindMatrixInverse.copy(frame).invert();
    bone.matrixWorld.multiplyMatrices(frame,pose);
    palette.update();
    return [...palette.real[0], ...palette.dual[0]].map(Math.fround);
  }
  const start=sample(0), end=sample(30000);
  for(let i=0;i<end.length;i++)assert.ok(Math.abs(start[i]-end[i])<1e-7);
});

test('Fallen timber stays outside the blade sweep and wet logs stay submerged over 30 km', async () => {
  const { Brush }=await import('../src/fen/brush.js');
  const { depth }=await import('../src/fen/bed.js');
  const { logSite, nearbyLog, fallen }=await import('../src/fen/deadwood.js');
  for(const wet of [false,true]){
    const span=wet?5:30;
    for(let i=0;i*132<30000;i++){
      const site=logSite(i,wet);
      const start=wet?Math.floor(site.x/span)*span:Math.floor((site.x+24)/span)*span-24;
      assert.deepEqual(nearbyLog(start,span,wet),site);
      const b=new Brush();
      fallen(b,site,wet?depth:null);
      assert.ok(b.points.length);
      for(let j=0;j<b.points.length;j+=3){
        const x=b.points[j],y=b.points[j+1],z=b.points[j+2];
        const gap=Math.abs(z-centre(x))*Math.cos(heading(x));
        assert.ok(gap>G.pinZ+G.outboard,'log at '+x);
        if(wet)assert.ok(y<0,'twig at '+x);
      }
    }
  }
});

test('Standing deadwood and common reed stay clear of the rowing line', async () => {
  const { Brush }=await import('../src/fen/brush.js');
  const { standing }=await import('../src/fen/deadwood.js');
  const { reedbed }=await import('../src/fen/reeds.js');
  for(let start=-24;start<=riverX(finish);start+=30){
    const b=new Brush();
    standing(b,start);
    for(const s of [-1,1])reedbed(b,start,s);
    assert.ok(b.points.every(Number.isFinite));
    for(let j=0;j<b.points.length;j+=3){
      const x=b.points[j],z=b.points[j+2];
      if(b.points[j+1]<1.5)assert.ok(Math.abs(z-centre(x))*Math.cos(heading(x))>G.pinZ+G.outboard);
    }
  }
});

test('The backed-up pool covers only the side channel and drains through the dam', async () => {
  const { Brush }=await import('../src/fen/brush.js');
  const { sill,head,dam,pond,spills }=await import('../src/fen/dam.js');
  const water=pond(),wall=new Brush();
  dam(wall);
  assert.equal(water.points[1],0);
  assert.equal(water.points.at(-2),head);
  for(const b of [water,wall,spills()]){
    assert.ok(b.points.length && b.points.every(Number.isFinite));
    for(let j=0;j<b.points.length;j+=3){
      const x=b.points[j],z=b.points[j+2];
      assert.ok(z>eyot(x,-1),'main channel flooded at '+x);
    }
  }
  const zs=wall.points.filter((_,i)=>i%3===2);
  assert.ok(Math.min(...zs)<eyot(sill,1) && Math.max(...zs)>bank(sill,1));
  const ys=spills().points.filter((_,i)=>i%3===1);
  assert.ok(Math.max(...ys)>head && Math.min(...ys)<.02);
});

test('Fen gravel bars follow the inside bank and exposed rocks clear both blades', async () => {
  const { Brush }=await import('../src/fen/brush.js');
  const { barWidth,outcrops }=await import('../src/fen/shore.js');
  const clearance=G.pinZ+G.outboard+.25;
  const starts=[];
  for(let x=0;x<30000;x+=.5){
    for(const s of [-1,1]){
      const width=barWidth(x,s);
      if(!width)continue;
      const d=(s*(bank(x,s)-centre(x))-width)*Math.cos(heading(x));
      assert.ok(d>clearance,'bar at '+x);
      if(!barWidth(x-.5,s))starts.push([x,s]);
    }
  }
  assert.ok(starts.length>0);
  for(const [x,s] of starts){
    let end=x;
    while(barWidth(end,s))end+=.5;
    assert.ok(s*(heading(end)-heading(x))>0,'outside bend at '+x);
  }
  let rocks=0;
  for(let start=-24;start<30000;start+=30){
    const b=new Brush();
    outcrops(b,start,30,false);
    if(b.points.length)rocks++;
    for(let i=0;i<b.points.length;i+=3){
      const x=b.points[i],z=b.points[i+2];
      assert.ok(Math.abs(z-centre(x))*Math.cos(heading(x))>clearance,'rock at '+x);
    }
  }
  assert.ok(rocks>0);
});

test('Wake stays on the river as the shell moves and drops old disturbances on a jump', async () => {
  const { wakeField,patchSize }=await import('../src/fen/ripples.js');
  const field=wakeField();
  const {data,width,height}=field.map.image;
  function air(x,z){
    const i=Math.floor((x-field.origin.x)*width/patchSize.x);
    const j=Math.floor((z-field.origin.y)*height/patchSize.y);
    return data[4*(j*width+i)+2];
  }
  field.follow(8,1,0,0);
  field.press(8.03,1.03,.24,.1,1);
  field.advance();
  field.publish();
  const peak=air(8.03,1.03);
  assert.ok(peak>180);
  for(const [x,z] of [[9,2],[10,-1],[7,1]]){
    field.follow(x,z,0,0);
    field.publish();
    assert.equal(air(8.03,1.03),peak);
    assert.equal(air(x,z),0);
  }
  field.follow(130,12,0,0);
  field.publish();
  assert.ok(data.every((v,i)=>i%4!==2||v===0));
});

test('A single stroke leaves two puddles that settle at easy oars', async () => {
  const { Group,Vector3 }=await import('three/webgpu');
  const { bladeRipples,wakeField }=await import('../src/fen/ripples.js');
  const { Stroke }=await import('../src/stroke.js');
  const { fitRowingPose }=await import('../src/rowing-fit.js');
  const field=wakeField(),boat={bladeL:new Vector3(0,0,2.6),bladeR:new Vector3(0,0,-2.6)};
  const update=bladeRipples(new Group(),new Group(),boat,field);
  const stroke=new Stroke(),rest=fitRowingPose(stroke.pose(),'june');
  stroke.catchNow();
  update(0,1/60,fitRowingPose(stroke.pose(),'june'),0);
  update(1/60,1/60,rest,0);
  const pixels=field.map.image.data;
  const bubbles=(v,i)=>i%4===2&&v>0;
  assert.ok(pixels.subarray(0,pixels.length/2).some(bubbles));
  assert.ok(pixels.subarray(pixels.length/2).some(bubbles));
  for(let i=2;i<61;i++)update(i*.1,.1,rest,0);
  assert.ok(!pixels.some(bubbles));
});
