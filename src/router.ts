// Plain #name routes (e.g. #read-s1-4-b12, #lesson-l1-6), so links work on the web,
// inside the installed app and in a shared preview page.
import { useSyncExternalStore } from "react";

const read = () => decodeURIComponent(location.hash.slice(1)) || "home";

export function useRoute(): string {
  return useSyncExternalStore(
    (f) => (addEventListener("hashchange", f), () => removeEventListener("hashchange", f)),
    read,
  );
}

export function go(route: string) {
  if (read() === route) dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = route;
}
