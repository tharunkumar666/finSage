import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { deviceName, isPhone } from '../src/lib/device.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('devices get plain names', () => {
  const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
  assert.equal(deviceName(chrome), 'Chrome on Windows');
  assert.equal(deviceName(`${chrome} Edg/159.0.0.0`), 'Edge on Windows');
  assert.equal(deviceName('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36'), 'Chrome on Android');
  assert.equal(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'), 'Safari on iPhone');
  assert.equal(deviceName(null), 'Unknown device');
  assert.equal(isPhone(chrome), false);
});

test('people can list and end only their own sessions, and IP addresses stay private', () => {
  const sql = read('supabase/migrations/20261222220000_signed_in_devices.sql');
  assert.match(sql, /WHERE s\.user_id = auth\.uid\(\)/);
  assert.match(sql, /DELETE FROM auth\.sessions s WHERE s\.id = p_session_id AND s\.user_id = auth\.uid\(\)/);
  assert.doesNotMatch(sql, /s\.ip\b/);
  assert.equal(sql.match(/FROM PUBLIC, anon;/g)?.length, 2);
});

test('sign-up asks for age and consent, and keeps a record of it', () => {
  const page = read('src/pages/auth/Register.tsx');
  assert.match(page, /18 or older/);
  assert.match(page, /storage outside India/);
  assert.match(page, /terms_version: TERMS_VERSION, terms_accepted_at/);
});

test('Privacy and Terms cover what Indian law asks an app like this to say', () => {
  const privacy = read('src/pages/Privacy.tsx');
  for (const topic of [/<GrievanceContact \/>/, /one month/, /Sydney, Australia/, /take back your consent/, /Data Protection Board of India/, /sensitive personal data/, /18 or over/]) assert.match(privacy, topic);
  const terms = read('src/pages/Terms.tsx');
  for (const topic of [/not registered with SEBI/, /laws of India/, /Consumer Protection Act, 2019/, /18 or older/, /SEBI-registered financial advisor/]) assert.match(terms, topic);
  assert.doesNotMatch(read('src/pages/Investments.tsx'), /AI recommendations/);
});

test('removing an investment or a debt asks first', () => {
  for (const page of ['Investments', 'DebtAdvisor', 'Goals']) assert.match(read(`src/pages/${page}.tsx`), /<ConfirmRemoveDialog/);
});

test('a contact address is published for complaints, and the licence is stated the same everywhere', () => {
  assert.match(read('src/lib/legal.ts'), /SUPPORT_EMAIL = '[^'@\s]+@[^'@\s]+\.[^'@\s]+'/);
  assert.match(read('LICENSE'), /Apache License\s+Version 2\.0/);
  assert.equal(JSON.parse(read('package.json')).license, 'Apache-2.0');
  assert.doesNotMatch(read('README.md'), /all rights reserved/i);
});

test('no goal is deleted without asking, and every Add button opens a form', () => {
  const goals = read('src/pages/Goals.tsx');
  assert.doesNotMatch(goals, /HoldToDelete/);
  assert.match(goals, /setRemoving\(goal\); setIsRemoveOpen\(true\)/);
  assert.match(read('src/components/investments/InvestmentHoldings.tsx'), /onClick=\{onAdd\}/);
  for (const page of ['Investments', 'DebtAdvisor']) assert.match(read(`src/pages/${page}.tsx`), /useOpenOnArrival\(setIsAddDialogOpen\)/);
});
