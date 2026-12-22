import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { alertText } from '../src/lib/alerts.ts';
import { contactEmail } from '../supabase/functions/_shared/contactEmail.ts';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

test('alerts read as plain sentences', () => {
  assert.deepEqual(alertText({ kind: 'price', item: 'TCS', data: { from: 2000, to: 2124 } }), { title: 'TCS is up 6.2%', detail: 'From ₹2,000 to ₹2,124', href: '/investments' });
  assert.equal(alertText({ kind: 'price', item: 'TCS', data: { from: 2000, to: 1800 } }).title, 'TCS is down 10.0%');
  assert.deepEqual(alertText({ kind: 'debt_due', item: 'Card', data: { due: '2026-12-25', minimum: 1500 } }), { title: 'Card payment is due on 25 Dec', detail: 'Minimum payment ₹1,500', href: '/debt' });
});

test('every switch in Settings is used somewhere outside Settings', () => {
  const settings = read('src/pages/Settings.tsx');
  const keys = [...new Set([...settings.matchAll(/checked=\{(?:preferences|notifications)\.(\w+)/g)].map((match) => match[1]))];
  assert.equal(keys.length, 7);
  const used = read('src/hooks/usePreferences.ts') + read('supabase/migrations/20261222230000_alerts_and_contact_messages.sql');
  for (const key of keys) assert.ok(used.includes(key), `${key} does nothing`);
  assert.doesNotMatch(settings, /Noted!|email_frequency|push_frequency/);
});

test('the AI sees a risk profile only with permission, and never an invented one', () => {
  const review = read('src/components/investments/InvestmentRecommendations.tsx');
  assert.match(review, /shareRiskProfile && savedRiskProfile/);
  assert.doesNotMatch(review, /'Moderate'/);
  assert.match(read('src/hooks/usePreferences.ts'), /shareRiskProfile: data\?\.privacy_allow_data_collection \?\? false/);
});

test('contact messages are saved before they are emailed, and are limited', () => {
  const code = read('supabase/functions/contact-message/index.ts');
  assert.ok(code.indexOf(".insert(message)") < code.indexOf("Deno.env.get('RESEND_API_KEY')"));
  assert.match(code, /MAX_PER_SENDER_PER_DAY/);
  assert.match(read('supabase/migrations/20261222230000_alerts_and_contact_messages.sql'), /REVOKE ALL ON public\.contact_messages FROM PUBLIC, anon, authenticated/);
});

test('one contact address is used everywhere', () => {
  const owner = /SUPPORT_EMAIL = '([^']+)'/.exec(read('src/lib/legal.ts'))![1];
  assert.equal(/OWNER_EMAIL = '([^']+)'/.exec(read('supabase/functions/contact-message/index.ts'))![1], owner);
  const files = (dir: string): string[] => readdirSync(new URL(dir, root)).flatMap((name) => {
    const path = `${dir}/${name}`;
    return statSync(new URL(path, root)).isDirectory() ? files(path) : /\.(tsx?|sql|md)$/.test(name) ? [path] : [];
  });
  for (const path of [...files('src'), ...files('supabase'), ...files('docs'), 'README.md', 'handoff.md']) {
    for (const [address] of read(path).matchAll(/[\w.+-]+@gmail\.com/gi)) assert.equal(address.toLowerCase(), owner, path);
  }
});

test('the contact email shows what was typed as text, never as markup', () => {
  const row = { name: '<b>Eve</b>', email: 'eve@example.com', category: 'privacy', subject: 'Hi "you" <img src=x>', message: '<script>alert(1)</script>\nline 2 & <a href="https://bad.example">click</a>', created_at: '2026-12-22T18:46:06Z' };
  const { html, text, subject } = contactEmail(row);
  assert.doesNotMatch(html, /<script|<img src=x|bad\.example">click<\/a>|<b>Eve/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;<br>line 2 &amp;/);
  assert.match(html, /finsage-email-logo\.png/);
  assert.match(html, /Privacy request or complaint/);
  assert.match(html, /within one month/);
  assert.match(html, /23 Dec 2026, 12:16/);
  assert.ok(text.includes(row.message) && subject.startsWith('[FinSage privacy]'));
  assert.doesNotMatch(contactEmail({ ...row, category: 'general' }).html, /within one month/);
});
