import * as THREE from 'three';
import { part, box, tower, roof, trim, teal, glass, oak, wood, stone, gold, group, rod, oval } from './river-models.js';

function landing(g) {
  box(g, oak, 0, .26, 5.6, 13, .28, 4.2);
  for (let i = -3; i <= 3; i++) {
    box(g, wood, 2*i, .43, 5.6, 1.96, .11, 4.2);
    box(g, oak, 2*i, .17, 7.65, .24, 1.54, .24);
    box(g, trim, 2*i, .96, 7.65, .26, .14, .26);
  }
}

// Local +Z looks out over the water. Twin gables, glazed doors, drying
// shells and a club pennant give the launch a readable silhouette at speed.
function club(g) {
  landing(g);
  box(g, stone, 0, .35, 0, 12.4, 1.2, 8.5);
  for (const x of [-3, 3]) {
    box(g, trim, x, 2.75, 0, 6, 3.7, 8);
    box(g, teal, x, 2.5, 4.04, 5.2, 3.2, .14);
    box(g, glass, x, 3.35, 4.13, 4.85, .88, .08);
    for (let i = -2; i <= 2; i++) box(g, trim, x+i, 3.35, 4.19, .075, .92, .08);
    box(g, trim, x, 2.45, 4.2, .1, 3.16, .1);
    const end = new THREE.Shape().moveTo(-3, 0).lineTo(3, 0).lineTo(0, 2).closePath();
    part(g, new THREE.ExtrudeGeometry(end, { depth: 8, bevelEnabled: false }), trim, x, 4.58, -4);
    for (const sign of [-1, 1]) {
      box(g, roof, x+sign*1.54, 5.61, 0, 3.88, .28, 9.2).rotation.z = -sign*Math.atan(2/3);
    }
    part(g, new THREE.CylinderGeometry(.36,.36,.12,10), teal, x, 5.13, 4.06).rotation.x = Math.PI/2;
  }
  for (const side of [-1,1]) {
    for (const z of [-2.6, 0, 2.6]) {
      box(g, teal, 6.01*side, 2.88, z, .14, 1.64, 1.72);
      box(g, glass, 6.09*side, 2.88, z, .08, 1.41, 1.5);
      box(g, trim, 6.16*side, 2.88, z, .08, 1.44, .08);
      box(g, wood, 6.16*side, 2.05, z, .36, .13, 1.98);
    }
    box(g, teal, 6.05*side, 1.12, 0, .16, .54, 8.1);
  }
  for (const x of [-3.5, 3.5]) box(g, oak, x, 1, 6, .12, 1.3, .16);
  for (const [y, color] of [[.85, gold], [1.43, roof]]) {
    part(g, new THREE.IcosahedronGeometry(1, 1), color, 0, y, 6.2).scale.set(5.4,.15,.24);
  }
  box(g, trim, -3, 7.7, .1, .09, 3.6, .09);
  box(g, teal, -4, 8.97, .1, 2, .94, .06);
  box(g, gold, -4, 8.97, .1, .48, .96, .08);
}

