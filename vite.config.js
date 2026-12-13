import {CHARACTERS} from './src/characters.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

// Couple cached GLBs to the character build shipped with this application.
const characterRevision=createHash('sha256');
for(const {id} of CHARACTERS) {
  characterRevision.update(readFileSync(new URL(`./public/characters/${id}.glb`,import.meta.url)));
}

export default {
  base: '/poly-rower/',
  build: {rolldownOptions: {input: ['index.html', 'explorer.html', 'fen.html']}},
  define: {'import.meta.env.CHARACTER_REVISION': JSON.stringify(characterRevision.digest('hex').slice(0,16))},
  server: {
    port: Number(process.env.PORT) || 5173,
    strictPort: !!process.env.PORT,
  },
};
