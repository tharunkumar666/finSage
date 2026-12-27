import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { confirmedUrl, linkProblem, resetUrl, signInMessage } from '../src/lib/authMessages.ts';
import { loadPage } from '../src/lib/loadPage.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const environment = (online = true, saved: Record<string, string> = {}, now = 1_000_000) => {
  let reloads = 0;
  return { saved, reloads: () => reloads, get: () => ({ online, now, reload: () => { reloads += 1; }, storage: { getItem: (key: string) => saved[key] ?? null, setItem: (key: string, value: string) => { saved[key] = value; } } }) };
};
const missing = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'));

test('a tab left open across a release reloads itself once, and never in a loop', async () => {
  const first = environment();
  const waiting = await Promise.race([loadPage(missing, first.get), new Promise((done) => setTimeout(() => done('still loading'), 20))]);
  assert.equal(waiting, 'still loading');
  assert.equal(first.reloads(), 1);
  const second = environment(true, first.saved, 1_005_000);
  await assert.rejects(loadPage(missing, second.get), /could not be loaded/);
  assert.equal(second.reloads(), 0);
});

test('without a connection the page says so instead of reloading', async () => {
  const offline = environment(false);
  await assert.rejects(loadPage(missing, offline.get), /Check your connection/);
  assert.equal(offline.reloads(), 0);
  assert.equal(await loadPage(async () => 'page', offline.get), 'page');
});

test('every page uses it, and a missing page file is a real 404', () => {
  assert.doesNotMatch(read('src/App.tsx'), /React\.lazy\(\(\) => import/);
  const { source } = JSON.parse(read('vercel.json')).rewrites[0];
  const rewritten = new RegExp(`^${source}$`);
  assert.ok(rewritten.test('/dashboard') && rewritten.test('/auth/login') && rewritten.test('/'));
  assert.ok(!rewritten.test('/assets/Dashboard-old.js'));
});

test('email links come back to the right page and failed ones explain themselves', () => {
  assert.equal(confirmedUrl('https://x.test'), 'https://x.test/auth/login?confirmed=1');
  assert.equal(resetUrl('https://x.test'), 'https://x.test/auth/reset-password');
  assert.match(linkProblem('#error=access_denied&error_code=otp_expired', 'confirm')!, /already used/);
  assert.match(linkProblem('#error=access_denied&error_code=otp_expired', 'reset')!, /new one/);
  assert.equal(linkProblem('#access_token=abc&type=signup', 'confirm'), null);
  assert.equal(linkProblem('', 'reset'), null);
  assert.match(signInMessage('Email not confirmed'), /Open the link we sent you/);
});
