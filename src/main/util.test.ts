import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromeUserAgent, isRedirector, normalizeUrl, sameSite, unreadFromTitle } from './util';

test('unreadFromTitle', () => {
  assert.equal(unreadFromTitle('(3) WhatsApp'), 3);
  assert.equal(unreadFromTitle('(20+) Messenger'), 20);
  assert.equal(unreadFromTitle('WhatsApp'), 0);
  assert.equal(unreadFromTitle('Ana (2)'), 0);
});

test('normalizeUrl', () => {
  assert.equal(normalizeUrl(' web.telegram.org '), 'https://web.telegram.org/');
  assert.equal(normalizeUrl('http://localhost:3000'), 'http://localhost:3000/');
  for (const bad of ['', 'telegram', 'http://example.com', 'javascript:alert(1)', 'file:///etc/passwd', 'a b.com'])
    assert.equal(normalizeUrl(bad), undefined, bad);
});

test('sameSite', () => {
  assert.ok(sameSite('https://www.facebook.com/a', 'https://m.facebook.com/b'));
  assert.ok(!sameSite('https://www.facebook.com', 'https://notfacebook.com'));
  assert.ok(!sameSite('about:blank', 'https://x.com'));
});

test('isRedirector', () => {
  assert.ok(isRedirector('https://l.facebook.com/l.php?u=x'));
  assert.ok(!isRedirector('https://www.facebook.com/messages'));
});

test('chromeUserAgent', () => {
  assert.equal(
    chromeUserAgent('Mozilla/5.0 (X) AppleWebKit/537.36 (KHTML, like Gecko) ChatRoost/0.1.0 Chrome/140.0.0.0 Electron/45.8.2 Safari/537.36'),
    'Mozilla/5.0 (X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  );
});
