// Ridian Agency — preload script.
//
// The renderer runs with contextIsolation:true and nodeIntegration:false.
// The ordinary Operator uses the backend origin below. The Sovereign bridge
// exposes named operations without exposing a network client.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ridian', {
  // v4.4 state-guard: RIDIAN_PORT moves a sandboxed harness's whole app to
  // a scratch port (matches main.js's supervisor + CSP). Unset = 8000.
  backendOrigin: `http://127.0.0.1:${parseInt(process.env.RIDIAN_PORT || '8000', 10)}`,
  platform: process.platform,
  // v6.0 Phase 7: a command typed or spoken in the global command bar
  // arrives here and starts a run in this window.
  onRunCommand: (cb) => ipcRenderer.on('ridian:run-command',
                                       (_e, text) => cb(String(text || ''))),
  // Whether the global shortcut actually registered — Settings shows the
  // truth rather than implying a shortcut that does nothing.
  hotkeyStatus: () => ipcRenderer.invoke('hotkey:status'),
  // v6.5: apply a new hotkey from Settings immediately (no restart). The
  // returned status is honest: ok/reason/detail + which binding is ACTIVE.
  applyHotkey: (accelerator) => ipcRenderer.invoke('hotkey:apply',
                                                   String(accelerator || '')),
  // v7.5: a clicked job notification raises the window before opening the run.
  raiseWindow: () => ipcRenderer.send('window:raise'),
  sovereign: {
    config: () => ipcRenderer.invoke('sovereign:config'),
    run: (fixtureId, tier) => ipcRenderer.invoke('sovereign:run', { fixtureId, tier }),
    runChat: (question, notes) => ipcRenderer.invoke('sovereign:runChat', { question, notes }),
    dashboard: () => ipcRenderer.invoke('sovereign:dashboard'),
    preview: fixtureId => ipcRenderer.invoke('sovereign:preview', fixtureId),
    validateIntent: id => ipcRenderer.invoke('sovereign:validateIntent', id),
    invalidateIntent: id => ipcRenderer.invoke('sovereign:invalidateIntent', id),
  },
});
