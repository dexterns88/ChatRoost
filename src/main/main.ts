import { BrowserWindow, Menu, app, dialog, ipcMain, nativeTheme } from 'electron';
import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron';
import path from 'node:path';
import { ServiceView } from './service-view';
import { catalog, createService, loadServices, loadSettings, saveServices, saveSettings } from './store';
import { language, setLanguage, strings } from './strings';
import type { Language } from './strings';
import { chromeUserAgent, normalizeUrl } from './util';

const SIDEBAR_WIDTH = 76;
const CUSTOM_COLORS = ['#7C4DBC', '#0B7A75', '#B4510B', '#A3285F', '#3F5BA9'];

let window: BrowserWindow; // Assigned once the app is ready.
let views: ServiceView[] = [];
let activeId: string | undefined;
let dialogOpen = false;
let quitting = false;

const find = (id: string | undefined) => views.find((v) => v.service.id === id);

function state(): AppState {
  return {
    services: views.map((v) => ({ ...v.service, unread: v.unread, favicon: v.favicon, error: v.error })),
    activeId,
  };
}

/** Brings the window in line with the current state. */
function refresh(): void {
  if (window.isDestroyed()) return;
  for (const v of views) v.view.setVisible(v.service.id === activeId && !dialogOpen && !v.error);
  window.webContents.send('state', state());
  app.setBadgeCount(views.reduce((sum, v) => sum + (v.service.muted ? 0 : v.unread), 0));
}

function layout(): void {
  const { width, height } = window.getContentBounds();
  for (const v of views)
    v.view.setBounds({ x: SIDEBAR_WIDTH, y: 0, width: Math.max(0, width - SIDEBAR_WIDTH), height });
}

function save(): void {
  saveServices(views.map((v) => v.service));
}

function open(service: Service): void {
  const view = new ServiceView(service, refresh);
  views.push(view);
  window.contentView.addChildView(view.view);
}

function select(id: string | undefined): void {
  const view = find(id);
  if (!view) return;
  activeId = view.service.id;
  refresh();
  if (!dialogOpen && !view.error) view.contents.focus();
}

function showWindow(): void {
  if (!app.isReady() || !window) return;
  if (window.isMinimized()) window.restore();
  window.show();
}

function openDialog(renameId?: string): void {
  showWindow();
  window.webContents.focus();
  window.webContents.send('open-dialog', renameId);
}

function add(input: ServiceInput): string | undefined {
  const url = normalizeUrl(input.url);
  if (!url) return strings().badUrl;
  const name = input.name.trim() || new URL(url).hostname.replace(/^www\./, '');
  const known = catalog.find((e) => e.url === url);
  const color = CUSTOM_COLORS[views.length % CUSTOM_COLORS.length]!;
  const service = createService({ color, ...known, name, url });
  open(service);
  layout();
  save();
  select(service.id);
  return undefined;
}

function rename(id: string, name: string): string | undefined {
  const view = find(id);
  if (!name.trim()) return strings().enterName;
  if (view) {
    view.service.name = name.trim();
    save();
    refresh();
  }
  return undefined;
}

function move(id: string, by: number): void {
  const from = views.findIndex((v) => v.service.id === id);
  const [view] = views.splice(from, 1);
  views.splice(from + by, 0, view!);
  save();
  refresh();
}

async function remove(id: string): Promise<void> {
  const view = find(id);
  if (!view) return;
  const t = strings();
  const { response } = await dialog.showMessageBox(window, {
    type: 'warning',
    message: t.removeQuestion.replace('{name}', () => view.service.name),
    detail: t.removeDetail,
    buttons: [t.remove, t.cancel],
    defaultId: 1,
    cancelId: 1,
  });
  if (response !== 0 || !views.includes(view)) return;
  views = views.filter((v) => v !== view);
  if (activeId === id) activeId = views[0]?.service.id;
  window.contentView.removeChildView(view.view);
  save();
  refresh();
  await view.destroy();
}

function showServiceMenu(id: string): void {
  const view = find(id);
  if (!view) return;
  const index = views.indexOf(view);
  const t = strings();
  Menu.buildFromTemplate([
    { label: t.reload, click: () => view.reload() },
    {
      label: t.mute,
      type: 'checkbox',
      checked: Boolean(view.service.muted),
      click: () => {
        view.service.muted = !view.service.muted;
        view.applyMuted();
        save();
        refresh();
      },
    },
    { type: 'separator' },
    { label: t.moveUp, enabled: index > 0, click: () => move(id, -1) },
    { label: t.moveDown, enabled: index < views.length - 1, click: () => move(id, 1) },
    { label: t.renameMenu, click: () => openDialog(id) },
    { type: 'separator' },
    { label: t.removeMenu, click: () => void remove(id) },
  ]).popup({ window });
}