function bridge(g) {
  // The arch leaves the whole central 12 m clear above the chase camera.
  const face = new THREE.Shape().moveTo(-19, -1).lineTo(-10, -1);
  for (let i = 0; i <= 16; i++) {
    const angle = Math.PI*i/16;
    face.lineTo(-10*Math.cos(angle), 5.9*Math.sin(angle));
  }
  face.lineTo(10,-1).lineTo(19,-1).lineTo(19,3).lineTo(10,5.7)
    .lineTo(4,6.95).lineTo(-4,6.95).lineTo(-10,5.7).lineTo(-19,3).closePath();
  part(g, new THREE.ExtrudeGeometry(face,{depth:4,bevelEnabled:false}),stone,2,0,0).rotation.y = -Math.PI/2;
  for (const side of [-1,1]) {
    box(g, 0x917f69, 0, .36, side*11.15, 5.1, 1.6, 2.4);
    box(g, trim, 0, 1.18, side*11.15, 5.25, .22, 2.6);
    box(g, stone, 0, 1.1, side*23, 4, 2.35, 8).rotation.x = side*.18;
    for (let i = -9; i <= 9; i++) {
      const z = i*2, h = 6.93 - Math.max(0,Math.abs(z)-4)*.263;
      box(g, teal, side*1.93, h+.38, z, .17, 1.3, .2);
      const slope = Math.abs(z) > 4 ? Math.sign(z)*.263 : 0;
      box(g, teal, side*1.93, h+.94, z, .2, .18, 2.1).rotation.x = slope;
    }
    for(let i=0; i<16; i++) {
      const a = (i+.5)*Math.PI/16;
      const width = Math.hypot(10*Math.sin(a),5.9*Math.cos(a))*Math.PI/16;
      const block = box(g, i%2 ? 0xcebea2 : 0xd9cdba, side*2, 6.12*Math.sin(a), -10.23*Math.cos(a), .32, .48, width);
      block.rotation.x = -Math.atan2(5.9*Math.cos(a), 10*Math.sin(a));
    }
  }
}

function mill(g) {
  tower(g, trim, 5, 11, 2.25, 3.8);
  tower(g, roof, 11.96, 3.1, .12, 2.95);
  tower(g, oak, 4, .28, 3.6, 3.6);
  box(g, teal, 0, 1.66, 3.56, 1.36, 2.36, .42);
  for (const x of [-1.2,1.2]) box(g, glass, x, 5.65, 2.56, .66, 1.26, .55);
  rod(g, oak, [0,9.7,0], [0,9.7,4], .26);
}

export function sails(g) {
  for (let i = 0; i < 4; i++) {
    const sail = new THREE.Group();

    sail.rotation.z = .51 + Math.PI/2*i;
    box(sail, oak, 0, 4, 0, .23, 8, .2);
    box(sail, 0xffe5a7, .71, 5.13, 0, 1.24, 5.68, .12);
    for(let j=3; j<=8; j++) box(sail, wood, .68, j, .07, 1.4, .08, .18);
    g.add(sail);
  }
  part(g, new THREE.IcosahedronGeometry(.64, 0), roof, 0, 0, .07);
}

function light(g) {
  tower(g, stone, .3, 2, 3.35, 5);
  for(let i=0; i<4; i++) tower(g, i%2 ? roof : trim, 2.82+i*3.1, 3.1, 2.47-i*.28, 2.75-i*.28);
  tower(g, teal, 13.84, .58, 2.36, 2.12);
  tower(g, gold, 15.26, 2.28, 1.54, 1.54);
  for(let i=0; i<8; i++) {
    const a = i*Math.PI/4;
    box(g, teal, 1.54*Math.sin(a), 15.26, 1.54*Math.cos(a), .15, 2.3, .15);
  }
  tower(g, teal, 17.25, 1.8, .09, 2.04);
  box(g, teal, 0, 2.48, 2.47, 1.4, 2.57, .55);
}

const slate = 0x47545b, brick = 0x9f4932, leaf = 0x568344;

function windowPane(g, x, y, z, w=1, h=1.4) {
  box(g, trim, x,y,z, w+.22,h+.24,.16);
  box(g, glass, x,y,z+.09, w,h,.08);
  box(g, trim, x,y,z+.14, .07,h,.06);
  box(g, trim, x,y,z+.14, w,.07,.06);
  box(g, oak, x,y-h/2-.13,z+.1, w+.38,.14,.4);
}

