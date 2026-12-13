import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DEFAULT_CHARACTER, characterAsset } from './characters.js';
import { prepareCharacterSkinning } from './volume-skinning.js';

// The Blender cycle is two seconds: drive p, recovery 1+p. No second clock.
export class Rower {
  constructor(parent, prepare = prepareCharacterSkinning) {
    this.prepare = prepare;
    this.group = new THREE.Group();
    parent.add(this.group);
    this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.request = 0;
    this.ready = false;
    this.character = null;
  }

  async select(id = DEFAULT_CHARACTER) {
    const request = ++this.request;
    const gltf = await this.loader.loadAsync(characterAsset(`characters/${id}.glb`));
    if (request !== this.request) {
      this.disposeModel(gltf.scene);
      return false;
    }
    if (this.model) {
      this.mixer.stopAllAction();
      this.mixer.uncacheRoot(this.model);
      this.group.remove(this.model);
      this.disposeModel(this.model);
    }
    this.model = gltf.scene;
    this.prepare(this.model);
    this.model.traverse(mesh => {
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.material.shadowSide = THREE.BackSide;
      // The shadow must follow the same volume-preserving deformation.
      if (mesh.userData.volumePalette) {
        const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
        depth.onBeforeCompile = mesh.material.onBeforeCompile;
        depth.customProgramCacheKey = mesh.material.customProgramCacheKey;
        mesh.customDepthMaterial = depth;
        mesh.onBeforeShadow = mesh.onBeforeRender;
      }
    });
    this.group.add(this.model);
    this.mixer = new THREE.AnimationMixer(this.model);
    this.action = this.mixer.clipAction(gltf.animations.find((clip) => clip.name === 'RowingCycle'));
    this.action.setLoop(THREE.LoopOnce, 1);
    this.action.clampWhenFinished = true;
    this.action.play();
    this.character = id;
    this.ready = true;
    if (this.pose) this.update(this.pose);
    return true;
  }

  disposeModel(model) {
    const resources = new Set();
    model.traverse(mesh => {
      if (!mesh.isMesh) return;
      resources.add(mesh.geometry);
      if (mesh.isSkinnedMesh) resources.add(mesh.skeleton);
      if (mesh.customDepthMaterial) resources.add(mesh.customDepthMaterial);
      for (const material of [mesh.material].flat()) {
        resources.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
      }
    });
    for (const resource of resources) resource.dispose();
  }

  stand() {
    this.pose = null;
    this.mixer?.stopAllAction();
  }

  update(pose) {
    this.pose = pose;
    if (!this.ready) return;
    if (!this.action.isScheduled()) this.action.play();
    this.action.paused = false;
    this.mixer.setTime((pose.mode === 'drive' ? 0 : 1) + pose.p);
  }
}
