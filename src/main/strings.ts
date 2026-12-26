import { app } from 'electron';

const en: Strings = {
  services: 'Services',
  addService: 'Add service',
  addServiceMenu: 'Add Service…',
  reload: 'Reload',
  serviceN: 'Service {n}',
  view: 'View',
  zoomIn: 'Zoom In',
  zoomOut: 'Zoom Out',
  actualSize: 'Actual Size',
  language: 'Language',
  systemLanguage: 'Same as System',
  mute: 'Mute Sound and Notifications',
  moveUp: 'Move Up',
  moveDown: 'Move Down',
  renameMenu: 'Rename…',
  removeMenu: 'Remove…',
  removeQuestion: 'Remove “{name}”?',
  removeDetail: 'You will be signed out of this service in ChatRoost, and its saved data will be deleted from this computer. The account itself is not affected.',
  remove: 'Remove',
  cancel: 'Cancel',
  openLink: 'Open Link in Browser',
  copyLink: 'Copy Link',
  copyImage: 'Copy Image',
  saveImage: 'Save Image…',
  cut: 'Cut',
  copy: 'Copy',
  paste: 'Paste',
  badUrl: 'That address is not valid. Example: https://web.telegram.org',
  enterName: 'Enter a name.',
  renameService: 'Rename service',
  add: 'Add',
  save: 'Save',
  hint: 'Pick a service or type any other web address. You can add the same service more than once, for different accounts.',
  address: 'Address',
  name: 'Name',
  unread: 'Unread: {n}',
  loadFailed: '{name} did not load',
  loadFailedDetail: 'Check your internet connection and try again. ({error})',
  tryAgain: 'Try again',
  empty: 'No services yet',
  emptyDetail: 'Add your first service and sign in to your account.',
};

const sr: Strings = {
  services: 'Servisi',
  addService: 'Dodaj servis',
  addServiceMenu: 'Dodaj servis…',
  reload: 'Učitaj ponovo',
  serviceN: 'Servis {n}',
  view: 'Prikaz',
  zoomIn: 'Uvećaj',
  zoomOut: 'Umanji',
  actualSize: 'Normalna veličina',
  language: 'Jezik',
  systemLanguage: 'Kao sistem',
  mute: 'Bez zvuka i obaveštenja',
  moveUp: 'Pomeri gore',
  moveDown: 'Pomeri dole',
  renameMenu: 'Preimenuj…',
  removeMenu: 'Ukloni…',
  removeQuestion: 'Ukloniti „{name}“?',
  removeDetail: 'Bićeš odjavljen/a sa ovog servisa u aplikaciji, a sačuvani podaci biće obrisani sa ovog računara. Sam nalog ostaje netaknut.',
  remove: 'Ukloni',
  cancel: 'Otkaži',
  openLink: 'Otvori link u browseru',
  copyLink: 'Kopiraj link',
  copyImage: 'Kopiraj sliku',
  saveImage: 'Sačuvaj sliku…',
  cut: 'Iseci',
  copy: 'Kopiraj',
  paste: 'Nalepi',
  badUrl: 'Adresa nije ispravna. Primer: https://web.telegram.org',
  enterName: 'Unesi naziv.',
  renameService: 'Preimenuj servis',
  add: 'Dodaj',
  save: 'Sačuvaj',
  hint: 'Izaberi servis sa liste ili upiši bilo koju drugu adresu. Isti servis možeš dodati više puta, za različite naloge.',
  address: 'Adresa',
  name: 'Naziv',
  unread: 'Nepročitano: {n}',
  loadFailed: '{name} se nije učitao',
  loadFailedDetail: 'Proveri internet vezu, pa pokušaj ponovo. ({error})',
  tryAgain: 'Pokušaj ponovo',
  empty: 'Nema dodatih servisa',
  emptyDetail: 'Dodaj prvi servis i prijavi se na svoj nalog.',
};

const all = { en, sr };
export type Language = keyof typeof all;

let current: Language = 'en';

/** Follows the system when no language was chosen. */
export function setLanguage(chosen?: Language): void {
  current = chosen ?? (app.getPreferredSystemLanguages()[0]?.startsWith('sr') ? 'sr' : 'en');
}

export function language(): Language {
  return current;
}

export function strings(): Strings {
  return all[current];
}
