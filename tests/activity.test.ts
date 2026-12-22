import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { ACTIVITY_COLUMNS, activityText, categoryLabel, timeAgo } from '../src/lib/activity.ts';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const sources = (dir: string): string[] => readdirSync(new URL(dir, root)).flatMap((name) => {
  const path = `${dir}/${name}`;
  if (statSync(new URL(path, root)).isDirectory()) return sources(path);
  return /\.tsx?$/.test(name) && !path.includes('integrations/') ? [path] : [];
});

test('entries read as plain sentences, old ones included', () => {
  assert.equal(activityText('User logged in'), 'Logged in');
  assert.equal(activityText('Added goal: Trip'), 'Added goal: Trip');
  assert.equal(categoryLabel('authentication'), 'Sign-in and security');
  assert.equal(categoryLabel('something_new'), 'Other');
});

test('times use the right singular and plural', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  assert.equal(timeAgo('2026-12-22T11:59:40Z', now), 'Just now');
  assert.equal(timeAgo('2026-12-22T11:59:00Z', now), '1 minute ago');
  assert.equal(timeAgo('2026-12-22T10:00:00Z', now), '2 hours ago');
});

test('internal codes and metadata never reach the browser', () => {
  assert.doesNotMatch(ACTIVITY_COLUMNS, /action|metadata|\*/);
  assert.doesNotMatch(read('src/pages/History.tsx') + read('src/components/dashboard/DashboardActivity.tsx'), /activity\.(action|metadata)/);
  assert.match(read('supabase/migrations/20261222191000_hide_activity_internals.sql'), /GRANT SELECT \(id, user_id, description, category, created_at\)/);
});

test('the app reports only sign-in and account events, and never page views', () => {
  const allowed = [...read('supabase/migrations/20261222190000_record_real_activity.sql').matchAll(/WHEN '([a-z_]+)' THEN what := '/g)].map((match) => match[1]);
  assert.ok(allowed.includes('user_login') && !allowed.some((action) => action.endsWith('_viewed')));
  const sent = sources('src').flatMap((path) => [...read(path).matchAll(/(?:p_action: |logActivity\([^,]+, )'([a-z_]+)'/g)].map((match) => match[1]));
  assert.ok(sent.length >= 4);
  for (const action of sent) assert.ok(allowed.includes(action), `${action} would be ignored by the database`);
});

test('a day of changes in one area is one entry that lists them all', () => {
  const sql = read('supabase/migrations/20261222200000_daily_activity_entries.sql');
  assert.match(sql, /UNIQUE INDEX .* \(user_id, category, day\)/);
  assert.match(sql, /AT TIME ZONE 'Asia\/Kolkata'/);
  assert.match(ACTIVITY_COLUMNS, /details/);
  assert.match(sql, /GRANT SELECT \(details\)/);
});
