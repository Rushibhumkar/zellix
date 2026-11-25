export type PunchGeofence = {
  lat: number;
  lng: number;
  name?: string;
  radiusMeters: number;
  requireGeofence: boolean;
  maxAccuracyMeters: number;
};
export function punchGeofenceError(
  fence: PunchGeofence | null | undefined,
  coords: { latitude: number; longitude: number; accuracy: number | null },
): string | null {
  // Older servers do not return a preflight fence; the server remains authoritative.
  if (
    ![coords.latitude, coords.longitude].every(Number.isFinite) ||
    Math.abs(coords.latitude) > 90 ||
    Math.abs(coords.longitude) > 180
  )
    return "Could not get a valid GPS location. Please try again.";
  if (!fence || !fence.requireGeofence) return null;
  if (
    ![fence.lat, fence.lng, fence.radiusMeters, fence.maxAccuracyMeters].every(
      Number.isFinite,
    ) ||
    fence.radiusMeters <= 0
  )
    return "Attendance location is not configured correctly. Refresh and contact your administrator.";
  if (
    coords.accuracy == null ||
    !Number.isFinite(coords.accuracy) ||
    coords.accuracy <= 0 ||
    coords.accuracy > fence.maxAccuracyMeters
  )
    return "Your GPS reading is too inaccurate. Move to an open area and try again.";
  const radians = (value: number) => (value * Math.PI) / 180;
  const latDelta = radians(fence.lat - coords.latitude),
    lngDelta = radians(fence.lng - coords.longitude);
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(coords.latitude)) *
      Math.cos(radians(fence.lat)) *
      Math.sin(lngDelta / 2) ** 2;
  const distance =
    6371000 *
    2 *
    Math.atan2(Math.sqrt(Math.min(1, a)), Math.sqrt(Math.max(0, 1 - a)));
  return distance > fence.radiusMeters
    ? `You must be within ${fence.radiusMeters} m of ${fence.name || "the selected location"}. Move closer and try again.`
    : null;
}
export function isFreshPunchPosition(
  position:
    | { timestamp: number; coords: { accuracy: number | null } }
    | null
    | undefined,
  now = Date.now(),
): boolean {
  return (
    !!position &&
    Number.isFinite(position.timestamp) &&
    now - position.timestamp >= 0 &&
    now - position.timestamp <= 10000 &&
    position.coords.accuracy != null &&
    position.coords.accuracy > 0 &&
    position.coords.accuracy <= 50
  );
}
