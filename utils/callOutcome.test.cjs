const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  isShortCallDuration,
  isCallBackWindowDuration,
  requiresPostCallStatus,
} = require("./callOutcome.ts");

test("isCallBackWindowDuration matches only calls between 30s and 60s inclusive", () => {
  assert.equal(isCallBackWindowDuration(null), false);
  assert.equal(isCallBackWindowDuration(undefined), false);
  assert.equal(isCallBackWindowDuration(0), false);
  assert.equal(isCallBackWindowDuration(29), false);
  assert.equal(isCallBackWindowDuration(30), true);
  assert.equal(isCallBackWindowDuration(45), true);
  assert.equal(isCallBackWindowDuration(60), true);
  assert.equal(isCallBackWindowDuration(61), false);
});

test("existing short-call and post-call-status thresholds remain unchanged", () => {
  assert.equal(isShortCallDuration(30), true);
  assert.equal(isShortCallDuration(60), true);
  assert.equal(isShortCallDuration(61), false);
  assert.equal(requiresPostCallStatus(60), false);
  assert.equal(requiresPostCallStatus(180), true);
});
