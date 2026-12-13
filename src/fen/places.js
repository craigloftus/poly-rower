import { Group } from 'three/webgpu';
import { Brush,dice,recycle } from './brush.js';
import { bank,places } from './river.js';
import * as upstream from './upstream.js';
import * as middle from './middle.js';
import * as downstream from './downstream.js';

const build={...upstream,...middle,...downstream};
export function settlements(scene,material){
  const active=new Map();
  function make(site){
    const group=new Group(),motions=[];
    group.position.set(site.x,0,bank(site.x,site.side));
    group.scale.z=site.side;
    scene.add(group);
    const b=new Brush();
    function part(p,draw,move){
      const detail=new Brush();
      draw(detail);
      const mesh=detail.mesh(material);
      // A moving sail or train must not leave a shadow in a static bake.
      mesh.layers.set(1);
      mesh.position.copy(p);
      group.add(mesh);
      motions.push(t=>move(mesh,t));
    }
    build[site.id]({b,r:dice(site.x*9813),part,site});
    group.add(b.mesh(material));
    return {group,motions};
  }
  return (x,t)=>{
    for(const site of places){
      if(Math.abs(site.x-x)<204){
        if(!active.has(site))active.set(site,make(site));
        for(const play of active.get(site).motions)play(t);
      }else if(active.has(site)){
        const {group}=active.get(site);
        scene.remove(group);
        group.children.forEach(recycle);
        group.clear();
        active.delete(site);
      }
    }
  };
}
