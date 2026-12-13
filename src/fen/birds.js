import { Group, MathUtils } from 'three/webgpu';
import { Brush, V, mix, offset, along, dice, tau } from './brush.js';
import { snagSite, shelfSite } from './deadwood.js';
import { bank } from './river.js';
import { limb } from './tree.js';

const {cos,sin,PI}=Math;
const ink=0x23252b, chalk=0xfff6df, silver=0xbfc8d2, umber=0x584135;
const ease=MathUtils.smootherstep;

function part(parent,paint,draw){
  const b=new Brush();
  draw(b);
  const mesh=b.mesh(paint);
  parent.add(mesh);
  return mesh;
}

// Longitudinal sections along the folded bird, facing +x. Each line gives
// x, mid-height, half-depth and half-beam. The mantle and belly share edges.
function mantle(b,sections,tones){
  let last;
  for(const [x,y,h,w] of sections){
    const ring=[];
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      ring.push(V(x,y+h*cos(a),w*sin(a)));
    }
    if(last)for(let j=0;j<12;j++){
      const k=(j+1)%12,colour=tones[Math.min(j,11-j)];
      b.quad(last[j],ring[j],ring[k],last[k],j<6?mix(colour,ink,.09):colour);
    }
    last=ring;
  }
}

function feather(b,a,tip,w,c){
  const mid=along(a,tip,.61);
  const ridge=offset(mid,0,.003,Math.sign(a.z)*w*.28);
  const l=offset(mid,0,w,0),r=offset(mid,0,-w,0);
  b.quad(a,l,tip,ridge,c);
  b.quad(a,ridge,tip,r,mix(c,ink,.21));
}

// Long, overlapping primaries, shorter coverts, then the leading edge.
function wings(b,raptor){
  const r=dice(73);
  const base=raptor?umber:0x78899e;
  // Folded wrist, elbow and primaries taper down the outside of the
  // breast. The flight feathers ride on the same curved surface.
  const sections=raptor?[
    [.137,.344,0,.061],[.104,.351,.051,.099],[.044,.352,.089,.122],
    [-.044,.339,.107,.127],[-.13,.29,.082,.107],[-.229,.203,.059,.078],[-.338,.109,0,.037]
  ]:[
    [.193,.059,0,.05],[.158,.05,.055,.093],[.072,.049,.094,.122],
    [-.036,.049,.113,.133],[-.161,.02,.102,.114],[-.258,-.017,.067,.084],[-.377,-.077,0,.036]
  ];
  for(const s of [-1,1]){
    const point=(i,f)=>{
      const [x,y,h,w]=sections[i];
      return V(x,y+h*(1-2*f),s*(w-h*.52*(1-sin(f*PI))));
    };
    for(let i=1;i<sections.length;i++)for(let j=0;j<8;j++){
      const f=j/8,g=f+.125;
      const edge=!raptor&&i<3&&j>=i&&j<7-i;
      const c=i>4?mix(ink,base,.39):edge?mix(base,0x233246,i===1?.91:.68):base;
      const outer=point(i,f),lower=point(i,g);
      b.quad(point(i-1,f),outer,lower,point(i-1,g),mix(c,0xcfb898,r(0,.16)));
      if(!j||j===7){
        const a=point(i-1,j?1:0),q=j?lower:outer;
        b.quad(a,q,offset(q,0,j?.022:-.022,-s*q.z),offset(a,0,j?.022:-.022,-s*a.z),c);
      }
    }
    if(!raptor)for(let j=0;j<6;j++){
      const f=.23+j*.092;
      const root=point(1,f);
      const tip=along(point(2,f+.14),point(3,f+.17),r(.09,.52));
      tip.z+=s*.008;
      feather(b,root,tip,.014,j%2?0x3d4c61:0x485870);
    }
    for(let i=2;i<=5;i++)for(let j=0;j<7;j++){
      const f=(j+.5)/7;
      const p=point(i,f);
      const tip=along(p,point(i+1,f),r(.72,1.15)-f*.25);
      tip.z+=s*.006;
      const shade=i===5?mix(ink,base,r(.21,.68)):mix(base,raptor?0xaf8661:0xc9d0da,r(.07,.41));
      feather(b,p,tip,i===5?.019:.026,shade);
      if(i<5)b.tri(tip,offset(tip,.021,.012,s*.004),offset(tip,.016,-.004,s*.003),mix(shade,chalk,.36));
    }
  }
}

