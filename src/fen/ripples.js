import { DataTexture, LinearFilter, Vector2, Vector3, InstancedMesh, OctahedronGeometry, MeshBasicMaterial, Matrix4 } from 'three/webgpu';
import { dice } from './brush.js';

// A small patch of water moving with the current. Only advance its storage
// by whole cells as the boat travels. Waves keep their place in the river.
const W=224,H=160,cell=.08,step=1/60;
export const patchSize=new Vector2(W*cell,H*cell);

export function wakeField(){
  const origin=new Vector2();
  let height=new Float32Array(W*H),last=new Float32Array(W*H);
  const bubbles=new Float32Array(W*H);
  const pixels=new Uint8Array(W*H*4);
  const map=new DataTexture(pixels,W,H);
  map.magFilter=map.minFilter=LinearFilter;
  const edge=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const d=Math.min(i,j,W-1-i,H-1-j);
    edge[j*W+i]=Math.min(1,d/10);
  }

  function follow(x,z,a,dt){
    origin.x+=.36*Math.cos(a)*dt;
    origin.y+=.36*Math.sin(a)*dt;
    const dx=Math.round((x-origin.x)/cell)-145;
    const dz=Math.round((z-origin.y)/cell)-H/2;
    if(!dx&&!dz)return;
    origin.x+=dx*cell;
    origin.y+=dz*cell;
    const shift=dx+dz*W;
    for(const data of [height,last,bubbles]){
      if(Math.abs(dx)>=W||Math.abs(dz)>=H){data.fill(0);continue;}
      data.copyWithin(Math.max(0,-shift),Math.max(0,shift));
      if(dz>0)data.fill(0,(H-dz)*W);
      if(dz<0)data.fill(0,0,-dz*W);
      if(dx)for(let j=0;j<H;j++){
        const start=j*W+(dx>0?W-dx:0);
        data.fill(0,start,start+Math.abs(dx));
      }
    }
  }

  // Apply pressure over an area, with a separate tracer for entrained air.
  function press(x,z,radius,power,air){
    const u=(x-origin.x)/cell-.5,v=(z-origin.y)/cell-.5,r=radius/cell;
    const left=Math.max(1,Math.ceil(u-r)),right=Math.min(W-1,u+r);
    const top=Math.max(1,Math.ceil(v-r)),bottom=Math.min(H-1,v+r);
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
      const f=1-((i-u)**2+(j-v)**2)/(r*r);
      if(f<=0)continue;
      const k=j*W+i;
      last[k]-=power*f*f;
      bubbles[k]=Math.min(1,bubbles[k]+air*f*f);
    }
  }

  // Damped 2D wave equation. A soft boundary absorbs outgoing crests.
  function advance(){
    for(let k=W+1;k<W*(H-1)-1;k++){
      const h=height[k];
      const lap=height[k-1]+height[k+1]+height[k-W]+height[k+W]-4*h;
      last[k]=(h+.976*(h-last[k])+.098*lap)*edge[k];
      bubbles[k]*=.983*edge[k];
    }
    const tmp=height; height=last; last=tmp;
  }
  function publish(){
    for(let k=W+1;k<W*(H-1)-1;k++){
      const i=k*4;
      pixels[i]=128+Math.max(-127,Math.min(127,520*(height[k+1]-height[k-1])));
      pixels[i+1]=128+Math.max(-127,Math.min(127,520*(height[k+W]-height[k-W])));
      pixels[i+2]=255*bubbles[k];
      pixels[i+3]=255*edge[k];
    }
    map.needsUpdate=true;
  }
  function clear(){
    height.fill(0);last.fill(0);bubbles.fill(0);
    pixels.fill(0);map.needsUpdate=true;
  }
  clear();
  return {map,origin,follow,press,advance,publish,clear};
}

// Brief beads pulled up by the spoons. One instanced draw for both blades.
function spray(parent){
  const mesh=new InstancedMesh(new OctahedronGeometry(1),new MeshBasicMaterial({color:0xf5fff0}),36);
  mesh.frustumCulled=false;
  mesh.visible=false;
  parent.add(mesh);
  const matrix=new Matrix4();
  let drops=[];
  function scatter(p,t,s,exit){
    const r=dice(Math.floor(t*397)+s);
    for(let i=0;i<(exit?13:8);i++){
      drops.push({t,x:p.x+r(-.11,.11),z:p.z+s*r(-.15,.06),
        vx:r(-.75,.56),vy:r(.48,exit?1.78:1.32),vz:s*r(-.44,.85),size:r(.007,.02)});
    }
  }
  function update(t){
    mesh.count=0;
    drops=drops.filter(d=>{
      const a=t-d.t,y=.028+a*(d.vy-4.905*a);
      if(y<0)return false;
      const w=d.size*(1-a);
      matrix.makeScale(w,w*(1+Math.abs(d.vy-9.81*a)),w);
      matrix.setPosition(d.x+a*d.vx,y,d.z+a*d.vz);
      mesh.setMatrixAt(mesh.count++,matrix);
      return true;
    });
    mesh.visible=mesh.count>0;
    mesh.instanceMatrix.needsUpdate=mesh.visible;
  }
  return {scatter,update,clear(){drops=[];mesh.visible=false;}};
}

