import * as THREE from 'three';
import { cmat } from './scenery.js';

export const roof = 0xb95236, trim = 0xffedc5, teal = 0x255852, glass = 0x35565a;
export const oak = 0x81533c, wood = 0xc18a5c, stone = 0xb7aa91, gold = 0xffba50;

export function part(group, geometry, color, x, y, z) {
  const mesh = new THREE.Mesh(geometry, cmat(color));
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}
export function box(group, color, x, y, z, width, height, depth) {
  return part(group, new THREE.BoxGeometry(width, height, depth), color, x, y, z);
}
export function tower(group, color, y, height, top, base) {
  return part(group, new THREE.CylinderGeometry(top, base, height, 12), color, 0, y, 0);
}

export function group(parent, x=0, y=0, z=0, yaw=0) {
  const child = new THREE.Group();
  parent.add(child);
  child.position.set(x,y,z);
  child.rotation.y = yaw;
  return child;
}

const up = new THREE.Vector3(0,1,0);
export function rod(g, color, a, b, radius, tip=radius, sides=7) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const center = start.clone().lerp(end, .5);
  const mesh = part(g, new THREE.CylinderGeometry(tip, radius, start.distanceTo(end), sides), color, ...center);
  mesh.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
  return mesh;
}

export function oval(g, color, x,y,z, w,h,d, detail=0) {
  const mesh = part(g, new THREE.IcosahedronGeometry(1,detail), color, x,y,z);
  mesh.scale.set(w,h,d);
  return mesh;
}
