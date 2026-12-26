import { contextBridge, ipcRenderer } from 'electron';

const api: UiApi = {
  getStrings: () => ipcRenderer.invoke('ui:strings'),
  getState: () => ipcRenderer.invoke('ui:state'),
  getCatalog: () => ipcRenderer.invoke('ui:catalog'),
  onState: (listener) => void ipcRenderer.on('state', (_e, state: AppState) => listener(state)),
  onOpenDialog: (listener) => void ipcRenderer.on('open-dialog', (_e, id?: string) => listener(id)),
  setDialogOpen: (open) => ipcRenderer.send('ui:dialog', open),
  select: (id) => ipcRenderer.send('ui:select', id),
  reload: (id) => ipcRenderer.send('ui:reload', id),
  showMenu: (id) => ipcRenderer.send('ui:menu', id),
  add: (input) => ipcRenderer.invoke('ui:add', input),
  rename: (id, name) => ipcRenderer.invoke('ui:rename', id, name),
};

contextBridge.exposeInMainWorld('api', api);
