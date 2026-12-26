import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import catalogJson from './catalog.json';

export const catalog: CatalogEntry[] = catalogJson;

const file = () => path.join(app.getPath('userData'), 'services.json');

export function createService(entry: CatalogEntry): Service {
  return { ...entry, id: randomUUID() };
}

export function loadServices(): Service[] {
  let text: string;
  try {
    text = fs.readFileSync(file(), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const defaults = catalog.filter((e) => e.name === 'WhatsApp' || e.name === 'Messenger').map(createService);
    saveServices(defaults);
    return defaults;
  }
  try {
    return JSON.parse(text) as Service[];
  } catch {
    // Keep the damaged file: its ids are the only link to the saved logins.
    fs.copyFileSync(file(), `${file()}.${Date.now()}.bak`);
    return [];
  }
}

export function saveServices(services: Service[]): void {
  const temp = `${file()}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(services, null, 2));
  fs.renameSync(temp, file());
}
