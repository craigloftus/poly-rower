import { MeshBasicMaterial, RingGeometry, Mesh, DoubleSide, MathUtils } from 'three/webgpu';

function rings(scene){
  const geo=new RingGeometry(.95,1,48);
  const waves=Array.from({length:3},()=>{
    const m=new Mesh(geo,new MeshBasicMaterial({color:0xffebc6,side:DoubleSide,transparent:true,depthWrite:false}));
    m.rotation.x=-Math.PI/2;
    scene.add(m);
    return m;
  });
  return (t,p,alpha)=>{
    for(const [i,m] of waves.entries()){
      const phase=(t*.55+i/3)%1;
      m.position.set(p.x,.013,p.z);
      m.scale.setScalar(.065+phase*.52);
      m.material.opacity=alpha*(1-phase);
    }
  };
}
export function bladeRipples(scene,shell,boat){
  const port=rings(scene),starboard=rings(scene);
  return t=>{
    const opacity=shell.visible?1:0;
    port(t,shell.localToWorld(boat.bladeL.clone()),opacity*MathUtils.smootherstep(.18-boat.bladeL.y,0,.15));
    starboard(t,shell.localToWorld(boat.bladeR.clone()),opacity*MathUtils.smootherstep(.18-boat.bladeR.y,0,.15));
  };
}
