const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
function load(file, mocks, globals = {}) {
  const module = { exports: {} };
  const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
  assert.equal(result.diagnostics.length, 0);
  vm.runInNewContext(result.outputText, { module, exports: module.exports, Date, setTimeout, clearTimeout,
    require: name => { assert.ok(name in mocks, name); return mocks[name]; }, ...globals });
  return module.exports;
}
const geo = load('utils/attendanceGeofence.ts', {});
const coords = { latitude: 0, longitude: 0, accuracy: 5 };
const fence = { lat: 0, lng: 0, name: 'Center A', radiusMeters: 100, requireGeofence: true, maxAccuracyMeters: 50 };
assert.equal(geo.punchGeofenceError(fence, coords), null);
assert.match(geo.punchGeofenceError({ ...fence, name: 'Center B', lng: 1 }, coords), /Center B/);
assert.match(geo.punchGeofenceError(fence, { ...coords, longitude: .002 }), /100 m/);
assert.equal(geo.punchGeofenceError({ ...fence, radiusMeters: 300 }, { ...coords, longitude: .002 }), null);
assert.equal(geo.punchGeofenceError({ ...fence, requireGeofence: false }, { ...coords, accuracy: null }), null);
for (const accuracy of [null, 0, -1, 51, NaN, Infinity]) assert.match(geo.punchGeofenceError(fence, { ...coords, accuracy }), /inaccurate/);
assert.match(geo.punchGeofenceError(fence, { ...coords, latitude: NaN }), /valid GPS/);
const position = (age = 0, accuracy = 5) => ({ timestamp: Date.now() - age, coords: { ...coords, accuracy } });
for (const age of [0, 5000, 9999]) assert.equal(geo.isFreshPunchPosition(position(age)), true);
for (const age of [10001, 60000, -1000]) assert.equal(geo.isFreshPunchPosition(position(age)), false);
let cleanup, watch, removed = 0, coldReads = 0, cached = position(), permission = true, deferred;
const refs = []; let cursor = 0;
const Location = { Accuracy: { High: 1 }, getForegroundPermissionsAsync: async () => ({ granted: permission }),
  hasServicesEnabledAsync: async () => true, getLastKnownPositionAsync: async () => cached,
  watchPositionAsync: async (_, cb) => { watch = cb; return { remove: () => removed++ }; },
  getCurrentPositionAsync: () => { coldReads++; return new Promise(resolve => deferred = resolve); } };
const hook = load('hooks/usePunchPosition.ts', {
  react: { useRef: initial => { const i = cursor++; return refs[i] ||= { current: initial }; }, useEffect: fn => cleanup = fn() },
  'expo-location': Location, '../utils/attendanceGeofence': geo,
}).usePunchPosition;
const tick = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
(async () => {
  const get = hook(true); await tick();
  assert.equal((await get()).coords.accuracy, 5); assert.equal(coldReads, 0);
  watch(position(0, 7)); assert.equal((await get()).coords.accuracy, 7);
  watch(position(60000));
  const first = get(), second = get(); assert.equal(coldReads, 1);
  deferred(position()); await Promise.all([first, second]);
  cleanup(); assert.equal(removed, 1);
  permission = false; refs.length = 0; cursor = 0; watch = undefined;
  hook(true); await tick(); assert.equal(watch, undefined); cleanup();
  console.log('PASS: fresh GPS reuse, stale/poor GPS rejection, shared cold reads, watcher cleanup, permission handling, selected-center changes and dynamic radius.');
})().catch(error => { console.error(error); process.exitCode = 1; });
