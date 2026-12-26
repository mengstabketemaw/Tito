import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/lexend/latin-400.css";
import "@fontsource/lexend/latin-600.css";
import "@fontsource/lexend/latin-700.css";
import "@fontsource/noto-sans-ethiopic/ethiopic-400.css";
import "./styles.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support: the installed app keeps working with no internet.
// (Some hosts, like a preview frame, don't allow this; the app still works there.)
if (import.meta.env.PROD && import.meta.env.MODE !== "preview" && "serviceWorker" in navigator) {
  import("virtual:pwa-register").then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {});
}