function eye(b,p,s,scale){
  b.oval(p,scale,scale,.006,ink,1);
  const iris=offset(p,.001,0,.003*s);
  b.oval(iris,.85*scale,.84*scale,.005,0xffc63a,1);
  b.oval(offset(iris,.002,0,.003*s),scale*.47,scale*.53,.004,0x141717,1);
  b.oval(offset(iris,.003,.003,.007*s),.0017,.0017,.0017,0xfffffc);
}

function osprey(scene,paint){
  const bird=new Group();
  part(bird,paint,b=>{
    mantle(b,[[-.285,.149,0,0],[-.193,.187,.047,.051],[-.116,.254,.078,.085],
      [-.041,.297,.136,.105],[.057,.31,.152,.111],[.122,.324,.111,.081],
      [.158,.336,.071,.047],[.163,.346,0,0]],
      [umber,0x60483a,0x866c51,chalk,chalk,0xdcd3b9]);
    wings(b,true);
    for(const s of [-1,1]){
      b.oval(V(.018,.19,s*.052),.058,.08,.052,chalk,1);
      limb(b,[V(.005,.18,s*.048),V(-.015,.121,s*.061),V(.019,.043,s*.067)],
        [.022,.014,.013],0x939b98,7);
      for(let j=0;j<4;j++){
        const dir=j===0?-1:1;
        const z=s*(.066+(j-1.5)*.017);
        const p=V(.012,.038,z),q=V(.043*dir,.014,z+.005*s),k=V(.061*dir,-.039,z+.006*s);
        limb(b,[p,q,k],[.012,.009,.005],0x929994,5);
        b.rod(k,offset(k,-.022*dir,-.026,0),.006,.001,ink);
      }
      // Broken brown necklace above the white breast.
      for(let j=0;j<8;j++){
        const f=j/8;
        b.tri(V(.161-.06*f,.367+.032*f,s*.087*f),V(.168-.049*f,.34+.037*f,s*.09*f),
          V(.154-.06*f,.379+.032*f,s*(.014+.087*f)),j%2?0x7d6043:0xae9570);
      }
    }
  });
  const head=part(bird,paint,b=>{
    mantle(b,[[-.107,-.041,0,0],[-.085,-.018,.074,.06],[-.034,.001,.083,.081],
      [.02,.004,.081,.08],[.065,0,.064,.057],[.084,-.01,.033,.033],[.091,-.014,0,0]],
      [chalk,0xfffbea,0xf6f0db,0xede7d4,chalk,0xe8dbc5]);
    for(const s of [-1,1]){
      b.quad(V(.065,.019,.061*s),V(.011,.029,.084*s),V(.009,-.008,.084*s),V(.066,.002,.062*s),0x382b24);
      b.quad(V(.011,.029,.084*s),V(-.056,.009,.083*s),V(-.061,-.042,.082*s),V(.009,-.008,.084*s),0x392920);
      feather(b,V(-.028,-.009,.083*s),V(-.112,-.067,s*.061),.024,0x382b24);
      b.tri(V(.062,.017,.059*s),V(-.041,.004,.086*s),V(-.113,-.015,.062*s),0x332625);
      for(let j=0;j<5;j++){
        const z=(j+1)*.012*s;
        const p=V(.008,.087-j*.005,z);
        feather(b,p,V(-.118,.044-j*.011,z*1.19),.012,j%2?0xd2bd97:0xfffbe6);
      }
      eye(b,V(.043,.011,s*.076),s,.014);
      b.tri(V(.082,.028,.053*s),V(.051,.024,.084*s),V(-.01,.039,.081*s),chalk);
    }
    // Slate cere and down-curving black hook.
    mantle(b,[[.061,-.018,.025,.038],[.097,-.014,.026,.027],[.124,-.023,.017,.013],[.129,-.046,.009,.005],[.117,-.059,0,0]],
      [0x485565,ink,ink,ink,0x131315,ink]);
    for(const s of [-1,1])b.oval(V(.084,-.008,s*.029),.013,.012,.009,0x777f82);
  });
  head.position.set(.074,.458,0);
  scene.add(bird);
  return (site,t)=>{
    bird.visible=!!site;
    if(!site)return;
    bird.position.copy(site.perch);
    bird.rotation.y=site.s*(PI*.5+site.lean*.64);
    head.rotation.y=.31*sin(t*.79)+.57*Math.tanh(3.1*sin(.47*t));
    head.rotation.z=-.12-.3*ease(sin(t*1.38),.49,.95);
  };
}