function hullPressure(field,x,z,c,s,t,glide,thrust){
  // The fine ends rise clear of the water. Displace it at the
  // shoulders of the submerged hull, with a smaller stern return.
  const load=glide*(.83+.17*thrust);
  field.press(x+2.12*c,z+2.12*s,.22,.014*load,.007*glide);
  field.press(x+1.72*c,z+1.72*s,.31,.006*load,.006*glide);
  field.press(x-1.86*c,z-1.86*s,.26,-.009*glide,.019*glide);
  // A narrow tongue of turbulent water closes behind the keel.
  const curl=.086*Math.sin(t*7.4)+.041*Math.sin(t*12.1);
  field.press(x-2.31*c-s*curl,z-2.31*s+c*curl,.205,.009*load,.135*glide);
  for(const side of [-1,1]){
    const twist=side*(.11+.07*Math.cos(9*t+side))-.53*curl;
    field.press(x-2.68*c-s*twist,z-2.68*s+c*twist,.17,.005*Math.sin(t*11+side)*load,.06*glide);
    const spread=.18+.07*Math.sin(t*8+side);
    field.press(x-1.62*c-s*spread*side,z-1.62*s+c*spread*side,.19,.006*glide,.014*glide);
  }
}

function stirPuddles(field,eddies,t){
  // A pair of rotating disturbances stays in the puddle after
  // extraction. The shell travels on as they widen and lose energy.
  for(const e of eddies){
    const age=t-e.start;
    if(age<0||age>1.72)continue;
    const strength=(1-age/1.72)**2;
    const radius=.16+age*.24;
    const turn=age*(7-1.8*age);
    const dx=radius*Math.cos(turn),dz=e.side*radius*Math.sin(turn);
    field.press(e.x+age*.29+dx,e.z+dz,.185,.033*strength,.27*strength);
    field.press(e.x+age*.29-dx,e.z-dz,.21,-.031*strength,.24*strength);
  }
}

export function bladeRipples(parent,shell,boat,field){
  const drops=spray(parent);
  const eddies=[];
  const blades=[boat.bladeL,boat.bladeR].map((tip,i)=>({
    tip,side:i?-1:1,from:new Vector3(),to:new Vector3(),point:new Vector3(),
  }));
  let wet=false,elapsed=0,quiet=5;
  const prev=new Vector3();
  return (t,dt,pose,speed)=>{
    if(!dt)return;
    const p=shell.position,a=-shell.rotation.y;
    const jumped=p.distanceToSquared(prev)>1;
    if(!shell.visible||jumped){
      if(quiet<5){field.clear();drops.clear();eddies.length=0;}
      quiet=5;wet=false;elapsed=0;
    }
    const drive=pose.mode==='drive';
    // The fitted recovery can stop at easy oars. Release as the face
    // feathers out, before the wrists have completed their whole lift.
    const contact=drive||(wet&&pose.feather<.5&&pose.blade<0);
    if(!shell.visible){prev.copy(p);return;}
    if(contact||speed>.08)quiet=0;
    else if(quiet<5){
      quiet+=dt;
      if(quiet>=5)field.clear();
    }

    for(const blade of blades){
      blade.to.copy(blade.tip);
      shell.localToWorld(blade.to);
      if(jumped)blade.from.copy(blade.to);
    }
    if(quiet<5){
      if(jumped)prev.copy(p);
      const c=Math.cos(a),s=Math.sin(a);
      const glide=Math.min(1,speed/3.4);
      field.follow(p.x,p.z,a,dt);
      const count=Math.floor((elapsed+dt)/step);
      elapsed+=dt-count*step;
      for(let i=1;i<=count;i++){
        const f=i/count;
        const x=prev.x+(p.x-prev.x)*f,z=prev.z+(p.z-prev.z)*f;
        const now=t-elapsed-(count-i)*step;
        hullPressure(field,x,z,c,s,now,glide,pose.thrust);
        for(const b of blades){
          const q=b.point.lerpVectors(b.from,b.to,f);
          if(contact){
            const force=.28+.72*pose.thrust;
            field.press(q.x,q.z,.26,-.042*force,.37*force);
            field.press(q.x-.23*c,q.z-.23*s,.21,.033*force,.19*force);
          }
        }
        stirPuddles(field,eddies,now);
        field.advance();
      }
      if(contact!==wet)for(const b of blades){
        const q=b.to;
        field.press(q.x,q.z,wet?.33:.26,wet?.174:-.128,.86);
        if(wet){
          if(eddies.length===4)eddies.shift();
          eddies.push({x:q.x,z:q.z,start:t,side:b.side});
        }
        drops.scatter(q,t,b.side,wet);
      }
      wet=contact;
      drops.update(t);
      field.publish();
    }
    for(const b of blades)b.from.copy(b.to);
    prev.copy(p);
  };
}
