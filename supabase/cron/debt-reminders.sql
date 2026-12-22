-- Writes payment reminders at 08:00 IST (02:30 UTC) and clears old alerts and contact messages.
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('finsage-debt-reminders', '30 2 * * *', $$SELECT public.create_debt_reminders()$$);