function chooseLanguage(chosen?: Language): void {
  saveSettings({ ...loadSettings(), language: chosen });
  setLanguage(chosen);
  buildMenu();
  dialogOpen = false;
  window.webContents.reload();
  refresh();
}

function buildMenu(): void {
  const t = strings();
  const chosen = loadSettings().language;
  const languageItem = (label: string, value?: Language) =>
    ({ label, type: 'radio' as const, checked: chosen === value, click: () => chooseLanguage(value) });
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      { role: 'appMenu' },
      { label: t.services, submenu: [
        { label: t.addServiceMenu, accelerator: 'CmdOrCtrl+N', click: () => openDialog() },
        { label: t.reload, accelerator: 'CmdOrCtrl+R', click: () => find(activeId)?.reload() },
        { type: 'separator' },
        ...Array.from({ length: 9 }, (_, i) => ({
          label: t.serviceN.replace('{n}', String(i + 1)),
          accelerator: `CmdOrCtrl+${i + 1}`,
          click: () => select(views[i]?.service.id),
        })),
      ] },
      { role: 'editMenu' },
      { label: t.view, submenu: [
        { label: t.zoomIn, accelerator: 'CmdOrCtrl+Plus', click: () => zoom(0.5) },
        { label: t.zoomOut, accelerator: 'CmdOrCtrl+-', click: () => zoom(-0.5) },
        { label: t.actualSize, accelerator: 'CmdOrCtrl+0', click: () => find(activeId)?.contents.setZoomLevel(0) },
        { type: 'separator' },
        { label: t.language, submenu: [languageItem(t.systemLanguage), languageItem('English', 'en'), languageItem('Srpski', 'sr')] },
        { role: 'togglefullscreen' },
      ] },
      { role: 'windowMenu' },
    ]),
  );
}

function zoom(by: number): void {
  const contents = find(activeId)?.contents;
  contents?.setZoomLevel(contents.getZoomLevel() + by);
}

function setUpIpc(): void {
  // Service pages are remote content: only the app's own UI may use these channels.
  const fromUi = (event: IpcMainEvent | IpcMainInvokeEvent) => event.sender === window.webContents;
  const on = (channel: string, fn: (arg: never) => void) =>
    ipcMain.on(channel, (event, arg) => { if (fromUi(event)) fn(arg as never); });
  const handle = (channel: string, fn: (...args: never[]) => unknown) =>
    ipcMain.handle(channel, (event, ...args) => {
      if (!fromUi(event)) throw new Error('Forbidden');
      return fn(...(args as never[]));
    });

  handle('ui:strings', () => ({ language: language() === 'sr' ? 'sr-Latn' : 'en', strings: strings() }));
  handle('ui:state', state);
  handle('ui:catalog', () => catalog);
  handle('ui:add', add);
  handle('ui:rename', rename);
  on('ui:select', select);
  on('ui:menu', showServiceMenu);
  on('ui:reload', (id: string) => find(id)?.reload());
  on('ui:dialog', (isOpen: boolean) => {
    dialogOpen = isOpen;
    refresh();
    if (!isOpen) select(activeId);
  });

  ipcMain.on('service:activate', (event) => {
    const view = views.find((v) => v.contents === event.sender);
    if (!view) return;
    showWindow();
    select(view.service.id);
  });
}

function createWindow(): void {
  window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 640,
    minHeight: 480,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 12, y: 14 },
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1d1f24' : '#eceef2',
    webPreferences: { preload: path.join(__dirname, 'ui-preload.js'), sandbox: true },
  });
  window.on('resize', layout);
  // Closing only hides the window, so messages keep arriving. Cmd+Q quits.
  window.on('close', (event) => {
    if (quitting || process.platform !== 'darwin') return;
    event.preventDefault();
    window.hide();
  });
  void window.loadFile(path.join(__dirname, '../ui/index.html'));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // Windows ties notifications to this id; it must match build.appId in package.json.
  app.setAppUserModelId('io.github.dexterns88.chatroost');
  app.userAgentFallback = chromeUserAgent(app.userAgentFallback);
  app.on('second-instance', showWindow);
  app.on('activate', showWindow);
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => app.quit());
  void app.whenReady().then(() => {
    setLanguage(loadSettings().language);
    buildMenu();
    createWindow();
    setUpIpc();
    loadServices().forEach(open);
    layout();
    select(views[0]?.service.id);
  });
}
