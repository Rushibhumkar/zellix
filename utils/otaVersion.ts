export const OTA_VERSION = "1.0.0";

export type OtaLaunchState = "ota" | "embedded" | "dev";

/** Restricts the My Profile OTA version indicator strictly to Super Admin. */
export function shouldShowOtaVersion(role?: string | null): boolean {
  return role === "sup_admin";
}

/** Formats the separate OTA version label shown beneath Logout. */
export function formatOtaLabel(version: string = OTA_VERSION): string {
  const clean = String(version || "1.0.0")
    .trim()
    .replace(/^v/i, "");
  return `OTA • v${clean || "1.0.0"}`;
}

/** Computes the next patch OTA version (e.g. "1.0.0" -> "1.0.1"). */
export function getNextOtaVersion(currentVersion: string): string {
  const clean = String(currentVersion || "1.0.0")
    .trim()
    .replace(/^v/i, "");
  const parts = clean.split(".").map((part) => Number.parseInt(part, 10));
  if (
    parts.length !== 3 ||
    parts.some((num) => !Number.isFinite(num) || num < 0)
  ) {
    return "1.0.0";
  }
  return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
}

/** Distinguishes a downloaded EAS OTA update from an embedded/dev bundle. */
export function getOtaStatusState(options: {
  isEnabled?: boolean | null;
  isEmbeddedLaunch?: boolean | null;
}): OtaLaunchState {
  if (!options?.isEnabled) return "dev";
  return options.isEmbeddedLaunch ? "embedded" : "ota";
}
