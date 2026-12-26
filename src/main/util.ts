/** Unread count that chat sites put in the page title, e.g. "(3) WhatsApp". */
export function unreadFromTitle(title: string): number {
  const match = /^\s*[([](\d+)\+?[)\]]/.exec(title);
  return match ? Number(match[1]) : 0;
}

/** Accepts "example.com" as well as full addresses. Returns undefined if unusable. */
export function normalizeUrl(input: string): string | undefined {
  const text = input.trim();
  if (!text || /\s/.test(text)) return undefined;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return undefined;
    if (!local && !url.hostname.includes('.')) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

/** Approximation: compares the last two host labels, which covers every catalog service. */
export function sameSite(a: string, b: string): boolean {
  try {
    const site = (url: string) => new URL(url).hostname.split('.').slice(-2).join('.');
    return site(a) === site(b);
  } catch {
    return false;
  }
}

export function isWebUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** Facebook and Instagram send outgoing links through a redirect on their own domain. */
export function isRedirector(url: string): boolean {
  try {
    return /^lm?\.(facebook|instagram|messenger)\.com$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/** WhatsApp Web refuses browsers it does not know, so present as the Chrome we embed. */
export function chromeUserAgent(electronUserAgent: string): string {
  return electronUserAgent
    .replace(/\(KHTML, like Gecko\).*?(Chrome\/)/, '(KHTML, like Gecko) $1')
    .replace(/ Electron\/\S+/, '');
}
