import { contextBridge, ipcRenderer } from 'electron';

// Clicking a notification should bring up the service that sent it, so wrap the
// page's Notification class. The page gets no other access to the app.
contextBridge.executeInMainWorld({
  func: (activate: () => void) => {
    const page = globalThis as unknown as { Notification: new (...args: unknown[]) => { addEventListener(type: string, fn: () => void): void } };
    page.Notification = new Proxy(page.Notification, {
      construct(target, args, newTarget) {
        const notification = Reflect.construct(target, args, newTarget);
        notification.addEventListener('click', () => activate());
        return notification;
      },
    });
  },
  args: [() => ipcRenderer.send('service:activate')],
});
