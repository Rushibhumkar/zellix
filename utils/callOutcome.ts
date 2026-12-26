export const SHORT_CALL_MAX_DURATION_SECONDS = 60;
export const CALLBACK_CALL_MIN_DURATION_SECONDS = 30;
export const IGNORED_CALL_MAX_DURATION_SECONDS = 15;
export const REQUIRED_CALL_STATUS_MIN_DURATION_SECONDS = 3 * 60;

export type ColdCallTarget =
  | { sourceType: "lead"; leadId: string }
  | { sourceType: "manual"; phoneNumber: string };

export function resolveColdCallTarget(
  record: { success?: boolean; code?: string; message?: string; data?: { _id?: string; type?: string } | null },
  dialedNumber: string,
): ColdCallTarget {
  // Older servers return the other agent's record with a success message.
  if (record?.code === "CALLING_DATA_ASSIGNED_ELSEWHERE" ||
      record?.message === "Calling Data is already assigned to another agent") {
    const phoneNumber = dialedNumber.replace(/[^+0-9]/g, "");
    if (!phoneNumber) throw new Error("A phone number is required to save this call.");
    return { sourceType: "manual", phoneNumber };
  }
  if (!record?.success) throw new Error(record?.message || "Could not save Calling Data.");
  if (!record.data?._id || record.data.type !== "calling_data") {
    throw new Error("Call could not be linked to a Calling Data record.");
  }
  return { sourceType: "lead", leadId: record.data._id };
}

export const requiresPostCallStatus = (duration?: number | null) =>
  typeof duration === "number" &&
  Number.isFinite(duration) &&
  duration >= REQUIRED_CALL_STATUS_MIN_DURATION_SECONDS;

export const getTrackedCallDurationSeconds = (
  callMeta?: {
    initiatedAt?: number | null;
    finishedAt?: number | null;
  } | null,
) => {
  if (!callMeta?.initiatedAt || !callMeta?.finishedAt) return null;

  return Math.max(
    0,
    Math.floor((callMeta.finishedAt - callMeta.initiatedAt) / 1000),
  );
};

export const isShortCallDuration = (duration?: number | null) =>
  typeof duration === "number" &&
  Number.isFinite(duration) &&
  duration >= 0 &&
  duration <= SHORT_CALL_MAX_DURATION_SECONDS;

export const isCallBackWindowDuration = (duration?: number | null) =>
  typeof duration === "number" &&
  Number.isFinite(duration) &&
  duration >= CALLBACK_CALL_MIN_DURATION_SECONDS &&
  duration <= SHORT_CALL_MAX_DURATION_SECONDS;

export const isIgnoredCallDuration = (duration?: number | null) =>
  typeof duration === "number" &&
  Number.isFinite(duration) &&
  duration >= 0 &&
  duration <= IGNORED_CALL_MAX_DURATION_SECONDS;

export const formatCallDuration = (duration?: number | null) => {
  const totalSeconds = Math.max(0, Math.floor(Number(duration) || 0));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours} hr ${minutes} min ${seconds} sec`;
  }
  if (minutes > 0) {
    return `${minutes} min ${seconds} sec`;
  }
  return `${seconds} sec`;
};
