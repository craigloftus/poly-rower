import { MeshBasicMaterial, RingGeometry, Mesh, DoubleSide, MathUtils } from 'three/webgpu';
import { Brush, V, dice } from './brush.js';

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
// A single roost in the last marsh. Each bird follows a different point
// along a banking flight, so a turn rolls from the front to the back.
// One dynamic vertex buffer includes both wings of the whole flock.
function starlings(scene,material){
  const b=new Brush(),r=dice(753),flock=[];
  const origin=V(0,0,0);
  for(let i=0;i<970;i++){
    flock.push([r(-1,1),r(-1,1),r(-1,1),r(0,6.28)]);
    for(let k=0;k<2;k++)b.tri(origin,origin,origin,0x322e3b);
  }
  const birds=b.mesh(material);
  birds.position.set(4847,0,3);
  birds.frustumCulled=false;
  scene.add(birds);
  const points=birds.geometry.attributes.position;
  return (t,x)=>{
    birds.visible=x>4470;
    if(!birds.visible)return;
    let j=0;
    for(const [u,v,w,phase] of flock){
      const f=t*.22+u*.84;
      const turn=Math.sin(f);
      const h=9+6*Math.cos(f*2.1)+v*(4.6+3.2*turn);
      const a=22*turn+11*w;
      const z=27*Math.cos(f)+u*14+v*4;
      const y=2+Math.abs(h)+Math.sin(phase+t);
      const beat=.18*Math.cos(t*28+phase);
      for(const s of [-1,1]){
        points.setXYZ(j++,a-.13,y-.081,z-.18);
        points.setXYZ(j++,a+.124,y+.073,z+.18);
        points.setXYZ(j++,a+.32*s,y+beat+s*.19*turn,z-.22*s);
      }
    }
    points.needsUpdate=true;
  };
}

export function wildlife(scene,material){
  const roost=starlings(scene,material);
  const port=rings(scene),starboard=rings(scene);
  return (t,x,shell,boat)=>{
    roost(t,x);
    const opacity=shell.visible?1:0;
    port(t,shell.localToWorld(boat.bladeL.clone()),opacity*MathUtils.smootherstep(.18-boat.bladeL.y,0,.15));
    starboard(t,shell.localToWorld(boat.bladeR.clone()),opacity*MathUtils.smootherstep(.18-boat.bladeR.y,0,.15));
  };
}
