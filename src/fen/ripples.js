import { RingGeometry, Mesh, MeshBasicMaterial, DoubleSide, Vector3 } from 'three/webgpu';

// Leave the puddle where the blade touched the river. Two pairs per side
// allow a release to disperse while the next catch is already under way.
export function bladeRipples(scene,shell,boat){
  const geometry=new RingGeometry(.947,1,36,1,.21,5.68);
  function puddle(){
    const rings=[0,1].map(()=>{
      const ring=new Mesh(geometry,new MeshBasicMaterial({
        color:0xfff3d0,side:DoubleSide,transparent:true,depthWrite:false,
      }));
      ring.rotation.x=-Math.PI/2;
      ring.visible=false;
      scene.add(ring);
      return ring;
    });
    const centre=new Vector3();
    let start=-10,strength=0;
    return {
      strike(t,tip,power){
        centre.copy(tip);
        shell.localToWorld(centre);
        start=t;
        strength=power;
      },
      update(t){
        for(let i=0;i<2;i++){
          const ring=rings[i], age=t-start-i*.19;
          ring.visible=shell.visible&&age>=0&&age<1.72;
          if(!ring.visible)continue;
          const r=.08+Math.sqrt(age)*strength;
          ring.position.set(centre.x+age*.23,.009,centre.z);
          ring.rotation.z=age*.58+i*2.88;
          ring.scale.set(r*1.19,r*.89,1);
          ring.material.opacity=(1-age/1.72)**2*(i?.56:.81);
        }
      },
    };
  }
  const entry=[puddle(),puddle()],exit=[puddle(),puddle()];
  const tips=[boat.bladeL,boat.bladeR];
  let driving=false,wet=false;
  return (t,pose)=>{
    const drive=pose.mode==='drive';
    if(drive&&!driving){
      tips.forEach((tip,i)=>entry[i].strike(t,tip,.35));
      wet=true;
    }
    if(wet&&!drive&&pose.blade>-.02){
      tips.forEach((tip,i)=>exit[i].strike(t,tip,.57));
      wet=false;
    }
    driving=drive;
    for(const p of entry)p.update(t);
    for(const p of exit)p.update(t);
  };
}
