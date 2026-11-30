const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const source = fs.readFileSync('screensHRM/DashboardHRM/CheckInOut.tsx', 'utf8');
const geofenceModule = { exports: {} };
vm.runInNewContext(ts.transpileModule(fs.readFileSync('utils/attendanceGeofence.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText,
  { module: geofenceModule, exports: geofenceModule.exports });
const choices = [{ _id: 'office:main', name: 'Head Office', displayName: 'Head Office · Office', kind: 'office', lat: 1, lng: 2, radiusMeters: 100, requireGeofence: true, maxAccuracyMeters: 50 },
  { _id: 'salesCenter:123', name: 'City Sales Center', displayName: 'City Sales Center · Sales center', kind: 'salesCenter', lat: 1, lng: 2, radiusMeters: 100, requireGeofence: true, maxAccuracyMeters: 50 }];
async function scenario(action, selection, empty = false, failPost = false, outside = false, blockedReason = null, bothUnavailable = false) {
  let cells = [], cursor = 0, effects = [], posts = [], query, releaseLocation;
  const errors = [], modalHost = { show() {} };
  const React = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }), useCallback: fn => fn,
    useState(initial) { const i = cursor++; if (!(i in cells)) cells[i] = initial; return [cells[i], value => { cells[i] = typeof value === 'function' ? value(cells[i]) : value; }]; },
    useRef(initial) { const i = cursor++; return cells[i] ||= { current: initial }; } };
  const native = Object.fromEntries(['ActivityIndicator', 'Pressable', 'Text', 'TextInput', 'View'].map(key => [key, key]));
  native.StyleSheet = { create: value => value }; native.useWindowDimensions = () => ({ height: 844 }); native.Alert = { alert() {} }; native.Linking = {};
  const state = { actions: { CHECK_IN: null, VISIT_IN: null, VISIT_OUT: 'No visit' }, mobileOfficePunchEnabled: true,
    siteVisitAvailable: action.startsWith('VISIT'), attendancePolicyRevision: 6 };
  if (blockedReason) {
    state.actions[action] = blockedReason;
    const pair = action.startsWith('VISIT') ? ['VISIT_IN', 'VISIT_OUT'] : ['CHECK_IN', 'CHECK_OUT'];
    const other = pair.find(key => key !== action);
    state.actions[other] = bothUnavailable ? 'Disabled by administrator.' : null;
  }
  const imports = { react: React, 'react-native': native, '@expo/vector-icons': { Feather: 'Feather' },
    '@react-navigation/native': { useFocusEffect: fn => effects.push(fn) },
    '../../hooks/usePunchPosition': { usePunchPosition: () => () => new Promise(resolve => { releaseLocation = () => resolve({ coords: { latitude: 1, longitude: 2, accuracy: 5 } }); }) },
    '../../utils/attendanceGeofence': geofenceModule.exports,
    'expo-location': { requestForegroundPermissionsAsync: async () => ({ granted: true }), hasServicesEnabledAsync: async () => true,
      Accuracy: { High: 1 }, getCurrentPositionAsync: () => new Promise(resolve => { releaseLocation = () => resolve({ coords: { latitude: 1, longitude: 2, accuracy: 5 } }); }) },
    '../../components/AppToast': { AppToastHost: 'ToastHost', useAppToast: () => ({ error(...args) { errors.push(args); }, success() {} }) },
    '../../services/authApi/axiosInstance': { axiosInstance: { get: async () => ({ data: state }), post: async (_, body) => { posts.push(body); if (failPost) throw { response: { data: { message: 'Outside allowed location', code: 'MOBILE_OFFICE_PUNCH_DISABLED' } } }; return { data: state }; } } },
    '../../myComponentsHRM/SearchBox/AttendanceLocationSelect': { __esModule: true, default: 'Dropdown' }, '@tanstack/react-query': { useQuery: options => { query = options; return { data: empty ? [] : choices.map(choice => outside && choice._id === selection ? { ...choice, lat: 3 } : choice), isFetching: false, isError: false }; } },
    '../../services/hrmApi/siteVisitLocationsApi': { getAttendancePunchLocations() {} },
    '../../myComponentsHRM/ModalWithBlur/ModalWithBlur': { __esModule: true, default: 'Modal' },
  };
  const module = { exports: {} };
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React } }).outputText;
  vm.runInNewContext(code, { __DEV__: false, module, exports: module.exports, require: name => { if (!(name in imports)) throw Error(name); return imports[name]; }, setInterval: () => 1, clearInterval() {} });
  const render = () => { cursor = 0; return module.exports.default({ onLoadError() {}, retryVersion: 0 }); };
  const all = (node, type) => Array.isArray(node) ? node.flatMap(child => all(child, type)) : !node || typeof node !== 'object' ? [] : [...(node.type === type ? [node] : []), ...all(node.props?.children, type)];
  const text = node => Array.isArray(node) ? node.map(text).join(' ') : node && typeof node === 'object' ? text(node.props?.children) : typeof node === 'string' ? node : '';
  let tree = render(); effects.shift()(); await new Promise(setImmediate); tree = render();
  const label = { CHECK_IN: 'Check In', CHECK_OUT: 'Check Out', VISIT_IN: 'Start Visit', VISIT_OUT: 'End Visit' }[action];
  if (bothUnavailable) {
    const pairLabels = action.startsWith('VISIT') ? ['Start Visit', 'End Visit'] : ['Check In', 'Check Out'];
    assert.equal(all(tree, 'Pressable').filter(node => pairLabels.includes(node.props.accessibilityLabel)).length, 0);
    assert.ok(text(tree).includes(blockedReason));
    assert.ok(text(tree).includes('Disabled by administrator.'));
    assert.ok(all(tree, 'Feather').some(icon => icon.props.name === 'info'));
    assert.equal(errors.length, 0); assert.equal(posts.length, 0); return;
  }
  const actionButton = all(tree, 'Pressable').find(node => node.props.accessibilityLabel === label);
  if (blockedReason) {
    assert.equal(actionButton.props.disabled, action.startsWith('CHECK')); // Preserve existing office eligibility and visit toast behavior.
    assert.ok(text(tree).includes(blockedReason));
    assert.ok(all(tree, 'Feather').some(icon => icon.props.name === 'info'));
    actionButton.props.onPress();
    assert.equal(errors.length, 1); assert.equal(errors[0][0], blockedReason);
    assert.equal(posts.length, 0); assert.equal(all(render(), 'Modal')[0].props.visible, false);
    return;
  }
  actionButton.props.onPress(); tree = render();
  assert.equal(all(tree, 'Modal')[0].props.visible, true); // Check In must work even when visits are unavailable.
  assert.equal(query.queryKey[1], action); assert.equal(query.queryKey[2], 6); assert.equal(query.enabled, true);
  let confirm = all(tree, 'Pressable').find(node => node.props.accessibilityLabel === 'Confirm');
  assert.equal(confirm.props.disabled, true);
  confirm.props.onPress(); await new Promise(setImmediate); assert.equal(posts.length, 0);
  if (empty) { assert.match(text(tree), /No allowed attendance locations/); return; }
  const picker = all(tree, 'Dropdown')[0];
  assert.equal(picker.props.open, false);
  picker.props.onOpenChange(true); tree = render();
  assert.equal(all(tree, 'Dropdown')[0].props.open, true);
  assert.equal(all(tree, 'Modal')[0].props.scrollableContent, true);
  assert.equal(all(tree, 'Modal')[0].props.contentHeight, undefined);
  picker.props.onChange(choices.find(choice => choice._id === selection)); tree = render();
  confirm = all(tree, 'Pressable').find(node => node.props.accessibilityLabel === 'Confirm'); assert.equal(confirm.props.disabled, false);
  all(tree, 'Modal')[0].props.overlay.props.ref.current = modalHost;
  confirm.props.onPress(); confirm.props.onPress(); await new Promise(setImmediate);
  tree = render();
  const pending = all(tree, 'Pressable').find(node => node.props.accessibilityLabel === 'Confirm');
  assert.equal(pending.props.accessibilityState.busy, true);
  assert.equal(pending.props.disabled, true);
  assert.equal(all(pending, 'ActivityIndicator').length, 1);
  assert.match(text(pending), /Submitting/);
  assert.equal(all(tree, 'Dropdown')[0].props.disabled, true);
  all(tree, 'Modal')[0].props.onClose(); assert.equal(all(render(), 'Modal')[0].props.visible, true);
  releaseLocation(); await new Promise(setImmediate);
  tree = render();
  const finished = all(tree, 'Pressable').find(node => node.props.accessibilityLabel === 'Confirm');
  assert.equal(finished.props.accessibilityState.busy, false);
  if (outside) { assert.equal(posts.length, 0); assert.match(errors[0][0], /within 100 m/); assert.equal(errors[0][2], modalHost); return; }
  assert.equal(all(tree, 'Modal')[0].props.visible, failPost);
  if (failPost) { assert.equal(errors.length, 1); assert.equal(errors[0][2], modalHost); }
  assert.equal(posts.length, 1); assert.equal(posts[0].action, action); assert.equal(posts[0].siteId, selection);
}
(async () => {
  await scenario('CHECK_IN', 'office:main'); await scenario('CHECK_IN', 'salesCenter:123');
  await scenario('VISIT_IN', 'office:main'); await scenario('VISIT_IN', 'salesCenter:123'); await scenario('CHECK_IN', undefined, true);
  await scenario('CHECK_IN', 'office:main', false, true);
  await scenario('VISIT_IN', 'office:main', false, true);
  await scenario('CHECK_IN', 'salesCenter:123', false, false, true);
  await scenario('VISIT_IN', 'office:main', false, false, true);
  await scenario('CHECK_OUT', undefined, false, false, false, 'Check in before checking out.');
  await scenario('VISIT_OUT', undefined, false, false, false, "There's no active visit to end.");
  await scenario('VISIT_IN', undefined, false, false, false, 'This attendance action is allowed only on Saturdays and Sundays (Dubai time).');
  await scenario('VISIT_IN', undefined, false, false, false, 'Weekends only.', true);
  await scenario('CHECK_IN', undefined, false, false, false, 'Phone punches not allowed.', true);
  console.log('Mobile locations: searchable office/sales-center picker, action-specific queries, required selection, action preservation, duplicate prevention and empty states passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
