import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from './util.js';

const painted = new Map();
function paint(geo, {color, side}) {
  if (!painted.has(side)) painted.set(side, mat(0xffffff, {side, vertexColors:true}));
  const colors = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return painted.get(side);
}

// For opaque, untextured scenery only. Keep spatial cells separately culled;
// bake transforms once, retaining every original triangle and facet normal.
export function batchScenery(group, cellSize = Infinity, bakeColors = false) {
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  const batches = new Map(), originals = new Set();
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    const transform = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geo.deleteAttribute('uv');
    geo.applyMatrix4(transform);
    geo.computeBoundingBox();
    const center = geo.boundingBox.getCenter(new THREE.Vector3());
    const material = bakeColors ? paint(geo, mesh.material) : mesh.material;
    const key = `${material.uuid}:${Math.floor(center.x / cellSize)}:${Math.floor(center.z / cellSize)}`;
    if (!batches.has(key)) batches.set(key, { material, geometries: [] });
    batches.get(key).geometries.push(geo);
    originals.add(mesh.geometry);
  });
  group.clear();
  for (const { material, geometries } of batches.values()) {
    const merged = mergeGeometries(geometries);
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, material);
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    for (const geometry of geometries) geometry.dispose();
  }
  for (const geometry of originals) geometry.dispose();
  return group;
}
