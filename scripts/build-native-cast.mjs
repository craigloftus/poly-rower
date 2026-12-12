import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

if (process.argv.includes('--heads')) {
  const cast=JSON.parse(readFileSync('art/characters/shared-cast/cast.json'));
  for (const {id} of cast.characters) {
    execFileSync('blender',[
      '--background','--factory-startup','--python-exit-code','1',
      '--python','scripts/build-june-head.py','--',`--character=${id}`,
    ],{stdio:'inherit'});
  }
  process.exit(0);
}

// Build the two standing meshes before fitting the heads.
for (const script of ['build-male-body','shared-cast-build']) {
  execFileSync('blender',[
    '--background','--factory-startup','--python-exit-code','1','--python',`scripts/${script}.py`,
  ],{stdio:'inherit'});
}
execFileSync(process.execPath,['scripts/shared-cast-validate.mjs'],{stdio:'inherit'});
