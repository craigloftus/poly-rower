import { V, offset } from './brush.js';
import { rockSite } from './shore.js';
import { bank } from './river.js';
import { snagSite, logSite } from './deadwood.js';
import { heronSite } from './birds.js';

const fallen=logSite(0,false), sunken=logSite(0,true);
const {perch}=snagSite(0), wader=heronSite(0);
const rock=rockSite(142);
const shore=(site,y,d)=>V(site.x,y,site.z+site.s*d);

// The viewer orbits a point on the actual bank. Metres still describe the
// shell's location so a stroke can hand the camera straight back to the rower.
// Last column, when given, is the minimum horizontal field width in metres.
export const studies=[
  ['oak','Oak crown',V(-1.6,5.1,-3),16,2.95,-106,15.4],
  ['birch','Silver birches',V(21,4.34,-21),15,2.83,-122],
  ['alder','Alder',V(69.36,3.3,-12.78),11,2.61,-79],
  ['timber','Fallen alder',shore(fallen,.42,.73),3.48,2.09,-112,5.04],
  ['sunken','Submerged log',shore(sunken,-.35,-2.25),1.69,3.83,-90,5.65],
  ['snag','Standing deadwood',offset(perch,0,-2.86,0),8.76,2.46,-68],
  ['osprey','Perched osprey',offset(perch,0,.29,0),1.41,perch.y+.38,-118],
  ['heron','Grey heron',shore(wader,.43,-1.38),2.35,1.03,-68,2.85],
  ['reedbed','Common reed',V(4766,.92,bank(4766,-1)),5.22,1.29,-63],
  ['rocks','Rocky shallows',V(rock.x,.23,rock.z),5.35,1.49,-48],
  ['shingle','Gravel bar',V(96,.23,bank(96,-1)+1.2),9.36,2.26,-45],
  ['sand','Sand spit',V(714,.23,bank(714,-1)+1.52),10,2.56,-57],
  ['dam','Beaver dam',V(625.23,.36,3.71),7.54,2.16,164,7.43],
  ['pond','Backed-up pool',V(623,.26,3.37),8.17,5.95,-24],
];
