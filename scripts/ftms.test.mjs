import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FTMS} from '../src/ftms.js';
import {bytes} from '../src/recorder.js';

test('split notifications can report a power rise long after a counted catch', () => {
  const monitor = new FTMS();
  let drives = 0;
  monitor.onDriveStart = () => drives++;
  monitor.parse(bytes('0000000100'), 1000);
  monitor.parse(bytes('0000000200'), 1800);
  monitor.parse(bytes('21000c00'), 3400);
  monitor.parse(bytes('00000c0200'), 3401);
  assert.equal(drives, 1);
  assert.equal(monitor.watts, 12);
  assert.equal(monitor.spm, 6);
  monitor.parse(bytes('0000260300'), 5800);
  assert.equal(drives, 2);
});

test('power pulses still trigger catches on a power-only feed', () => {
  const monitor = new FTMS();
  let drives = 0;
  monitor.onDriveStart = () => drives++;
  monitor.parse(bytes('21001f00'), 1200);
  monitor.parse(bytes('21002800'), 2400);
  monitor.parse(bytes('21000000'), 3000);
  monitor.parse(bytes('21000d00'), 4100);
  assert.equal(drives, 2);
});
