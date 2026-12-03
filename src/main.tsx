import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startSync } from './lib/sync'
import { DEMO, seedDemoData } from './lib/demo'
import { startTapTargets } from './lib/tapTargets'

if (DEMO) seedDemoData();
else startSync();
startTapTargets();

// Pick up new versions of the app: check whenever it's opened, and reload once
// the new version has taken over (only if an older version was running).
if (!DEMO && 'serviceWorker' in navigator) {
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

window.onerror = function (message) {
  alert('APP ERROR: ' + message);
};
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
