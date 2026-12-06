import { useEffect, useState } from "react";
import { AppState } from "react-native";

export function getLocalGreeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Hello";
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function useLocalGreeting() {
  const [greeting, setGreeting] = useState(getLocalGreeting);

  useEffect(() => {
    const refresh = () => setGreeting(getLocalGreeting());
    const timer = setInterval(refresh, 30_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return greeting;
}
