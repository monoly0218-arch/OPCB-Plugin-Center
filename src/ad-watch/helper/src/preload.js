const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("api", { do: (w, x) => ipcRenderer.invoke("do", w, x), onState: f => ipcRenderer.on("state", (_e, s) => f(s)), onMini: f => ipcRenderer.on("mini", (_e, m) => f(m)) });
