const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const {
  OTA_VERSION,
  getNextOtaVersion,
} = require("../utils/otaVersion.ts");

const VERSION_FILE = path.resolve(__dirname, "../utils/otaVersion.ts");
const VERSION_LINE_PATTERN = /^export const OTA_VERSION = "([^"]+)";$/m;

function main() {
  const args = process.argv.slice(2);
  const noBump = args.includes("--no-bump");
  let customMessage = "";
  const extraArgs = [];

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--no-bump") continue;
    if ((arg === "--message" || arg === "-m") && args[i + 1]) {
      customMessage = args[i + 1];
      i += 1;
      continue;
    }
    extraArgs.push(arg);
  }

  const previousRaw = fs.readFileSync(VERSION_FILE, "utf8");
  const match = previousRaw.match(VERSION_LINE_PATTERN);
  const currentVersion = match ? match[1] : OTA_VERSION;
  const targetVersion = noBump
    ? currentVersion
    : getNextOtaVersion(currentVersion);

  if (!noBump) {
    const nextRaw = previousRaw.replace(
      VERSION_LINE_PATTERN,
      `export const OTA_VERSION = "${targetVersion}";`,
    );
    fs.writeFileSync(VERSION_FILE, nextRaw, "utf8");
  }

  const message = customMessage
    ? `[OTA v${targetVersion}] ${customMessage}`
    : `Production OTA v${targetVersion}`;

  console.log(`Publishing OTA v${targetVersion} to production...`);
  const result = spawnSync(
    "eas",
    [
      "update",
      "--branch",
      "production",
      "--environment",
      "production",
      "--platform",
      "all",
      "--message",
      message,
      "--non-interactive",
      ...extraArgs,
    ],
    {
      cwd: path.resolve(__dirname, ".."),
      stdio: "inherit",
    },
  );

  if (result.status !== 0) {
    if (!noBump) {
      fs.writeFileSync(VERSION_FILE, previousRaw, "utf8");
      console.error(
        `EAS update failed; restored OTA version to ${currentVersion}.`,
      );
    }
    process.exit(result.status ?? 1);
  }
}

main();
