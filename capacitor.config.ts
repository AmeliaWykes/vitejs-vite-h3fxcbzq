import type { CapacitorConfig } from "@capacitor/cli";

// The iPhone app. It bundles the same web app that runs at www.hatchandbloom.co.uk.
const config: CapacitorConfig = {
  appId: "uk.co.hatchandbloom.app",
  appName: "Hatch & Bloom",
  webDir: "dist",
  ios: {
    contentInset: "never",
    backgroundColor: "#f6f1e8",
  },
  plugins: {
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
};

export default config;
