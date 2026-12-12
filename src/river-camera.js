import { Vector3, MathUtils } from 'three';

// Boat-local offsets from the point of interest, followed by its height.
const shots = {
  dock: [-2.35, .49, .81, .65],
  chase: [-7.85, 1.68, 0, .75],
  side: [0, .75, 3.3, .66],
  close: [-1.57, .27, 1.47, .72],
};
const up = new Vector3(0, 1, 0);

export function riverCamera(camera, controls, overlay, heading) {
  const offset = new Vector3(), desired = new Vector3();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = document.querySelectorAll('[data-shot]');
  let shot = 'dock', shiftX = 0, shiftY = 0, height = .6;
  let width, tall, panelWidth, panelHeight, portrait;
  function measure() {
    width = innerWidth;
    tall = innerHeight;
    portrait = width <= 740 && tall > width;
    const panel = overlay.querySelector('.card:not([hidden])');
    panelWidth = panel.offsetWidth;
    panelHeight = panel.offsetHeight;
  }
  const observer = new ResizeObserver(measure);
  for (const panel of overlay.children) observer.observe(panel);
  addEventListener('resize', measure);
  measure();
  function select(name) {
    shot = name;
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.shot === name));
  }
  for (const button of buttons) button.onclick = () => select(button.dataset.shot);
  controls.enablePan = false;
  controls.minDistance = 1.1;
  let dragging = false;
  controls.addEventListener('change', () => {
    if (dragging && shot !== 'dock' && shot) select(null);
  });
  controls.addEventListener('start', () => { dragging = true; });
  controls.addEventListener('end', () => { dragging = false; });
  addEventListener('wheel', () => { if (shot !== 'dock') select(null); });

  function update(frame, dt) {
    const dock = shot === 'dock';
    const factor = reduced.matches ? 1 : 1 - Math.exp(-dt * (dock ? 4 : 3));
    offset.subVectors(camera.position, controls.target).applyAxisAngle(up, frame.th - heading);
    heading = frame.th;
    if (shot) {
      const [x,y,z,h] = shots[shot];
      const room = dock && portrait ? Math.max(.32, 1 - panelHeight / tall) : 1;
      const distance = dock ? Math.max(.93 / room, .86 * tall / (portrait ? width : width - panelWidth))
        : Math.max(1, (shot === 'chase' ? .85 : .63) * tall / width);
      desired.set(x,y,z).multiplyScalar(distance).applyAxisAngle(up, frame.th);
      offset.lerp(desired, factor);
      height = MathUtils.lerp(height, h, factor);
    }
    controls.target.set(frame.x, height, frame.z);
    camera.position.copy(controls.target).add(offset);
    // Shift the lens, keeping the boat in perspective beside the setup panel.
    shiftX = MathUtils.lerp(shiftX, dock && !portrait ? -panelWidth/2 - width*.025 : 0, factor);
    const lift = dock ? (portrait ? Math.min(tall*.34, panelHeight/2) : 0)
      : Math.min(44, tall * .035);
    shiftY = MathUtils.lerp(shiftY, lift, factor);
    camera.setViewOffset(width, tall, shiftX, shiftY, width, tall);
    controls.update();
  }
  return { select, update };
}
