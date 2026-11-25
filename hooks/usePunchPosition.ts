import { useEffect, useRef } from "react";
import * as Location from "expo-location";
import { isFreshPunchPosition } from "../utils/attendanceGeofence";

// Only prepare GPS while a punch dialog is visible; never track in the background.
export function usePunchPosition(active: boolean) {
  const latest = useRef<Location.LocationObject | null>(null);
  const pending = useRef<Promise<Location.LocationObject> | null>(null);
  useEffect(() => {
    if (!active) { latest.current = null; return; }
    let stopped = false;
    let subscription: Location.LocationSubscription | undefined;
    void (async () => {
      const permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted || stopped || !(await Location.hasServicesEnabledAsync())) return;
      const cached = await Location.getLastKnownPositionAsync({ maxAge: 10000, requiredAccuracy: 50 }).catch(() => null);
      if (!stopped && isFreshPunchPosition(cached)) latest.current = cached;
      if (stopped) return;
      subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 1 }, position => {
        if (!stopped) latest.current = position;
      });
      if (stopped) subscription.remove();
    })().catch(() => { /* Confirm offers permission/GPS errors and retries. */ });
    return () => { stopped = true; subscription?.remove(); latest.current = null; };
  }, [active]);
  return async (): Promise<Location.LocationObject> => {
    if (isFreshPunchPosition(latest.current)) return latest.current!;
    if (!pending.current) {
      const work = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
        .then(position => { latest.current = position; return position; });
      pending.current = work;
      const clear = () => { if (pending.current === work) pending.current = null; };
      void work.then(clear, clear);
    }
    const work = pending.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([work, new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          if (pending.current === work) pending.current = null;
          reject(new Error("GPS_TIMEOUT"));
        }, 15000);
      })]);
    } finally { if (timer) clearTimeout(timer); }
  };
}
