import * as THREE from 'three';
import { cmat } from './scenery.js';

const roof = 0xb95236, trim = 0xffedc5, teal = 0x255852, glass = 0x35565a;
const oak = 0x81533c, wood = 0xc18a5c, stone = 0xb7aa91, gold = 0xffba50;

function part(group, geometry, color, x, y, z) {
  const mesh = new THREE.Mesh(geometry, cmat(color));
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}
function box(group, color, x, y, z, width, height, depth) {
  return part(group, new THREE.BoxGeometry(width, height, depth), color, x, y, z);
}
function tower(group, color, y, height, top, base) {
  return part(group, new THREE.CylinderGeometry(top, base, height, 12), color, 0, y, 0);
}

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
  for (let i = 0; i < 4; i++) {
    const sail = new THREE.Group();
    sail.position.set(0, 9.7, 3.86);
    sail.rotation.z = .51 + Math.PI/2*i;
    box(sail, oak, 0, 4, 0, .23, 8, .2);
    box(sail, 0xffe5a7, .71, 5.13, 0, 1.24, 5.68, .12);
    for(let j=3; j<=8; j++) box(sail, wood, .68, j, .07, 1.4, .08, .18);
    g.add(sail);
  }
  part(g, new THREE.IcosahedronGeometry(.64, 0), roof, 0, 9.7, 3.93);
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

export function makeLandmark(kind) {
  const group = new THREE.Group();
  [club, bridge, mill, light][kind](group);
  return group;
}
