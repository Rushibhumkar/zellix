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

test("another agent's Calling Data uses the dialed number without linking their record", () => {
  const { resolveColdCallTarget } = require("./callOutcome.ts");
  const foreign = { _id: "other-record", type: "calling_data", clientName: "Private" };
  for (const result of [
    { success: false, code: "CALLING_DATA_ASSIGNED_ELSEWHERE" },
    { success: true, message: "Calling Data is already assigned to another agent", data: foreign },
  ]) {
    assert.deepEqual(resolveColdCallTarget(result, "+44 7700-900187"), {
      sourceType: "manual", phoneNumber: "+447700900187",
    });
  }
});

test("own records remain linked and other save failures stay errors", () => {
  const { resolveColdCallTarget } = require("./callOutcome.ts");
  assert.deepEqual(resolveColdCallTarget({ success: true, data: { type: "calling_data", _id: "own" } }, "12345"),
    { sourceType: "lead", leadId: "own" });
  assert.throws(() => resolveColdCallTarget({ success: false, message: "Access denied" }, "12345"), /Access denied/);
  assert.throws(() => resolveColdCallTarget({ success: true, data: { type: "lead", _id: "wrong" } }, "12345"), /could not be linked/);
});
