'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('skynz', Object.freeze({
  status: () => ipcRenderer.invoke('skynz:status'),
  version: () => ipcRenderer.invoke('skynz:version'),
  launch: id => ipcRenderer.invoke('skynz:launch', id),
  chat: message => ipcRenderer.invoke('skynz:chat', message),
  obsStatus: () => ipcRenderer.invoke('skynz:obs-status'),
  obsLaunch: () => ipcRenderer.invoke('skynz:obs-launch'),
  obsConnect: password => ipcRenderer.invoke('skynz:obs-connect', password),
  obsAction: (kind, action, sceneName) => ipcRenderer.invoke('skynz:obs-action',kind,action,sceneName),
  exportFeedback: notes => ipcRenderer.invoke('skynz:export-feedback', notes),
  platform: () => ipcRenderer.invoke('skynz:platform')
}));