function gable(g, w, d, eave, rise, wall, tiles) {
  box(g, wall, 0,eave/2,0, w,eave,d);
  const end = new THREE.Shape().moveTo(-w/2,0).lineTo(w/2,0).lineTo(0,rise).closePath();
  part(g, new THREE.ExtrudeGeometry(end,{depth:d,bevelEnabled:false}),wall,0,eave,-d/2);
  const slope = Math.atan2(rise,w/2);
  for (const side of [-1,1]) {
    const length = Math.hypot(w/2,rise)+.8;
    box(g, tiles, side*w/4,eave+rise/2,0, length,.28,d+.98).rotation.z = -side*slope;
    box(g, trim, side*w/4,eave+rise/2-.08,d/2+.5, length,.22,.12).rotation.z = -side*slope;
    const end = group(g,side*w/2,0,0,side*Math.PI/2);
    for (const x of [-d*.25,d*.25]) windowPane(end,x,eave-1.45,0);
  }
  box(g, tiles, 0,eave+rise,0, .42,.45,d+1);
}

function chimney(g, x, y, z) {
  box(g, brick, x,y-1.8,z, 1,3.6,.9);
  box(g, stone, x,y,z, 1.2,.22,1.1);
  for (const s of [-1,1]) rod(g, roof,[x+s*.28,y,z],[x+s*.28,y+.56,z],.2,.16);
}

function waterMill(g) {
  const house = group(g,-1);
  gable(house,10,10,7.6,3.8,trim,roof);
  chimney(house,-3.5,11,-1);
  box(house, stone,0,.9,0,10.3,2.6,10.3);
  for (const y of [2.3,4.8,7.5]) box(house,oak,0,y,0,10.3,.26,10.27);
  for (let x=-5; x<=5; x+=2.5) {
    box(house,oak,x,4.9,5,.24,5.2,.32);
    if (x<5) windowPane(house,x+1.25,6.1,5);
  }
  for (const s of [-1,1]) {
    rod(house,oak,[s*5,7.6,5],[0,11.4,5],.16);
    rod(house,oak,[s*3,7.6,5],[0,10,5],.13);
  }
  box(house,oak,0,9.4,5,.22,3.7,.26);
  box(house,teal,-3,2.6,5.18,2,3.5,.19);
  box(house,trim,-3,4.37,5.31,2.5,.17,.46);
  box(house,wood,-3,.77,5.52,2.8,.53,.96);
  box(house,stone,-3,.4,6.1,3,.43,.72);
  for(const y of [1.72,3.71]) box(house,oak,-3,y,5.32,2,.17,.14);
  oval(house,gold,-2.34,2.65,5.39,.11,.11,.11);
  for(const side of [-1,1]) {
    const wall=group(house,side*5,0,0,side*Math.PI/2);
    for(const x of [-5,0,5]) box(wall,oak,x,4.92,0,.24,5.2,.26);
    for(const x of [-2.5,2.5]) windowPane(wall,x,3.54,0,1.46,1.5);
  }
  rod(g,oak,[1,2.8,4.9],[1,2.8,8.1],.34);
  for(const x of [-.4,2.4]) rod(g,oak,[x,-.6,8],[1,2.8,8],.2);
  box(g,wood,1,2.8,8,1.1,.84,.36);
  const annex = group(g,6.32,0,-.7);
  gable(annex,4.6,7,4.6,2.4,stone,slate);
  windowPane(annex,0,2.65,3.5);
}

export function wheel(g) {
  for (let i=0; i<16; i++) {
    const arm = group(g);
    arm.rotation.z = i*Math.PI/8;
    for (const z of [-.85,.85]) {
      box(arm,oak,0,2.67,z,1.13,.33,.22);
      if (i%2 === 0) box(arm,wood,0,1.35,z,.24,2.7,.2);
    }
    box(arm,wood,0,2.85,0,.18,.6,1.8);
  }
  rod(g,brick,[0,0,-1],[0,0,1],.59);
}

function flowers(g,x,z) {
  oval(g,leaf,x,.95,z,1.4,.68,.8,1);
  for (let j=0; j<9; j++) {
    oval(g,[0xffb8a4,0xe25939,gold][j%3],x+Math.sin(j*5)*1.07,1.21+.32*Math.cos(j*5),z+.42,.2,.21,.21);
  }
}

