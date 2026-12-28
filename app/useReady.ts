import { useSyncExternalStore } from "react";

// Form events require JavaScript. Render disabled controls until hydration.
const subscribe = () => () => {};
export function useReady() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