function heron(scene,paint){
  const bird=new Group();
  const body=part(bird,paint,b=>{
    mantle(b,[[-.339,-.061,0,0],[-.24,-.033,.059,.069],[-.133,.002,.101,.096],
      [.023,.016,.136,.117],[.124,.025,.118,.096],[.185,.049,.079,.063],[.218,.067,0,0]],
      [0x98aaba,0x8796a8,0x8092a4,0xc4ced4,0xe8e6dd,0xd5d6d4]);
    wings(b,false);
    for(const s of [-1,1]){
      b.oval(V(-.02,-.073,.046*s),.063,.083,.04,0x98a3ac,1);
      for(let i=0;i<6;i++){
        const x=.13+i*.012;
        b.tri(V(x,.085,.072*s),V(x+.03,.043,.069*s),V(x-.059,-.118+.012*i,.084*s),i%2?chalk:silver);
      }
    }
  });
  const neck=part(body,paint,b=>{
    const path=[V(0,0,0),V(.065,.087,0),V(.049,.158,0),V(-.026,.269,0),
      V(-.041,.328,0),V(-.008,.398,0),V(.058,.431,0)];
    // Two broken ink lines run along the throat into a loose white bib.
    const widths=[.087,.069,.051,.039,.034,.039,.041];
    limb(b,path,widths,0xf1eee3,11);
    for(const s of [-1,1]){
      for(let i=1;i<=4;i++)for(let k=0;k<3;k++){
        const f=(k+.36)/3;
        const w=widths[i-1]*(1-f)+widths[i]*f;
        const p=offset(along(path[i-1],path[i],f),w*.52,0,s*w*.88);
        b.tri(offset(p,-.006,.007,0),offset(p,.005,.006,0),offset(p,-.004,-.018,0),0x404852);
      }
      for(let i=0;i<6;i++){
        const p=V(.089-i*.007,.074,.033*s);
        const q=V(.103-i*.011,-.018,.034*s);
        const tip=V(.048-i*.017,-.122+.011*i,.043*s);
        b.tri(p,q,tip,i%2?0xe9e3d5:chalk);
      }
    }
  });
  neck.position.set(.129,.069,0);
  const head=part(neck,paint,b=>{
    mantle(b,[[-.092,-.02,0,0],[-.056,0,.045,.04],[-.009,.006,.052,.05],
      [.053,0,.038,.039],[.084,-.006,.02,.021],[.091,0,0,0]],
      [chalk,chalk,0xf6f2e4,chalk,0xe5e1d7,silver]);
    for(const s of [-1,1]){
      feather(b,V(.046,.026,.039*s),V(-.103,.026,.03*s),.019,0x252833);
      b.tri(V(.027,.033,.046*s),V(-.057,.046,.024*s),V(-.091,.011,.032*s),ink);
      limb(b,[V(-.035,.037,.028*s),V(-.125,.011,.023*s),V(-.21,-.061,.037*s)],[.009,.005,.001],ink,5);
      eye(b,V(.037,.009,.042*s),s,.0095);
    }
    mantle(b,[[.056,-.003,.018,.035],[.099,-.006,.018,.019],[.245,-.012,0,0]],
      [0xe59235,0xf9ab33,0xffb627,0xa35124,0xffcd52,0xf5ab36]);
  });
  head.position.set(.067,.427,0);
  const legs=[-1,1].map(s=>{
    const bone=()=>part(bird,paint,b=>b.rod(V(0,0,0),V(0,1,0),.012,.008,0x867441,7));
    const foot=part(bird,paint,b=>{
      for(let j=-1;j<=1;j++)b.rod(V(0,0,0),V(.112,-.008,.066*j),.009,.002,0x958252,5);
    });
    return {s,upper:bone(),lower:bone(),foot};
  });
  const axis=V(0,1,0),delta=V(0,0,0);
  function segment(mesh,a,b){
    mesh.position.copy(a);
    mesh.scale.y=delta.subVectors(b,a).length();
    mesh.quaternion.setFromUnitVectors(axis,delta.normalize());
  }
  scene.add(bird);
  return (site,t)=>{
    bird.visible=!!site;
    if(!site)return;
    // The body advances between planted feet, then freezes to watch the pool.
    const cycle=t%32,phase=cycle%16;
    const turn=PI*(ease(cycle,13,16)+ease(cycle,29,32));
    const stride=phase*.68,dist=Math.min(6,stride);
    const x=site.x+(cycle<16?1:-1)*(.19*dist-.57);
    const z=bank(x,site.s)-site.s*1.38;
    bird.position.set(x,0,z);
    bird.rotation.y=-Math.atan(site.slope)+turn+site.s*.27*cos(turn);
    body.position.y=.464+.012*cos(PI*dist);
    const look=ease(phase,8.9,11.2)*(1-ease(phase,11.8,13));
    neck.rotation.z=-.33-.68*look+.071*cos(t*1.28);
    head.rotation.z=-.34-neck.rotation.z-.34*look;
    head.rotation.y=.18*sin(t*1.3);
    for(const {s,upper,lower,foot} of legs){
      const f=(dist+(s===1?1:0))%2;
      const lift=f<1?0:sin(PI*(f-1));
      const offsetX=.095-.19*f+.38*ease(f,1,2);
      const hip=V(-.022,.392,s*.046), ankle=V(offsetX,-.109+.168*lift,s*.063);
      const knee=along(hip,ankle,.46);
      knee.x-=.064+lift*.096;
      segment(upper,hip,knee);segment(lower,knee,ankle);
      foot.position.copy(ankle);
    }
  };
}

export const heronSite=i=>shelfSite(35+i*157,123,3197);

// A stable choice for each group of potential territories. Returning to an
// area keeps the same birds there. A new workout gets a different draw.
export function riverBirds(scene,paint){
  const perched=osprey(scene,paint),wading=heron(scene,paint);
  const perch=snagSite(0),shore=heronSite(0);
  let seed=0,herons=[],ospreys=[];
  function reset(){
    seed=Math.floor(Math.random()*0x7fffffff);
    herons=[];ospreys=[];
  }
  reset();
  function nearest(cache,x,span,sites,make){
    const group=Math.floor(x/(span*sites));
    for(let i=Math.max(0,group-1);i<=group+1;i++){
      if(!cache[i]){
        const pick=dice(seed^Math.imul(0x9e3779b1,i*1879+span));
        cache[i]=make(i*sites+Math.floor(pick()*sites));
      }
      const site=cache[i];
      if(Math.abs(site.x-x)<64)return site;
    }
  }
  return {reset,update(x,t,focus){
    perched(focus==='osprey'?perch:focus!=='snag'&&nearest(ospreys,x,218,5,snagSite),t);
    wading(focus==='heron'?shore:nearest(herons,x,157,4,heronSite),t);
  }};
}
