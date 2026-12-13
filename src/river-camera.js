import { Vector3, MathUtils } from 'three';

const up = new Vector3(0, 1, 0);
const wide = new Vector3(-10, 2.2, 1.4);

export function riverCamera(camera, controls, overlay, heading) {
  const offset = new Vector3(), desired = new Vector3();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let shot = 'dock', shiftX = 0, shiftY = 0, height = 1.7, ahead = 10, entrance = 0;
  let width, tall, panelRight, room, portrait;
  function measure() {
    width = innerWidth;
    tall = innerHeight;
    portrait = width <= 740 && tall >= width;
    const rect = overlay.querySelector('.card:not([hidden])').getBoundingClientRect();
    panelRight = rect.right;
    room = portrait ? Math.max(.14, rect.top / tall) : 1;
  }
  const observer = new ResizeObserver(measure);
  for (const panel of overlay.children) observer.observe(panel);
  addEventListener('resize', measure);
  measure();

  function select(name) {
    shot = name;
    if (!name) entrance = 1;
  }
  controls.enablePan = false;
  controls.minDistance = 1.1;
  let dragging = false;
  controls.addEventListener('change', () => {
    if (dragging && shot === 'follow') select(null);
  });
  controls.addEventListener('start', () => { dragging = true; });
  controls.addEventListener('end', () => { dragging = false; });
  addEventListener('wheel', () => { if (shot === 'follow') select(null); });

  function update(frame, dt, ready) {
    const dock = shot === 'dock';
    // The opening shot looks upriver, above the boat. Pull back only once
    // the model is ready, independently of the stroke clock and distance.
    if (ready) entrance = reduced.matches ? 1 : Math.min(1, entrance + dt / (dock ? 1.35 : .65));
    const reveal = MathUtils.smootherstep(entrance, 0, 1);
    const factor = reduced.matches ? 1 : 1 - Math.exp(-dt * (dock ? 5 : 3));
    offset.subVectors(camera.position, controls.target).applyAxisAngle(up, frame.th - heading);
    heading = frame.th;
    if (shot) {
      if (dock) {
        const distance = portrait ? .88 / room : Math.max(1, .88 * tall / (width - panelRight));
        desired.set(-2.35, .49, .81).multiplyScalar(distance);
      } else {
        desired.set(-7.85, 1.68, 0).multiplyScalar(Math.max(1, .85 * tall / width));
      }
      desired.lerp(wide, 1-reveal).applyAxisAngle(up, heading);
      offset.lerp(desired, factor);
      const targetHeight = MathUtils.lerp(1.7, dock ? .65 : .75, reveal);
      height = MathUtils.lerp(height, targetHeight, factor);
    }
    ahead = MathUtils.lerp(ahead, 10*(1-reveal), factor);
    controls.target.set(ahead, height, 0).applyAxisAngle(up, heading);
    controls.target.x += frame.x;
    controls.target.z += frame.z;
    shiftX = MathUtils.lerp(shiftX, dock && !portrait ? -panelRight*reveal/2 : 0, factor);
    shiftY = MathUtils.lerp(shiftY, dock ? (1-room)*tall*reveal/2 : Math.min(44, tall*.035), factor);
    camera.position.copy(controls.target).add(offset);
    camera.setViewOffset(width, tall, shiftX, shiftY, width, tall);
    controls.update();
  }
  return { select, update };
}
