import { Capacitor } from "@capacitor/core";

/** True inside the iPhone app (not the website or the installed web app). */
export const NATIVE = Capacitor.isNativePlatform();

/** Status bar text colour in the iPhone app: light text in night mode, dark text otherwise. */
export function setNativeStatusBar(night: boolean) {
  if (!NATIVE) return;
  import("@capacitor/status-bar")
    .then(({ StatusBar, Style }) => StatusBar.setStyle({ style: night ? Style.Dark : Style.Light }))
    .catch(() => {});
}
