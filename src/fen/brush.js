// Flat facets, painted in display colours. The fourth channel is wind flexibility.
import { BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute, IcosahedronGeometry, Mesh, Vector3 } from 'three/webgpu';

export const V = (x,y,z) => new Vector3(x,y,z);
export const up = V(0,1,0);
export const tau = Math.PI*2;
export const offset = (p,x,y,z) => V(p.x+x,p.y+y,p.z+z);
export const along = (p,q,f) => p.clone().lerp(q,f);
export const radial = (p,a,r,h=0) => offset(p,r*Math.cos(a),h,r*Math.sin(a));
export function dice(seed) {
  return (lo=0,hi=1) => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return lo+(hi-lo)*seed/4294967296;
  };
}
export function mix(a,b,f) {
  const channel = shift => Math.round(((a>>shift)&255)*(1-f)+((b>>shift)&255)*f);
  return (channel(16)<<16)|(channel(8)<<8)|channel(0);
}
const balls = [0,1].map(level=>{
  const p = new IcosahedronGeometry(1,level).attributes.position;
  return Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i));
});
const sun=V(.47,.56,-.68).normalize();
const ax=V(1,0,0),az=V(0,0,1);
// WebGPU caches a draw record on the shared material for each mesh.
// Keep those identities bounded when exchanging river reaches. Only the
// vertex buffers belong to a particular stretch of bank or bed.
const spare=new WeakMap();
export function recycle(mesh){
  mesh.geometry.dispose();
  // A culled mesh can keep its previous draw record until it next appears.
  // Release the CPU copies too. These generated buffers are never shared.
  for(const attribute of Object.values(mesh.geometry.attributes))attribute.array=null;
  const key=mesh.material;
  if(!spare.has(key))spare.set(key,[]);
  spare.get(key).push(mesh);
}

export class Brush {
  points=[];
  paint=[];
  vertex(p,c,w) {
    this.points.push(p.x,p.y,p.z);
    this.paint.push(c>>16,c>>8&255,c&255,Math.min(255,w*255));
  }
  tri(a,b,c,col,w=0) {
    this.vertex(a,col,w); this.vertex(b,col,w); this.vertex(c,col,w);
  }
  quad(a,b,c,d,col,w=0) {
    this.tri(a,b,c,col,w); this.tri(c,d,a,col,w);
  }
  // A wrap light and a narrow warm edge instead of shiny plastic highlights.
  oval(p,x,y,z,col,detail=0,w=0,rim=0xffdd86,contrast=.23) {
    const ball=balls[detail];
    const point=v=>offset(p,v.x*x,v.y*y,v.z*z);
    for(let i=0;i<ball.length;i+=3){
      const a=ball[i],b=ball[i+1],c=ball[i+2];
      const l=(a.dot(sun)+b.dot(sun)+c.dot(sun))*.4;
      const face=l<0?mix(col,0x273453,-l*contrast):mix(col,rim,contrast*l);
      this.tri(point(a),point(b),point(c),face,w);
    }
  }
  rod(a,b,r,s,col,n=5,w=0) {
    const d=b.clone().sub(a).normalize();
    const u=d.clone().cross(Math.abs(d.y)>.94?az:up).normalize(),v=d.clone().cross(u);
    let last=u;
    for(let i=1;i<=n;i++){
      const t=i*tau/n;
      const next=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t));
      const l=last.dot(sun);
      const face=l>0?mix(col,0xffd489,l*.29):mix(col,0x232241,-l*.28);
      const p=a.clone().addScaledVector(last,r), q=a.clone().addScaledVector(next,r);
      const k=b.clone().addScaledVector(next,s), j=b.clone().addScaledVector(last,s);
      this.quad(p,q,k,j,face,w);
      last=next;
    }
  }
  path(ps,rs,c,n=6){
    for(let i=1;i<ps.length;i++){
      this.rod(ps[i-1],ps[i],rs[i-1],rs[i],c,n);
      if(i<ps.length-1)this.oval(ps[i],rs[i]*1.11,rs[i]*1.11,rs[i]*1.11,c);
    }
  }
  box(p,x,y,z,col,angle=0) {
    const a=ax.clone().applyAxisAngle(up,angle).multiplyScalar(x/2);
    const b=up.clone().multiplyScalar(y/2),c=az.clone().applyAxisAngle(up,angle).multiplyScalar(z/2);
    const pt=(i,j,k)=>p.clone().addScaledVector(a,i).addScaledVector(b,j).addScaledVector(c,k);
    for(const s of [-1,1]){
      this.quad(pt(s,-1,-1),pt(s,1,-1),pt(s,1,1),pt(s,-1,1),col);
      this.quad(pt(-1,s,-1),pt(1,s,-1),pt(1,s,1),pt(-1,s,1),mix(col,0xffdc91,.36));
      this.quad(pt(-1,-1,s),pt(1,-1,s),pt(1,1,s),pt(-1,1,s),mix(col,s<0?0xffc080:0x382745,.22));
    }
  }
  mesh(material){
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(this.points,3));
    geo.setAttribute('pigment',new Uint8BufferAttribute(this.paint,4,true));
    const mesh=spare.get(material)?.pop();
    if(!mesh)return new Mesh(geo,material);
    mesh.geometry=geo;
    mesh.position.set(0,0,0);
    mesh.scale.setScalar(1);
    mesh.rotation.set(0,0,0,'XYZ');
    mesh.visible=true;
    mesh.layers.set(0);
    mesh.userData={};
    return mesh;
  }
}
