// Global types shared by the main process, the preload scripts and the UI.

interface CatalogEntry {
  name: string;
  url: string;
  color: string;
  /** SVG path data on a 24x24 grid. */
  icon?: string;
}

interface Service extends CatalogEntry {
  /** Also names the session partition, so it must never change. */
  id: string;
  muted?: boolean;
}

interface ServiceState extends Service {
  unread: number;
  favicon?: string;
  error?: string;
}

interface AppState {
  services: ServiceState[];
  activeId?: string;
}

interface ServiceInput {
  name: string;
  url: string;
}

interface UiApi {
  getState(): Promise<AppState>;
  getCatalog(): Promise<CatalogEntry[]>;
  onState(listener: (state: AppState) => void): void;
  onOpenDialog(listener: (renameId?: string) => void): void;
  setDialogOpen(open: boolean): void;
  select(id: string): void;
  reload(id: string): void;
  showMenu(id: string): void;
  /** Resolves to an error message, or undefined on success. */
  add(input: ServiceInput): Promise<string | undefined>;
  rename(id: string, name: string): Promise<string | undefined>;
}
