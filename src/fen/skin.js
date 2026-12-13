// The native rig uses dual quaternions. WebGPU doesn't run the WebGL
// onBeforeCompile hook, so blend the same four bone weights in TSL.
import { MeshStandardMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import { attribute, cross, dot, normalLocal, positionLocal, uniformArray } from 'three/tsl';
import { makePalette } from '../volume-skinning.js';

function deformation(palette){
  const indices=attribute('skinIndex','uvec4'), weights=attribute('skinWeight','vec4');
  const real=uniformArray(palette.real,'vec4'), dual=uniformArray(palette.dual,'vec4');
  const reference=real.element(indices.x);
  return ()=>{
    const rotation=reference.mul(weights.x).toVar();
    const displacement=dual.element(indices.x).mul(weights.x).toVar();
    for(const i of ['y','z','w']){
      const q=real.element(indices[i]);
      const w=dot(reference,q).lessThan(0).select(weights[i].negate(),weights[i]);
      rotation.addAssign(q.mul(w));
      displacement.addAssign(dual.element(indices[i]).mul(w));
    }
    const magnitude=rotation.length().toVar();
    const r=rotation.div(magnitude).toVar(), d=displacement.div(magnitude).toVar();
    const rotate=v=>v.add(cross(r.xyz,cross(r.xyz,v).add(v.mul(r.w))).mul(2));
    const offset=d.xyz.mul(r.w).sub(r.xyz.mul(d.w)).add(cross(r.xyz,d.xyz)).mul(2);
    normalLocal.assign(rotate(normalLocal));
    positionLocal.assign(rotate(positionLocal).add(offset));
    return positionLocal;
  };
}

export function fenSkin(model){
  // The cast shares one bind space and skeleton across all its materials.
  let setupPosition, palette, frame=-1;
  function update(renderer){
    if(frame===renderer.info.frame)return;
    frame=renderer.info.frame;
    palette.update();
  }
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    if(!setupPosition){
      palette=makePalette(mesh.skeleton,mesh);
      setupPosition=deformation(palette);
    }
    const skin=new MeshStandardNodeMaterial();
    MeshStandardMaterial.prototype.copy.call(skin,mesh.material);
    skin.setupPosition=setupPosition;
    mesh.material=skin;
    mesh.onBeforeRender=mesh.onBeforeShadow=update;
  });
}
