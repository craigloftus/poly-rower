import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {build} from 'vite';
import {CHARACTERS} from '../src/characters.js';

const destination = process.argv[2] ?? 'dist/morning-row-explorer.html';
const {output} = await build({
  configFile: false,
  publicDir: false,
  define: {'import.meta.env.STANDALONE': 'true'},
  build: {
    write: false,
    rolldownOptions: {input: 'explorer.html'},
  },
});

// Keep the binary data out of the JS parser. The viewer reads each URL on demand.
function embed(path, mime) {
  const data = readFileSync('public/' + path, 'base64');
  return `<script type="application/octet-stream" id="${path}">data:${mime};base64,${data}</script>`;
}
const assets = CHARACTERS.flatMap(({id}) => [
  embed(`characters/${id}.glb`, 'model/gltf-binary'),
  ...readdirSync('public/studies/' + id).filter(file => file.endsWith('.webp')).sort()
    .map(file => embed(`studies/${id}/${file}`, 'image/webp')),
]);

const js = output.find(file => file.isEntry).code.replaceAll('</script', '<\\/script');
const css = output.find(file => file.fileName.endsWith('.css')).source;
const html = output.find(file => file.fileName === 'explorer.html').source
  .replace(/<a class="(brand|river)"[^>]*>.*?<\/a>/gs, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}
    header #cast {top:0;height:100%}
    @media(max-width:760px) {
      header {height:58px}
      #stage {height:calc(100svh - 214px)}
      #stage.standing {height:calc(100svh - 58px)}
      #stage.rowing {height:calc(100svh - 208px)}
    }
    @media(max-width:320px) {
      #angles button {padding:0 12px}
      #materials {display:flex;gap:10px}
      #viewer {top:104px}
    }
  </style>`)
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace('</body>', () => `${assets.join('\n')}\n<script type="module">${js}</script></body>`);

mkdirSync(dirname(destination), {recursive: true});
writeFileSync(destination, html);
console.log(`${destination} (${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB)`);
