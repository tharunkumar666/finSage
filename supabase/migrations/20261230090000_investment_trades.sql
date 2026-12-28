-- Buy and sell records for each holding. The holding row stays the summary every screen and job
-- already reads: its units, buy price and buy date are worked out again from the trades whenever
-- one is added, changed or removed, using first in, first out (the oldest units are sold first).

-- 1. A holding can now be fully sold. It is kept, with 0 units, so its sales and profit stay on record.
ALTER TABLE public.investments DROP CONSTRAINT IF EXISTS investments_shares_check;
ALTER TABLE public.investments ADD CONSTRAINT investments_shares_check CHECK (shares >= 0);
-- Lets a trade name its holding and its owner together, so a trade can only point at the owner's own holding.
ALTER TABLE public.investments DROP CONSTRAINT IF EXISTS investments_id_user_id_key;
ALTER TABLE public.investments ADD CONSTRAINT investments_id_user_id_key UNIQUE (id, user_id);

-- 2. The trades.
CREATE TABLE IF NOT EXISTS public.investment_trades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  investment_id uuid NOT NULL,
  side text NOT NULL CHECK (side IN ('buy', 'sell')),
  trade_date date NOT NULL CHECK (trade_date >= DATE '1950-01-01'),
  units numeric NOT NULL CHECK (units > 0),
  price numeric NOT NULL CHECK (price > 0),
  charges numeric NOT NULL DEFAULT 0 CHECK (charges >= 0),
  note text CHECK (note IS NULL OR char_length(note) <= 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (investment_id, user_id) REFERENCES public.investments (id, user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS investment_trades_investment_idx ON public.investment_trades (investment_id, trade_date);
CREATE INDEX IF NOT EXISTS investment_trades_user_idx ON public.investment_trades (user_id);

ALTER TABLE public.investment_trades ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.investment_trades FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.investment_trades TO authenticated;
GRANT UPDATE (side, trade_date, units, price, charges, note) ON public.investment_trades TO authenticated;
GRANT ALL ON public.investment_trades TO service_role;

DROP POLICY IF EXISTS "People read their own trades" ON public.investment_trades;
CREATE POLICY "People read their own trades" ON public.investment_trades
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "People add their own trades" ON public.investment_trades;
CREATE POLICY "People add their own trades" ON public.investment_trades
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "People change their own trades" ON public.investment_trades;
CREATE POLICY "People change their own trades" ON public.investment_trades
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "People remove their own trades" ON public.investment_trades;
CREATE POLICY "People remove their own trades" ON public.investment_trades
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- 3. Works out a holding's units, buy price and buy date from its trades.
--    Same rules as src/lib/ledger.ts: by date, buys before sells on the same day, then as entered.
--    Refuses a sale bigger than what was held on its date, and refuses leaving a holding with no trades.
CREATE OR REPLACE FUNCTION public.sync_holding_from_trades(p_investment uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  eps constant numeric := 0.0000001;
  t record;
  lot_units numeric[] := '{}';
  lot_cost numeric[] := '{}';
  lot_date date[] := '{}';
  head int := 1;
  held numeric := 0;
  need numeric;
  take numeric;
  total_units numeric := 0;
  total_cost numeric := 0;
  first_date date;
  trades int := 0;
  was_syncing text := coalesce(current_setting('finsage.trade_sync', true), 'off');
BEGIN
  -- One change at a time per holding. A holding already removed (with its account, or by the person) needs nothing.
  PERFORM 1 FROM public.investments WHERE id = p_investment FOR NO KEY UPDATE;
  IF NOT FOUND THEN RETURN; END IF;

  FOR t IN
    SELECT side, units, price, charges, trade_date FROM public.investment_trades
    WHERE investment_id = p_investment
    ORDER BY trade_date, (side = 'sell'), created_at, id
  LOOP
    trades := trades + 1;
    IF t.side = 'buy' THEN
      lot_units := lot_units || t.units;
      lot_cost := lot_cost || ((t.units * t.price + t.charges) / t.units);
      lot_date := lot_date || t.trade_date;
      held := held + t.units;
    ELSE
      IF t.units > held + eps THEN
        RAISE EXCEPTION 'On % you held % units, so you cannot sell %.',
          to_char(t.trade_date, 'FMDD Mon YYYY'), trim_scale(held), trim_scale(t.units)
          USING ERRCODE = 'check_violation';
      END IF;
      need := t.units;
      WHILE need > eps LOOP
        take := least(need, lot_units[head]);
        lot_units[head] := lot_units[head] - take;
        need := need - take;
        IF lot_units[head] <= eps THEN head := head + 1; END IF;
      END LOOP;
      held := held - t.units;
    END IF;
  END LOOP;

  IF trades = 0 THEN
    RAISE EXCEPTION 'A holding needs at least one buy. To take it off your list, remove the investment instead.'
      USING ERRCODE = 'check_violation';
  END IF;

  FOR i IN head .. coalesce(array_length(lot_units, 1), 0) LOOP
    IF lot_units[i] > eps THEN
      total_units := total_units + lot_units[i];
      total_cost := total_cost + lot_units[i] * lot_cost[i];
      first_date := coalesce(first_date, lot_date[i]);
    END IF;
  END LOOP;

  PERFORM set_config('finsage.trade_sync', 'on', true);
  UPDATE public.investments
  SET shares = CASE WHEN total_units > eps THEN total_units ELSE 0 END,
      purchase_price = CASE WHEN total_units > eps THEN round(total_cost / total_units, 4) END,
      purchase_date = first_date
  WHERE id = p_investment;
  PERFORM set_config('finsage.trade_sync', was_syncing, true);
END $$;
REVOKE ALL ON FUNCTION public.sync_holding_from_trades(uuid) FROM PUBLIC, anon, authenticated;

-- 4. Checks on each trade before it is saved.
CREATE OR REPLACE FUNCTION public.check_investment_trade()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.investment_id IS DISTINCT FROM OLD.investment_id OR NEW.user_id IS DISTINCT FROM OLD.user_id) THEN
    RAISE EXCEPTION 'A trade cannot move to another holding.' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.trade_date > (now() AT TIME ZONE 'Asia/Kolkata')::date THEN
    RAISE EXCEPTION 'A trade cannot be dated in the future.' USING ERRCODE = 'check_violation';
  END IF;
  NEW.note := nullif(btrim(NEW.note), '');
  IF TG_OP = 'UPDATE' THEN NEW.updated_at := now(); END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.check_investment_trade() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.investment_trade_changed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.sync_holding_from_trades(CASE WHEN TG_OP = 'DELETE' THEN OLD.investment_id ELSE NEW.investment_id END);
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.investment_trade_changed() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS check_investment_trade ON public.investment_trades;
CREATE TRIGGER check_investment_trade BEFORE INSERT OR UPDATE ON public.investment_trades
  FOR EACH ROW EXECUTE FUNCTION public.check_investment_trade();
DROP TRIGGER IF EXISTS sync_holding ON public.investment_trades;
CREATE TRIGGER sync_holding AFTER INSERT OR UPDATE OR DELETE ON public.investment_trades
  FOR EACH ROW EXECUTE FUNCTION public.investment_trade_changed();

-- 5. A new holding saves its first buy at the same moment, from the units and buy price it was added with.
CREATE OR REPLACE FUNCTION public.save_first_buy()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  was_syncing text := coalesce(current_setting('finsage.trade_sync', true), 'off');
BEGIN
  PERFORM set_config('finsage.trade_sync', 'on', true);
  INSERT INTO public.investment_trades (user_id, investment_id, side, trade_date, units, price)
  VALUES (NEW.user_id, NEW.id, 'buy',
          least(coalesce(NEW.purchase_date, (NEW.created_at AT TIME ZONE 'Asia/Kolkata')::date), (now() AT TIME ZONE 'Asia/Kolkata')::date),
          NEW.shares, coalesce(NEW.purchase_price, NEW.current_price));
  PERFORM set_config('finsage.trade_sync', was_syncing, true);
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.save_first_buy() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS save_first_buy ON public.investments;
CREATE TRIGGER save_first_buy AFTER INSERT ON public.investments
  FOR EACH ROW EXECUTE FUNCTION public.save_first_buy();

-- 6. Units, buy price and buy date now change only through trades. Saving the same values again is fine,
--    so an edit of the name or price from an older open tab still works.
CREATE OR REPLACE FUNCTION public.guard_holding_units()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF coalesce(current_setting('finsage.trade_sync', true), 'off') <> 'on'
     AND (NEW.shares, NEW.purchase_price, NEW.purchase_date) IS DISTINCT FROM (OLD.shares, OLD.purchase_price, OLD.purchase_date) THEN
    RAISE EXCEPTION 'Units and buy price now change through Buy more and Sell. Refresh the page to see them.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_holding_units() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_holding_units ON public.investments;
CREATE TRIGGER guard_holding_units BEFORE UPDATE OF shares, purchase_price, purchase_date ON public.investments
  FOR EACH ROW EXECUTE FUNCTION public.guard_holding_units();

-- 7. History: trades get their own lines, and the follow-on changes above are not listed twice.
CREATE OR REPLACE FUNCTION public.record_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  -- Changes to these alone are not something the person did.
  ignored constant text[] := ARRAY['updated_at', 'theme'];
  max_details constant int := 50;
  was jsonb := CASE WHEN TG_OP = 'INSERT' THEN '{}'::jsonb ELSE to_jsonb(OLD) - ignored END;
  is_now jsonb := CASE WHEN TG_OP = 'DELETE' THEN '{}'::jsonb ELSE to_jsonb(NEW) - ignored END;
  item jsonb := CASE WHEN TG_OP = 'DELETE' THEN was ELSE is_now END;
  owner uuid := (item ->> 'user_id')::uuid;
  label text := COALESCE(left(item ->> 'name', 100), '');
  verb text := CASE TG_OP WHEN 'INSERT' THEN 'Added' WHEN 'DELETE' THEN 'Removed' ELSE 'Updated' END;
  today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
  kind text;
  title text;      -- shown when this is the day's only change
  day_title text;  -- shown once there are several
  detail text;
  entry_id uuid;
  list text[];
BEGIN
  -- Only the signed-in owner's own changes: scheduled price updates and account clean-up are not theirs.
  IF auth.uid() IS DISTINCT FROM owner OR was = is_now THEN
    RETURN NULL;
  END IF;
  -- Units and buy price kept in step with trades, and the first buy saved with a new holding,
  -- are part of a change already recorded.
  IF current_setting('finsage.trade_sync', true) = 'on' THEN
    RETURN NULL;
  END IF;

  CASE TG_TABLE_NAME
    WHEN 'investments' THEN
      kind := 'investment'; day_title := 'Investments updated';
      title := 'Investment ' || lower(verb); detail := verb || ' ' || label;
    WHEN 'investment_trades' THEN
      SELECT left(i.name, 100) INTO label FROM public.investments i WHERE i.id = (item ->> 'investment_id')::uuid;
      -- Trades removed along with their holding are covered by "Removed <holding>".
      IF label IS NULL THEN RETURN NULL; END IF;
      kind := 'investment'; day_title := 'Investments updated';
      IF TG_OP = 'INSERT' AND item ->> 'side' = 'buy' THEN
        title := 'Investment bought'; detail := 'Bought ' || trim_scale((item ->> 'units')::numeric) || ' of ' || label;
      ELSIF TG_OP = 'INSERT' THEN
        title := 'Investment sold'; detail := 'Sold ' || trim_scale((item ->> 'units')::numeric) || ' of ' || label;
      ELSIF TG_OP = 'UPDATE' THEN
        title := 'Trade changed'; detail := 'Changed a trade in ' || label;
      ELSE
        title := 'Trade removed'; detail := 'Removed a trade from ' || label;
      END IF;
    WHEN 'investment_plans' THEN
      kind := 'investment'; day_title := 'Investments updated';
      title := 'Investment plan ' || CASE TG_OP WHEN 'INSERT' THEN 'saved' ELSE lower(verb) END;
      detail := CASE TG_OP WHEN 'INSERT' THEN 'Saved' ELSE verb END || ' an investment plan';
    WHEN 'debts' THEN
      kind := 'debt'; day_title := 'Debts updated';
      title := 'Debt ' || lower(verb); detail := verb || ' ' || label;
    WHEN 'debt_plans' THEN
      kind := 'debt'; day_title := 'Debts updated';
      title := 'Payoff plan saved'; detail := 'Saved payoff plan';
    WHEN 'financial_goals' THEN
      kind := 'goals'; day_title := 'Goals updated';
      title := 'Goal ' || CASE TG_OP WHEN 'INSERT' THEN 'saved' ELSE lower(verb) END; detail := verb || ' ' || label;
      IF TG_OP = 'UPDATE' AND (was - 'current_amount') = (is_now - 'current_amount')
        AND (is_now ->> 'current_amount')::numeric > COALESCE((was ->> 'current_amount')::numeric, 0) THEN
        IF (is_now ->> 'current_amount')::numeric >= (is_now ->> 'target_amount')::numeric THEN
          title := 'Goal reached'; detail := 'Reached ' || label;
        ELSE
          title := 'Savings added'; detail := 'Added savings to ' || label;
        END IF;
      END IF;
    WHEN 'profiles' THEN
      kind := 'profile'; day_title := 'Profile updated'; title := day_title;
      detail := CASE WHEN (was - 'risk_profile') = (is_now - 'risk_profile') THEN 'Updated risk profile' ELSE 'Updated personal details' END;
    WHEN 'emergency_contacts' THEN
      kind := 'profile'; day_title := 'Profile updated'; title := 'Emergency contact ' || lower(verb);
      detail := verb || ' an emergency contact';
    WHEN 'user_preferences' THEN
      kind := 'settings'; day_title := 'Settings updated'; title := day_title; detail := 'Updated preferences';
    WHEN 'notification_preferences' THEN
      kind := 'settings'; day_title := 'Settings updated'; title := day_title; detail := 'Updated notifications';
    WHEN 'bank_accounts' THEN
      kind := 'account'; day_title := 'Bank accounts updated'; title := 'Bank account ' || lower(verb);
      detail := verb || ' a bank account';
    ELSE RETURN NULL;
  END CASE;

  -- Two changes at the same moment take turns, so neither is lost.
  PERFORM pg_advisory_xact_lock(hashtextextended('activity:' || owner::text, 0));
  SELECT h.id, h.details INTO entry_id, list
  FROM public.activity_history h WHERE h.user_id = owner AND h.category = kind AND h.day = today;

  -- A repeat of the same change moves to the end instead of being listed twice.
  list := array_remove(COALESCE(list, '{}'), detail) || detail;
  list := list[greatest(1, cardinality(list) - max_details + 1):];

  IF entry_id IS NULL THEN
    INSERT INTO public.activity_history (user_id, action, description, category, day, details)
    VALUES (owner, 'daily_' || kind, title, kind, today, list);
  ELSE
    UPDATE public.activity_history
    SET details = list, description = CASE WHEN cardinality(list) > 1 THEN day_title ELSE title END, created_at = now()
    WHERE id = entry_id;
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- History must never stop someone saving their data.
  RAISE WARNING 'activity not recorded for %: %', TG_TABLE_NAME, SQLERRM;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.record_activity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS record_activity ON public.investment_trades;
CREATE TRIGGER record_activity AFTER INSERT OR UPDATE OR DELETE ON public.investment_trades
  FOR EACH ROW EXECUTE FUNCTION public.record_activity();

-- 8. Daily values count only what is still held.
CREATE OR REPLACE FUNCTION public.save_portfolio_snapshots()
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  written integer;
  day date := ((now() AT TIME ZONE 'Asia/Kolkata') - interval '1 hour')::date;
BEGIN
  INSERT INTO public.portfolio_daily_snapshots AS s (user_id, snapshot_date, value_inr, invested_inr, holdings, saved_at)
  SELECT i.user_id, day,
         round(sum(i.shares * i.current_price), 2),
         round(sum(i.shares * coalesce(i.purchase_price, i.current_price)), 2),
         count(*), now()
  FROM public.investments i
  WHERE i.shares > 0
  GROUP BY i.user_id
  ON CONFLICT (user_id, snapshot_date) DO UPDATE
    SET value_inr = excluded.value_inr, invested_inr = excluded.invested_inr,
        holdings = excluded.holdings, saved_at = excluded.saved_at;
  GET DIAGNOSTICS written = ROW_COUNT;
  RETURN written;
END $$;
REVOKE ALL ON FUNCTION public.save_portfolio_snapshots() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_portfolio_snapshots() TO service_role;

-- 9. Price alerts skip holdings that were sold in full.
CREATE OR REPLACE FUNCTION public.alert_on_price_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  base numeric := COALESCE(NULLIF(NEW.alert_base_price, 0), NULLIF(OLD.current_price, 0));
BEGIN
  -- The owner typed this price or chose another investment: start counting from here, without an alert.
  IF auth.uid() IS NOT NULL OR NEW.symbol IS DISTINCT FROM OLD.symbol THEN
    NEW.alert_base_price := NEW.current_price;
    RETURN NEW;
  END IF;
  -- Sold in full: nothing is held, so no alert. Counting starts again from today's price if it is bought back.
  IF NEW.shares = 0 THEN
    NEW.alert_base_price := NEW.current_price;
    RETURN NEW;
  END IF;
  IF base IS NULL OR NEW.current_price IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.alert_base_price := base;
  IF abs(NEW.current_price / base - 1) >= 0.05 THEN
    IF COALESCE((SELECT p.investment_changes FROM public.notification_preferences p WHERE p.user_id = NEW.user_id), true) THEN
      INSERT INTO public.alerts (user_id, kind, item, data)
      VALUES (NEW.user_id, 'price', left(NEW.name, 100), jsonb_build_object('from', base, 'to', NEW.current_price));
    END IF;
    NEW.alert_base_price := NEW.current_price;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- An alert must never stop a price being saved.
  RAISE WARNING 'price alert not recorded: %', SQLERRM;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.alert_on_price_change() FROM PUBLIC, anon, authenticated;

-- 10. Every holding already saved gets its first buy from the numbers it has now. Nothing on screen changes:
--    the check below stops the whole migration if any holding's units or buy price would move.
DO $$
DECLARE
  moved int;
BEGIN
  CREATE TEMP TABLE holdings_before ON COMMIT DROP AS
    SELECT id, shares, coalesce(purchase_price, current_price) AS buy_price FROM public.investments;

  PERFORM set_config('finsage.trade_sync', 'on', true);
  INSERT INTO public.investment_trades (user_id, investment_id, side, trade_date, units, price, created_at)
  SELECT i.user_id, i.id, 'buy',
         least(coalesce(i.purchase_date, (i.created_at AT TIME ZONE 'Asia/Kolkata')::date), (now() AT TIME ZONE 'Asia/Kolkata')::date),
         i.shares, coalesce(i.purchase_price, i.current_price), i.created_at
  FROM public.investments i
  WHERE NOT EXISTS (SELECT 1 FROM public.investment_trades t WHERE t.investment_id = i.id);
  PERFORM set_config('finsage.trade_sync', 'off', true);

  SELECT count(*) INTO moved
  FROM public.investments i JOIN holdings_before b USING (id)
  WHERE i.shares <> b.shares OR i.purchase_price IS DISTINCT FROM round(b.buy_price, 4);
  IF moved > 0 THEN
    RAISE EXCEPTION 'First buys would change % holding(s). Nothing was saved.', moved;
  END IF;
END $$;
