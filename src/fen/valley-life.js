import { Group } from 'three/webgpu';
import { Brush,dice,recycle } from './brush.js';
import { headwater, common, breach, harvest, survey, colony } from './floodplain.js';
import { crossing, neighbourhood } from './winter-line.js';

// Large shapes that can be read from several reaches travel together.
// No relation to the jumps in the inspector or to the shell's arrival.
const tracts=[
  [0,342,headwater],[636,849,common],[1498,1563,colony],[1805,1901,crossing],
  [1878,2010,neighbourhood],[2500,2650,harvest],[2800,2950,harvest],
  [3354,3644,breach],[3800,4070,survey],
];
export function valleyLife(scene,material){
  const active=new Map();
  function make([lo,,draw]){
    const group=new Group(),motions=[];
    scene.add(group);
    function part(p,shape,move){
      const mesh=shape.mesh(material);
      mesh.layers.set(1);
      mesh.position.copy(p);
      group.add(mesh);
      motions.push(t=>move(mesh,t));
    }
    const b=new Brush();
    draw(b,dice(lo*167),part,lo);
    group.add(b.mesh(material));
    return {group,motions};
  }
  return (x,t)=>{
    for(const tract of tracts){
      const [lo,hi]=tract;
      if(x>lo-235 && x<hi+235){
        if(!active.has(tract))active.set(tract,make(tract));
        for(const play of active.get(tract).motions)play(t);
      }else if(active.has(tract)){
        const {group}=active.get(tract);
        scene.remove(group);
        group.children.forEach(recycle);
        group.clear();
        active.delete(tract);
      }
    }
  };
}
