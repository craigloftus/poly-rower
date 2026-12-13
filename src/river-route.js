// One distance scale for the scenery, the buoy gates and the row log.
export const LEG = 250;
// Signed bank offsets are measured from the centreline. Zero spans both banks.
export const stops = [
  { id:'club', name:'Boat Club', bank:-18 },
  { id:'bridge', name:'Old Bridge', bank:0 },
  { id:'mill', name:'Mill Meadow', bank:21, motion:'sails' },
  { id:'light', name:'Pine Light', bank:-16 },
  { id:'water-mill', name:'Water Mill', bank:19, motion:'wheel' },
  { id:'cottages', name:'Rose Cottages', bank:-20 },
  { id:'clearing', name:'Stag Hollow', bank:16, motion:'deer' },
  { id:'clock', name:'Clock Tower', bank:-19 },
  { id:'wharf', name:'Willow Wharf', bank:18 },
  { id:'footbridge', name:'Timber Crossing', bank:0 },
  { id:'ruins', name:'Castle Ruins', bank:-18 },
  { id:'orchard', name:'Apple Orchard', bank:20 },
  { id:'hut', name:'Fishing Hut', bank:-16 },
  { id:'viaduct', name:'Rail Viaduct', bank:0 },
  { id:'dovecote', name:'Dovecote', bank:18 },
  { id:'lodge', name:'Beaver Bend', bank:-13, motion:'beaver' },
  { id:'glasshouse', name:'Glasshouse', bank:19 },
  { id:'gatehouse', name:'East Gate', bank:-20 },
  { id:'perch', name:'Kingfisher Reach', bank:13, motion:'kingfisher' },
  { id:'regatta', name:'Regatta Green', bank:-20 },
];

export function landmark(index) {
  const site = stops[index % stops.length];
  const bank = Math.floor(index / stops.length) % 2 ? -site.bank : site.bank;
  const distance = index * LEG;
  // Launch a little upstream so the clubhouse is visible on the first stroke.
  return { ...site, bank, distance, at: index === 0 ? 33 : distance };
}

// Extra sightings between gates. Move them to different stretches each km.
const wildlife = [
  { id:'fish', name:'Leaping trout', bank:-8.5 },
  { id:'beaver', name:'Swimming beaver', bank:13 },
  { id:'deer', name:'Stag and fawn', bank:-16 },
  { id:'kingfisher', name:'Kingfisher', bank:13 },
];

export function sightings(km) {
  // Repeat the spacing with the five-kilometre course, including the
  // gaps between a sighting and its corresponding landmark.
  const section = km % 5;
  return wildlife.map((animal,i) => {
    const at = km*1000 + ((i+section)%4)*LEG + 107 + (section*31+i*17)%65;
    return { ...animal, motion:animal.id, bank:km%2 ? -animal.bank : animal.bank, at };
  });
}

export function sitesBetween(from, to) {
  const sites = [];
  for (let i = Math.max(0, Math.floor(from/LEG)); i*LEG < to; i++) sites.push(landmark(i));
  for (let km = Math.max(0, Math.floor(from/1000)); km*1000 < to; km++) sites.push(...sightings(km));
  return sites.filter(site => site.at >= from && site.at < to);
}

export class RiverLog {
  rows = [];
  distance = 0;
  time = 0;
  lastCrossing = 0;

  update(distance, time) {
    let line = (this.rows.length + 1) * LEG;
    while (line <= distance) {
      const fraction = (line - this.distance) / (distance - this.distance);
      const crossing = this.time + (time - this.time) * fraction;
      const duration = crossing - this.lastCrossing;
      this.rows.push({ dist: LEG, time: duration, split: duration * 500 / LEG });
      this.lastCrossing = crossing;
      line += LEG;
    }
    this.time = time;
    this.distance = distance;
  }

  intervals() {
    const dist = this.distance - this.rows.length * LEG;
    const time = this.time - this.lastCrossing;
    return dist < .5 ? this.rows : [...this.rows, { dist, time, split: dist > 1 ? time * 500 / dist : 0 }];
  }
}
