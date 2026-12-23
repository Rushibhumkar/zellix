const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  OTA_VERSION,
  formatOtaLabel,
  getNextOtaVersion,
  getOtaStatusState,
} = require("./otaVersion.ts");

test("formatOtaLabel and getNextOtaVersion handle separate OTA versions", () => {
  assert.match(OTA_VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(formatOtaLabel("1.0.0"), "OTA • v1.0.0");
  assert.equal(formatOtaLabel("v1.0.4"), "OTA • v1.0.4");
  assert.equal(getNextOtaVersion("1.0.0"), "1.0.1");
  assert.equal(getNextOtaVersion("1.0.9"), "1.0.10");
  assert.equal(getNextOtaVersion("invalid"), "1.0.0");
});

test("getOtaStatusState distinguishes OTA, embedded, and dev builds", () => {
  assert.equal(
    getOtaStatusState({ isEnabled: true, isEmbeddedLaunch: false }),
    "ota",
  );
  assert.equal(
    getOtaStatusState({ isEnabled: true, isEmbeddedLaunch: true }),
    "embedded",
  );
  assert.equal(
    getOtaStatusState({ isEnabled: false, isEmbeddedLaunch: false }),
    "dev",
  );
});
