export const CHARACTERS = [
  { id: 'kai', name: 'Kai', portrait: 'studies/kai/body.webp' },
  { id: 'june', name: 'June', portrait: 'studies/june/portrait.webp' },
  { id: 'sol', name: 'Sol', portrait: 'studies/sol/body.webp' },
  { id: 'ada', name: 'Ada', portrait: 'studies/ada/body.webp' },
  { id: 'finn', name: 'Finn', portrait: 'studies/finn/body.webp' },
];

export const DEFAULT_CHARACTER = 'june';

export function characterAsset(path) {
  if (import.meta.env.STANDALONE) return document.getElementById(path).textContent;
  const revision = path.endsWith('.glb') ? `?v=${import.meta.env.CHARACTER_REVISION}` : '';
  return import.meta.env.BASE_URL + path + revision;
}
