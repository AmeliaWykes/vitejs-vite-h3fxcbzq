import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startSync } from './lib/sync'
import { DEMO, seedDemoData } from './lib/demo'

if (DEMO) seedDemoData();
else startSync();

window.onerror = function (message) {
  alert('APP ERROR: ' + message);
};
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