function cottages(g) {
  for (let i=-1; i<=1; i++) {
    const h = group(g,i*7.7,0,Math.abs(i)*-1.5,-i*.21);
    gable(h,6.4,6,4.1,3.2,[0xe59168,0xffe2a0,0x93b7ac][i+1],i ? slate : roof);
    chimney(h,2.3,7.1,-1.7);
    box(h,stone,0,.5,0,6.6,1,6.2);
    box(h,i ? roof : teal,0,2.18,3.08,1.33,2.44,.21);
    oval(h,gold,.44,2.16,3.24,.1,.1,.1);
    windowPane(h,0,5,3,1,1.12);
    for (const sign of [-1,1]) {
      windowPane(h,sign*1.97,2.52,3);
      flowers(h,sign*2.2,4);
      for (const y of [1,1.48]) box(h,trim,sign*2.2,y,5.2,2.54,.12,.12);
      for (let j=0;j<6;j++) {
        box(h,trim,sign*(1+j*.48),1,5.3,.24,1.4,.12);
      }
    }
  }
}

function clock(g) {
  box(g,stone,0,7.1,0,5.6,14.6,5.6);
  for (const y of [1.4,9.8,14.3]) box(g,trim,0,y,0,6.28,.46,6.28);
  for (let i=0;i<4;i++) {
    const face = group(g,0,0,0,i*Math.PI/2);
    box(face,0x8f816e,2.55,7.3,2.55,.72,14,.72);
    for (const x of [-.66,.66]) {
      box(face,teal,x,7.1,2.82,.78,3,.16);
      rod(face,teal,[x,8.6,2.8],[x,8.6,2.91],.39);
    }
    rod(face,teal,[0,12,2.8],[0,12,3],1.86,1.86,24);
    rod(face,trim,[0,12,3],[0,12,3.08],1.64,1.64,24);
    for (let j=0;j<12;j++) {
      const tick=group(face,0,12,3.1);
      tick.rotation.z=j*Math.PI/6;
      box(tick,oak,0,1.4,0,.1,.3,.1);
    }
    for(const x of [-.72,1.1]) rod(face,teal,[0,12,3.16],[x,12.58,3.16],.1);
  }
  part(g,new THREE.ConeGeometry(4.68,7,4),slate,0,18,0).rotation.y=Math.PI/4;
  rod(g,oak,[0,21,0],[0,23,0],.11);
  oval(g,gold,0,21.7,0,.42,.42,.42,1);
  box(g,roof,.88,22.6,0,1.82,.82,.1);
  box(g,oak,0,2.7,2.83,2.1,3.2,.16);
  rod(g,oak,[0,4.3,2.8],[0,4.3,2.91],1.05);
}

function wharf(g) {
  box(g,wood,0,.48,4,18,.3,3.1);
  for (let x=-9;x<=9;x+=3) rod(g,oak,[x,-1,5.4],[x,1.3,5.4],.19);
  const boat = group(g,0,0,7.3);
  const hull = new THREE.Shape().moveTo(-8,.1).lineTo(-6,-.5).lineTo(6,-.5)
    .lineTo(8,.1).lineTo(8,.96).lineTo(6,.7).lineTo(-6,.7).lineTo(-8,.96).closePath();
  part(boat,new THREE.ExtrudeGeometry(hull,{depth:2.2,bevelEnabled:false}),teal,0,0,-1.1);
  box(boat,gold,0,.46,0,16,.14,2.25);
  box(boat,roof,0,1.58,0,11.4,1.83,2.14);
  box(boat,trim,0,2.56,0,11.9,.21,2.42);
  for(let x=-4;x<=4;x+=2) windowPane(boat,x,1.66,1.08,1.2,.8);
  rod(boat,slate,[-4,2.5,0],[-4,3.8,0],.2);
  for(const x of [-7,7]) {
    part(boat,new THREE.TorusGeometry(.46,.13,6,16),trim,x,1,1.14);
    rod(boat,oak,[x,.68,0],[x,1.82,0],.08);
    rod(boat,trim,[x,1.7,0],[Math.sign(x)*9,1.2,-1.9],.045);
  }
  for (const x of [-7,7]) {
    box(g,wood,x,1.55,.2,2,2,2);
    for(const dx of [-.83,.83]) box(g,oak,x+dx,1.55,.2,.15,2.1,2.12);
  }
}

