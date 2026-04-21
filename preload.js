const { contextBridge, ipcRenderer } = require('electron');

// Expose a safe, limited version of ipcRenderer to the renderer processes
contextBridge.exposeInMainWorld('ipc', {
    // A function to send a message from a window to the main process
    send: (channel, data) => {
        ipcRenderer.send(channel, data);
    },
    // A function to receive a message from the main process
    on: (channel, func) => {
        ipcRenderer.on(channel, (event, ...args) => func(...args));
    }
});