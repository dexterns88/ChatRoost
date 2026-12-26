declare const api: UiApi;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const list = $('services');
const message = $('message');
const dialogEl = $<HTMLDialogElement>('dialog');
const urlInput = $<HTMLInputElement>('url');
const nameInput = $<HTMLInputElement>('name');
const formError = $('form-error');

let current: AppState = { services: [] };
let catalog: CatalogEntry[] = [];
let renameId: string | undefined;
let t: Strings; // Set by start() before anything is shown.

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function tile(entry: CatalogEntry & { favicon?: string }): HTMLElement {
  const node = el('span', 'tile');
  node.style.setProperty('--color', entry.color);
  if (entry.icon) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', entry.icon);
    svg.append(path);
    node.append(svg);
  } else if (entry.favicon) {
    node.classList.add('favicon');
    const img = el('img');
    img.src = entry.favicon;
    img.alt = '';
    node.append(img);
  } else {
    node.textContent = [...entry.name][0]?.toUpperCase() ?? '?';
  }
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function render(state: AppState): void {
  current = state;
  const focused = (document.activeElement as HTMLElement | null)?.dataset.id;
  list.replaceChildren(
    ...state.services.map((service) => {
      const button = el('button', `service${service.muted ? ' muted' : ''}`);
      button.type = 'button';
      button.title = service.name;
      button.dataset.id = service.id;
      button.setAttribute('aria-current', String(service.id === state.activeId));
      button.append(tile(service), el('span', 'name', service.name));
      if (service.unread) {
        const badge = el('span', 'badge', service.unread > 99 ? '99+' : String(service.unread));
        badge.setAttribute('aria-label', t.unread.replace('{n}', String(service.unread)));
        button.append(badge);
      }
      button.onclick = () => api.select(service.id);
      button.oncontextmenu = () => api.showMenu(service.id);
      return button;
    }),
  );
  if (focused) list.querySelector<HTMLElement>(`[data-id="${focused}"]`)?.focus();
  renderMessage(state.services.find((s) => s.id === state.activeId));
}

/** Shown behind the service page: visible when there is no page to show. */
function renderMessage(active: ServiceState | undefined): void {
  message.replaceChildren();
  if (active && !active.error) return;
  const button = el('button', 'primary');
  if (active) {
    message.append(
      el('h2', '', t.loadFailed.replace('{name}', () => active.name)),
      el('p', '', t.loadFailedDetail.replace('{error}', active.error ?? '')),
    );
    button.textContent = t.tryAgain;
    button.onclick = () => api.reload(active.id);
  } else {
    message.append(el('h2', '', t.empty), el('p', '', t.emptyDetail));
    button.textContent = t.addService;
    button.onclick = () => openDialog();
  }
  message.append(button);
}

function openDialog(id?: string): void {
  if (dialogEl.open) return;
  renameId = id;
  const service = current.services.find((s) => s.id === id);
  $('dialog-title').textContent = service ? t.renameService : t.addService;
  $('submit').textContent = service ? t.save : t.add;
  $('new-only').hidden = $('url-field').hidden = Boolean(service);
  urlInput.value = '';
  nameInput.value = service?.name ?? '';
  formError.textContent = '';
  markPicked();
  api.setDialogOpen(true);
  dialogEl.showModal();
  if (service) nameInput.select();
}

function markPicked(): void {
  $('catalog').querySelectorAll('button').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(catalog[i]?.url === urlInput.value));
  });
}

$('add').onclick = () => openDialog();
$('cancel').onclick = () => dialogEl.close();
dialogEl.onclose = () => api.setDialogOpen(false);
urlInput.oninput = markPicked;
$('form').onsubmit = async (event) => {
  event.preventDefault();
  const error = renameId
    ? await api.rename(renameId, nameInput.value)
    : await api.add({ name: nameInput.value, url: urlInput.value });
  if (error) formError.textContent = error;
  else dialogEl.close();
};

async function start(): Promise<void> {
  const text = await api.getStrings();
  t = text.strings;
  document.documentElement.lang = text.language;
  document.body.classList.toggle('mac', navigator.userAgent.includes('Macintosh'));
  document.querySelectorAll<HTMLElement>('[data-text]').forEach((node) => {
    node.textContent = t[node.dataset.text as keyof Strings];
  });
  $('nav').setAttribute('aria-label', t.services);
  $('add').setAttribute('aria-label', t.addService);
  $('add').title = t.addService;

  catalog = await api.getCatalog();
  $('catalog').replaceChildren(
    ...catalog.map((entry) => {
      const button = el('button');
      button.type = 'button';
      button.append(tile(entry), el('span', '', entry.name));
      button.onclick = () => {
        urlInput.value = entry.url;
        nameInput.value = entry.name;
        formError.textContent = '';
        markPicked();
      };
      return button;
    }),
  );

  api.onState(render);
  api.onOpenDialog(openDialog);
  render(await api.getState());
}

void start();