function footbridge(g) {
  for (const sign of [-1,1]) {
    for (const z of [-10,10]) {
      box(g,oak,sign*1.45,2.4,z,.51,6.4,.51);
      rod(g,oak,[sign*1.45,1.2,z],[sign*1.45,4.96,z*.48],.29);
    }
    for(let i=-10;i<=10;i++) {
      const z=i*2, y=6.1-.009*z*z;
      const slope=Math.atan(.018*z);
      if (sign>0) box(g,wood,0,y,z,3.62,.36,2.08).rotation.x=slope;
      box(g,oak,sign*1.6,y-.23,z,.28,.46,2.15).rotation.x=slope;
      box(g,roof,sign*1.6,y+.86,z,.24,1.8,.24);
      box(g,roof,sign*1.6,y+1.43,z,.25,.24,2.16).rotation.x=slope;
      box(g,trim,sign*1.6,y+1.77,z,.27,.19,2.16).rotation.x=slope;
    }
    box(g,stone,0,1,sign*22,4.2,2.42,7).rotation.x=sign*.28;
  }
}

function turret(g, ruin) {
  tower(g,stone,4.3,9.4,3,3.5);
  tower(g,0x93846e,8.56,1,3.48,3);
  tower(g,stone,9.31,.7,3.52,3.52);
  for(let i=0;i<12;i++) {
    const wall=group(g,0,0,0,i*Math.PI/6);
    if (ruin && i<8) box(wall,stone,0,10.13,3.06,.96,1,.84);
    if (i%2===0) {
      box(wall,slate,0,6.25,3.06,.38,1.7,.28);
      box(wall,trim,0,5.38,3.23,.71,.18,.34);
    }
    for (let j=0; j<4; j++) {
      const y=2+((j*2+i*.73)%6);
      box(wall,(i+j)%2 ? 0xc7bca6:0xa59781,.96*Math.sin(5*i+j),y,3.36-y*.054,.64,.31,.19);
    }
    if (ruin && i<5) {
      for (let j=0;j<8-i;j++) {
        oval(wall,j%3 ? leaf : 0x789644,.29*Math.sin(j*5),9.7-j*.64,3.43,.59,.74,.55);
      }
    }
  }
  tower(g,0x988875,1.33,1.33,3.57,3.82);
  tower(g,0xd0bea0,2.05,.24,3.62,3.62);
  if (!ruin) {
    tower(g,slate,12.8,6,.1,3.92);
    rod(g,oak,[0,15,0],[0,17,0],.09);
    box(g,roof,-1,16.56,0,2,.92,.12);
  }
}

function ruins(g) {
  turret(group(g,-3),true);
  for(let i=0;i<6;i++) {
    const h=[6,5,3,2,2,4][i];
    box(g,stone,i*1.65+.9,h/2,0,1.65,h,2);
    box(g,0xc7bb9e,i*1.65+.9,h+.24,0,1.58,.53,2.1).rotation.z=.1*Math.sin(i*4);
    oval(g,leaf,i*1.65+.9,.81,1.4,1.64,.91,1.34);
  }
}

