const test = require('node:test');
const assert = require('node:assert');
const { sunTimes, lightsOn } = require('../src/main/sun');

const MADRID = [40.4168, -3.7038];
const near = (d, utc, mins = 8) => assert.ok(Math.abs(d.getTime() - utc) < mins * 60000, `${d.toISOString()} lejos de ${new Date(utc).toISOString()}`);

test('salida y puesta de sol en Madrid', () => {
  const v = sunTimes(new Date(2026, 5, 21), ...MADRID);
  near(v.rise, Date.UTC(2026, 5, 21, 4, 45));
  near(v.set, Date.UTC(2026, 5, 21, 19, 48));
  const i = sunTimes(new Date(2026, 11, 21), ...MADRID);
  near(i.rise, Date.UTC(2026, 11, 21, 7, 33));
  near(i.set, Date.UTC(2026, 11, 21, 16, 53));
});

test('farolas encendidas de noche y apagadas de día', () => {
  assert.strictEqual(lightsOn(new Date(Date.UTC(2026, 11, 21, 12, 0)), ...MADRID, 0), false);
  assert.strictEqual(lightsOn(new Date(Date.UTC(2026, 11, 21, 22, 0)), ...MADRID, 0), true);
});

test('sol de medianoche', () => {
  assert.strictEqual(sunTimes(new Date(2026, 5, 21), 78.2, 15.6).polar, 'day');
});
