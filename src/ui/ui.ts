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
        badge.setAttribute('aria-label', `Nepročitano: ${service.unread}`);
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
      el('h2', '', `${active.name} se nije učitao`),
      el('p', '', `Proveri internet vezu, pa pokušaj ponovo. (${active.error})`),
    );
    button.textContent = 'Pokušaj ponovo';
    button.onclick = () => api.reload(active.id);
  } else {
    message.append(el('h2', '', 'Nema dodatih servisa'), el('p', '', 'Dodaj prvi servis i prijavi se na svoj nalog.'));
    button.textContent = 'Dodaj servis';
    button.onclick = () => openDialog();
  }
  message.append(button);
}

function openDialog(id?: string): void {
  if (dialogEl.open) return;
  renameId = id;
  const service = current.services.find((s) => s.id === id);
  $('dialog-title').textContent = service ? 'Preimenuj servis' : 'Dodaj servis';
  $('submit').textContent = service ? 'Sačuvaj' : 'Dodaj';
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

api.onState(render);
api.onOpenDialog(openDialog);
void api.getState().then(render);
void api.getCatalog().then((entries) => {
  catalog = entries;
  $('catalog').replaceChildren(
    ...entries.map((entry) => {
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
});
