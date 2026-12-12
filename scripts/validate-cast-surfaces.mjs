import {CHARACTERS} from '../src/characters.js';
import {execFileSync} from 'node:child_process';

execFileSync(process.execPath,['scripts/shared-cast-validate.mjs'],{stdio:'inherit'});
execFileSync('blender',[
  '--background','--factory-startup','--python-exit-code','1',
  '--python','scripts/validate-body.py','--','--shared-cast',
],{stdio:'inherit'});

for (const {id} of CHARACTERS) {
  execFileSync(process.execPath,['scripts/validate-june-grip.mjs',id],{stdio:'inherit'});
  execFileSync('blender',[
    '--background','--factory-startup','--python-exit-code','1',
    '--python','scripts/check-native-june.py','--','--shared-cast',id,
  ],{stdio:'inherit'});
}