function gatehouse(g) {
  for (const sign of [-1,1]) turret(group(g,sign*6),false);
  box(g,stone,0,7.6,0,8,4.2,4);
  const arch = new THREE.Shape().moveTo(-3.5,2.6).lineTo(-3,2.6);
  for (let i=0;i<=18;i++) {
    const a=i*Math.PI/18;
    arch.lineTo(-3*Math.cos(a),2.6+3*Math.sin(a));
    box(g,i%2 ? stone : trim,-3.32*Math.cos(a),2.6+3.32*Math.sin(a),2.03,.61,.7,.22).rotation.z=-a;
  }
  arch.lineTo(3.5,2.6).lineTo(3.5,5.8).lineTo(-3.5,5.8).closePath();
  part(g,new THREE.ExtrudeGeometry(arch,{depth:4,bevelEnabled:false}),stone,0,0,-2);
  for (const x of [-3.28,3.28]) box(g,stone,x,1.28,0,.61,2.7,4.03);
  box(g,0xc8ae80,0,.56,-1,5.7,.48,11);
  for (const side of [-1,1]) {
    flowers(g,side*4,3.68);
    flowers(g,side*8.4,3.08);
  }
  box(g,trim,0,9.7,0,8,.41,4.5);
  for (let x=-3;x<=3;x++) {
    box(g,oak,x,5.12,.3,.14,2,.14);
    rod(g,oak,[x,4.12,.3],[x,3.54,.3],.14,0);
    if (x%2) box(g,stone,x,10.32,0,1,1.1,4);
  }
  box(g,roof,0,7.3,2.07,2.7,3.5,.14);
  box(g,gold,0,7.3,2.16,.74,3.5,.1);
}

function orchard(g) {
  gable(g,9,8,5.8,3.1,brick,slate);
  box(g,trim,0,2.91,4.1,5,4.7,.24);
  box(g,roof,0,2.91,4.26,4.5,4.3,.18);
  for (const s of [-1,1]) {
    rod(g,trim,[-s*2.2,.92,4.39],[s*2.2,4.93,4.39],.14);
    for(let i=0;i<3;i++) {
      const tree = group(g,s*(6.3+3*i),0,i%2 ? 1 : 5);
      rod(tree,oak,[0,.3,0],[0,3,0],.32,.17);
      oval(tree,leaf,0,3.46,0,2.35,2,2.1,1);
      oval(tree,0x86a636,-.7,4.48,0,1.75,1.45,1.84,1);
      for(let j=0;j<19;j++) {
        const a=j*2.4;
        oval(tree,j%3 ? 0xec4925 : gold,2.05*Math.sin(a),2.8+j*.093,1.92*Math.cos(a),.23,.23,.23);
      }
    }
  }
  windowPane(g,0,6.64,4,1.5,1.13);
}

function hut(g) {
  const house=group(g,0,1.54,-.6);
  gable(house,6,5,3.1,2,0x639993,roof);
  box(house,oak,0,1.23,2.51,1.26,2.46,.12);
  for(const x of [-2,2]) windowPane(house,x,1.73,2.5,.94,1.12);
  box(g,wood,0,1.38,1,9,.34,10);
  for(const x of [-4,4]) for(const z of [-3,1,5.6]) rod(g,oak,[x,-1,z],[x,2.1,z],.24);
  for(const x of [2,3.2]) {
    rod(g,wood,[x,1.52,4],[x,2.94,4],.56);
    for (const y of [1.79,2.66]) rod(g,slate,[x,y,4],[x,y+.12,4],.59);
  }
  rod(g,oak,[-3,1.54,5],[-4,5.2,7.4],.075,.03);
  rod(g,trim,[-4,5.2,7.4],[-4,0,7.4],.018);
  oval(g,roof,-4,.13,7.4,.14,.23,.14);
  part(g,new THREE.TorusGeometry(.64,.16,6,16),gold,0,1.37,6.12);
}

