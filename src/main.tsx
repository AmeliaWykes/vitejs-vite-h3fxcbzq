import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startSync } from './lib/sync'
import { DEMO, demoMode, seedDemoData } from './lib/demo'
import { startTapTargets } from './lib/tapTargets'
import { seedTogetherDemo } from './lib/together'
import { seedTimelineDemo } from './lib/timeline'
import { startTheme } from './lib/theme'
import { NATIVE } from './lib/native'

if (DEMO) {
  // Sample data only for a pretend log in; a pretend new account starts empty.
  if (demoMode() === 'login') {
    seedDemoData();
    seedTimelineDemo();
  }
  seedTogetherDemo();
}
else startSync();
startTapTargets();
startTheme();
if (NATIVE && !DEMO) import('./lib/nativePush').then((n) => n.startNativeReminderTaps()).catch(() => {});

// Pick up new versions of the app: check whenever it's opened, and reload once
// the new version has taken over (only if an older version was running).
// (Not in the iPhone app: its files come inside the app, so updates arrive through the App Store.)
if (!DEMO && !NATIVE && 'serviceWorker' in navigator) {
  const hadOldVersion = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadOldVersion || reloading) return;
    reloading = true;
    window.location.reload();
  });
  const checkForUpdate = () => {
    navigator.serviceWorker.getRegistration().then((reg) => reg?.update()).catch(() => {});
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  });
  window.setInterval(checkForUpdate, 30 * 60 * 1000);
}

// If the app is left open overnight and reopened the next day, everything that says
// "today" (doses, plan, check-ins) would still show yesterday. Start fresh instead.
{
  const dayKey = () => new Date().toDateString();
  const openedOn = dayKey();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && dayKey() !== openedOn) window.location.reload();
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
