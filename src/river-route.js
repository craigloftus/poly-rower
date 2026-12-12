// One distance scale for the scenery, the buoy gates and the row log.
export const LEG = 250;
const stops = ['Boat Club', 'Old Bridge', 'Mill Meadow', 'Pine Light'];

export function landmark(index) {
  const kind = index % stops.length;
  // Alternate banks on successive kilometres.
  const side = Math.floor(index / stops.length) % 2 ? 1 : -1;
  return { name: stops[kind], kind, distance: index * LEG, side: kind === 2 ? -side : side };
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