function viaduct(g) {
  const face=new THREE.Shape().moveTo(-36,-1);
  for (let x=-24; x<=24; x+=24) {
    face.lineTo(x-10,-1);
    for(let i=0;i<=16;i++) {
      const a=i*Math.PI/16;
      face.lineTo(x-10*Math.cos(a),4.5+9*Math.sin(a));
      for(const side of [-1,1]) {
        box(g,i%2 ? stone : trim,side*2,4.5+9.3*Math.sin(a),x-10.3*Math.cos(a),.3,.78,2.05).rotation.x=a-Math.PI/2;
      }
    }
    face.lineTo(x+10,-1);
  }
  face.lineTo(36,-1).lineTo(36,15.2).lineTo(-36,15.2).closePath();
  part(g,new THREE.ExtrudeGeometry(face,{depth:4,bevelEnabled:false}),brick,2,0,0).rotation.y=-Math.PI/2;
  for (const z of [-35,-12,12,35]) {
    box(g,stone,0,1.2,z,5,3.6,4.5);
    box(g,stone,0,4.36,z,4.6,.65,4.3);
  }
  for (const side of [-1,1]) oval(g,leaf,0,0,side*49,17,17,26,1);
  box(g,slate,0,15.2,0,5,.53,72);
  for (const x of [-2,2]) {
    for(let z=-36;z<=36;z+=2) box(g,teal,x,16,z,.13,1.46,.14);
    box(g,teal,x,16.72,0,.16,.16,72);
  }
}

function dovecote(g) {
  tower(g,stone,1,2.7,4,4.76);
  tower(g,trim,5.34,6,3.7,3.7);
  tower(g,roof,10.54,4.52,.96,4.66);
  tower(g,trim,13.24,1.44,.96,.96);
  tower(g,slate,14.7,1.7,0,1.44);
  for (const y of [3,4.83,6.66,8.32]) tower(g,oak,y,.17,4.05,4.05);
  for (let i=0;i<12;i++) {
    const wall=group(g,0,0,0,(i+.5)*Math.PI/6);
    for (const y of [3.82,5.65,7.48]) {
      box(wall,glass,0,y,3.58,.56,.72,.13);
      rod(wall,glass,[0,y+.36,3.55],[0,y+.36,3.65],.28);
      box(wall,wood,0,y-.4,3.77,.96,.12,.5);
    }
  }
}

function glasshouse(g) {
  const house=group(g,0,0,0,Math.PI/2);
  gable(house,9,16,5.5,3.2,0x82bbbc,0x6ea6a7);
  box(house,stone,0,.73,0,9.32,2.22,16.3);
  for(const side of [-1,1]) {
    for(let z=-8;z<=8;z+=2) {
      box(house,trim,side*4.6,3.67,z,.17,3.7,.16);
      box(house,trim,side*2.36,7.28,z,6.14,.18,.16).rotation.z=-side*.62;
    }
    for (const y of [1.86,4.4,5.54]) box(house,trim,side*4.58,y,0,.22,.18,16.33);
    for(let x=-4;x<=4;x+=2) box(house,trim,x,3.68,side*8,.14,3.7,.26);
    for(let i=0;i<3;i++) flowers(g,side*(3.4+i*2.7),5.4);
  }
  const entry=group(g,0,0,5);
  gable(entry,4.6,3.6,4.48,2.14,trim,teal);
  box(entry,teal,0,2.2,1.82,2.74,4.4,.16);
  for (const x of [-.68,.68]) windowPane(entry,x,2.94,1.95,.82,1.7);
}

