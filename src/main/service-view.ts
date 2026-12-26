import { BrowserWindow, Menu, WebContentsView, clipboard, session, shell, systemPreferences } from 'electron';
import type { Session, WebContents } from 'electron';
import path from 'node:path';
import { strings } from './strings';
import { isRedirector, isWebUrl, sameSite, unreadFromTitle } from './util';

const ALLOWED_PERMISSIONS = new Set(['notifications', 'media', 'fullscreen', 'clipboard-sanitized-write', 'clipboard-read']);

/** One service: its web page, its isolated session and what we know about its state. */
export class ServiceView {
  readonly view: WebContentsView;
  unread = 0;
  favicon?: string;
  error?: string;

  constructor(
    readonly service: Service,
    private readonly onChange: () => void,
  ) {
    const ses = session.fromPartition(`persist:${service.id}`);
    this.setUpPermissions(ses);
    this.view = new WebContentsView({
      webPreferences: {
        session: ses,
        preload: path.join(__dirname, 'service-preload.js'),
        sandbox: true,
        // Hidden services must keep receiving messages.
        backgroundThrottling: false,
      },
    });
    this.setUpContents(this.view.webContents);
    this.applyMuted();
    this.load();
  }

  get contents(): WebContents {
    return this.view.webContents;
  }

  load(): void {
    this.error = undefined;
    // Failures are reported by did-fail-load.
    this.contents.loadURL(this.service.url).catch(() => {});
  }

  reload(): void {
    if (this.error) this.load();
    else this.contents.reload();
    this.onChange();
  }

  applyMuted(): void {
    this.contents.setAudioMuted(Boolean(this.service.muted));
  }

  /** Closes the page and erases its login and stored data. */
  async destroy(): Promise<void> {
    const ses = this.contents.session;
    this.contents.close();
    await ses.clearStorageData();
    await ses.clearCache();
  }

  private setUpPermissions(ses: Session): void {
    const allowed = (permission: string, origin: string) =>
      ALLOWED_PERMISSIONS.has(permission) &&
      sameSite(origin, this.service.url) &&
      !(permission === 'notifications' && this.service.muted);

    ses.setPermissionCheckHandler((_contents, permission, origin) => allowed(permission, origin));
    ses.setPermissionRequestHandler(async (_contents, permission, callback, details) => {
      if (!allowed(permission, details.requestingUrl)) return callback(false);
      if (permission === 'media' && process.platform === 'darwin') {
        const types = ('mediaTypes' in details && details.mediaTypes) || [];
        for (const type of types) {
          const granted = await systemPreferences.askForMediaAccess(type === 'video' ? 'camera' : 'microphone');
          if (!granted) return callback(false);
        }
      }
      callback(true);
    });
  }

  private setUpContents(contents: WebContents): void {
    this.setUpLinks(contents);
    contents.on('context-menu', (_event, params) => showContextMenu(contents, params));

    contents.on('page-title-updated', (_event, title) => {
      const unread = unreadFromTitle(title);
      if (unread === this.unread) return;
      this.unread = unread;
      this.onChange();
    });
    contents.on('page-favicon-updated', (_event, urls) => {
      // Catalog services have their own icon.
      if (!this.service.icon && urls[0]) void this.fetchFavicon(urls[0]);
    });
    contents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
      const ABORTED = -3; // A newer navigation replaced this one.
      if (!isMainFrame || code === ABORTED) return;
      this.fail(description);
    });
    contents.on('render-process-gone', (_event, details) => {
      if (details.reason !== 'clean-exit') this.fail(details.reason);
    });
  }

  private setUpLinks(contents: WebContents): void {
    // Calls and login windows stay in the app; everything else opens in the browser.
    contents.setWindowOpenHandler(({ url }) => {
      const internal = url === '' || url === 'about:blank' || (sameSite(url, this.service.url) && !isRedirector(url));
      if (internal) return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true } };
      if (isWebUrl(url)) void shell.openExternal(url);
      return { action: 'deny' };
    });
    contents.on('will-navigate', (event) => {
      if (isWebUrl(event.url) && !isRedirector(event.url)) return;
      event.preventDefault();
      if (isWebUrl(event.url)) void shell.openExternal(event.url);
    });
    contents.on('did-create-window', (child: BrowserWindow) => this.setUpLinks(child.webContents));
  }

  private fail(reason: string): void {
    this.error = reason;
    this.unread = 0;
    this.onChange();
  }

  private async fetchFavicon(url: string): Promise<void> {
    try {
      if (url.startsWith('data:image/')) {
        this.favicon = url;
      } else {
        const response = await this.contents.session.fetch(url);
        const type = response.headers.get('content-type') ?? '';
        if (!response.ok || !type.startsWith('image/')) return;
        this.favicon = `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`;
      }
      this.onChange();
    } catch {
      // The initial letter stays as the icon.
    }
  }
}

function showContextMenu(contents: WebContents, params: Electron.ContextMenuParams): void {
  const t = strings();
  const items: Electron.MenuItemConstructorOptions[] = [];
  for (const word of params.dictionarySuggestions)
    items.push({ label: word, click: () => contents.replaceMisspelling(word) });
  if (items.length) items.push({ type: 'separator' });
  if (isWebUrl(params.linkURL)) {
    items.push(
      { label: t.openLink, click: () => void shell.openExternal(params.linkURL) },
      { label: t.copyLink, click: () => clipboard.writeText(params.linkURL) },
    );
  }
  if (params.mediaType === 'image') {
    items.push(
      { label: t.copyImage, click: () => contents.copyImageAt(params.x, params.y) },
      { label: t.saveImage, click: () => contents.downloadURL(params.srcURL) },
    );
  }
  if (params.isEditable) items.push({ label: t.cut, role: 'cut', enabled: params.editFlags.canCut });
  if (params.isEditable || params.selectionText)
    items.push({ label: t.copy, role: 'copy', enabled: params.editFlags.canCopy });
  if (params.isEditable) items.push({ label: t.paste, role: 'paste', enabled: params.editFlags.canPaste });
  if (items.length) Menu.buildFromTemplate(items).popup();
}
