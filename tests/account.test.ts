import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const migrations = readdirSync(new URL('supabase/migrations/', root)).sort().map((file) => read(`supabase/migrations/${file}`)).join('\n');

test('deleting an account checks the password and only ever deletes the signed-in person', () => {
  const code = read('supabase/functions/delete-account/index.ts');
  const order = ['authenticateRequest(req)', "checkRateLimit(supabaseClient, user.id, 'delete-account')", 'signInWithPassword', 'deleteUser(user.id)'].map((step) => code.indexOf(step));
  assert.ok(order.every((position) => position > 0));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(code.match(/deleteUser\(/g)?.length, 1);
  assert.match(code, /z\.object\(\{ password: [^}]*\}\)\.strict\(\)/);
});

test('every table a person can write to is emptied with their account', () => {
  const tables = new Set([...migrations.matchAll(/CREATE TABLE IF NOT EXISTS public\.(\w+) \(([\s\S]*?)\n\);/g)]
    .filter((match) => /\buser_id\b/.test(match[2])).map((match) => match[1]));
  assert.ok(tables.has('debt_plans') && tables.has('investments'));
  for (const table of tables) {
    if (table === 'rate_limits') continue; // usage counters: removed by the function
    const definitions = [...migrations.matchAll(new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table} \\(([\\s\\S]*?)\\n\\);`, 'g'))].map((match) => match[1]).join('\n');
    assert.match(definitions, /user_id[^\n]*REFERENCES auth\.users\s*\(id\) ON DELETE CASCADE/i, `${table} would keep data after deletion`);
  }
  assert.match(read('supabase/functions/delete-account/index.ts'), /from\('rate_limits'\)\.delete\(\)\.eq\('user_id', user\.id\)/);
});

test('new and unset profiles default to India and rupees', () => {
  for (const page of ['Settings', 'Profile', 'ProfileCompletion']) {
    const code = read(`src/pages/${page}.tsx`);
    assert.doesNotMatch(code, /(\|\||: ) ?'(USD|United States)'/, page);
    assert.match(code, /'INR'/, page);
  }
  assert.match(migrations, /ALTER COLUMN currency SET DEFAULT 'INR'/);
});

test('the risk quiz is complete only after the result is saved', () => {
  const code = read('src/pages/RiskQuiz.tsx');
  assert.equal(code.match(/setIsCompleted\(true\)/g)?.length, 1);
  assert.ok(code.indexOf('if (error) throw error;\n      setSaveFailed(false);\n      setIsCompleted(true)'.replace(/\n/g, code.includes('\r\n') ? '\r\n' : '\n')) > 0);
});

test('Privacy and Terms show a fixed date', () => {
  assert.match(read('src/lib/legal.ts'), /LAST_UPDATED = '\d+ \w+ \d{4}'/);
  for (const page of ['Privacy', 'Terms']) {
    assert.match(read(`src/pages/${page}.tsx`), /Last updated: \{LAST_UPDATED\}/);
    assert.doesNotMatch(read(`src/pages/${page}.tsx`), /new Date\(/);
  }
});
