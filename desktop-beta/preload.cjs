'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('skynz', Object.freeze({
  status: () => ipcRenderer.invoke('skynz:status'),
  launch: id => ipcRenderer.invoke('skynz:launch', id),
  chat: message => ipcRenderer.invoke('skynz:chat', message),
  platform: () => ipcRenderer.invoke('skynz:platform')
}));