function regatta(g) {
  for(let i=-1;i<=1;i++) {
    const tent=group(g,8*i,0,i ? 0:2);
    const color = i ? teal : roof;
    for(const x of [-3,3]) for(const z of [-3,3]) rod(tent,oak,[x,0,z],[x,4,z],.11);
    for(let j=0;j<16;j++) {
      const edge = i => [4.7*Math.sin(i*Math.PI/8),0,4.7*Math.cos(i*Math.PI/8)];
      const panel = new THREE.BufferGeometry();
      panel.setAttribute('position',new THREE.Float32BufferAttribute([...edge(j),...edge(j+1),0,3.82,0],3));
      panel.computeVertexNormals();
      part(tent,panel,j%2 ? trim : color,0,3.9,0);
    }
    rod(tent,color,[0,3.51,0],[0,3.98,0],4.67,4.67,16);
    rod(tent,oak,[0,7,0],[0,9,0],.07);
    box(tent,color,-.8,8.56,0,1.65,.75,.08);
    box(tent,wood,0,1.32,0,5,.31,1.3);
    for(const x of [-2,2]) box(tent,oak,x,.72,0,.2,1.4,.92);
  }
  for(const x of [-13,13]) rod(g,oak,[x,0,7.6],[x,6.1,7.6],.12);
  for(let i=-12;i<=12;i++) {
    const y=4.25+.01*i*i;
    box(g,trim,i,y,7.6,1.1,.046,.046).rotation.z=.02*i;
    part(g,new THREE.ConeGeometry(.52,.92,3),[roof,teal,gold,trim][(i+12)%4],i,y-.43,7.6).rotation.x=Math.PI;
  }
}

function clearing(g) {
  oval(g,0x95b460,0,.23,0,6,.62,3.8,1);
  rod(g,oak,[-4,.77,-2],[-1.9,.77,-2.8],.45,.39);
  rod(g,wood,[-4.02,.77,-2],[-4.06,.77,-2],.37);
  for (let i=0;i<38;i++) {
    const x=Math.sin(1.3*i)*4.8, z=1.75+.63*Math.cos(i);
    const y=.85-.013*x*x;
    rod(g,leaf,[x,y-.42,z],[x,y,z],.022);
    oval(g,i%3 ? gold : trim,x,y,z,.084,.08,.09);
  }
}

function lodge(g) {
  oval(g,0x614538,0,.14,-.8,2.48,1.27,1.84,1);
  for(let i=0;i<60;i++) {
    const a=i*2.4, b=a+.48*Math.sin(i*4);
    const base=2.68+.34*Math.sin(i*17);
    const tip=.66+.49*Math.cos(i);
    rod(g,[oak,0x9c7149,0x61412c,wood][i%4],
      [base*Math.sin(a),.16,.79*base*Math.cos(a)-.8],
      [tip*Math.sin(b),1.76+Math.sin(a*2)*.21,tip*Math.cos(b)-.8],.1,.069);
  }
  for (let j=0;j<16;j++) {
    const branch=group(g,0,0,-.8,j*2.4);
    rod(branch,j%2 ? oak : wood,[-1.4,1.35,.23],[1.3,1.85,.65],.08,.064);
  }
  for (const x of [-4,3.8,5]) {
    rod(g,oak,[x,.25,-1.2],[x,1.25,-1.2],.51,.33);
    rod(g,0xffd48e,[x,1.25,-1.2],[x,1.68,-1.2],.33,.07);
  }
}

function perch(g) {
  rod(g,oak,[-2.6,-.3,-1],[-1.5,1.36,.47],.39,.21);
  rod(g,oak,[-1.6,1.31,.41],[.61,1.65,2],.21,.08);
  rod(g,oak,[-1.58,1.3,.44],[-1.78,2.26,.32],.17,.06);
  for (let j=0;j<20;j++) {
    const x=(j%2?1:-1)*(1.38+j*.11), z=.35+Math.cos(4*j)*.54;
    const y=1+Math.sin(j)*.45;
    rod(g,leaf,[x,-.2,z],[x+.24,y,z],.063,.01);
    if (j%3) rod(g,0x945933,[x+.19,y-.28,z],[x+.26,y+.1,z],.058);
  }
}

const models = {
  club, bridge, mill, light, 'water-mill':waterMill, cottages, clearing, clock,
  wharf, footbridge, ruins, orchard, hut, viaduct, dovecote, lodge, glasshouse,
  gatehouse, perch, regatta, deer:clearing, beaver:lodge, kingfisher:perch,
};

export function makeLandmark(id) {
  const model = new THREE.Group();
  models[id](model);
  return model;
}
