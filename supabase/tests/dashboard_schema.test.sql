CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

BEGIN;
SELECT extensions.plan(13);

SELECT extensions.ok(to_regclass('public.investments') IS NOT NULL, 'investments table exists');
SELECT extensions.ok(to_regclass('public.debts') IS NOT NULL, 'debts table exists');
SELECT extensions.ok(to_regclass('public.financial_goals') IS NOT NULL, 'financial_goals table exists');
SELECT extensions.ok(to_regclass('public.activity_history') IS NOT NULL, 'activity_history table exists');
SELECT extensions.ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.investments'::regclass), 'investments has row-level security enabled');
SELECT extensions.ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.debts'::regclass), 'debts has row-level security enabled');
SELECT extensions.ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.financial_goals'::regclass), 'financial_goals has row-level security enabled');
SELECT extensions.ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.activity_history'::regclass), 'activity_history has row-level security enabled');
SELECT extensions.ok(NOT has_table_privilege('anon', 'public.investments', 'SELECT'), 'anonymous users cannot read investments');
SELECT extensions.ok(NOT has_table_privilege('anon', 'public.activity_history', 'SELECT'), 'anonymous users cannot read activity history');
SELECT extensions.ok(has_table_privilege('authenticated', 'public.investments', 'SELECT'), 'authenticated users can read investments through RLS');
SELECT extensions.ok(has_table_privilege('authenticated', 'public.debts', 'UPDATE'), 'authenticated users can update debts through RLS');
SELECT extensions.ok(to_regprocedure('public.log_activity(uuid,text,text,text,jsonb)') IS NOT NULL, 'activity logging RPC exists');

SELECT * FROM extensions.finish();
ROLLBACK;
