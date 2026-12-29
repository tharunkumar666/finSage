-- Fixes from the edge-case review of the trades ledger (29 December 2026).

-- 1. Units are kept to 6 decimal places and at least 0.000001. Smaller amounts left "dust" holdings that
--    showed as 0 units but stayed open, and could make the app and the database disagree.
ALTER TABLE public.investment_trades DROP CONSTRAINT IF EXISTS investment_trades_units_precision;
ALTER TABLE public.investment_trades ADD CONSTRAINT investment_trades_units_precision
  CHECK (units >= 0.000001 AND units = round(units, 6));

-- 2. A sale with nothing held is always refused, an empty lot queue is a refusal rather than a silent pass,
--    and the buy price keeps 8 decimal places so units x buy price stays within paise of the real cost.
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
      IF t.units > held + eps OR held <= eps THEN
        RAISE EXCEPTION 'On % you held % units, so you cannot sell %.',
          to_char(t.trade_date, 'FMDD Mon YYYY'), trim_scale(held), trim_scale(t.units)
          USING ERRCODE = 'check_violation';
      END IF;
      need := t.units;
      WHILE need > eps LOOP
        -- Rounding emptied the lots before the sale was covered: it was bigger than what was held.
        IF lot_units[head] IS NULL THEN
          RAISE EXCEPTION 'On % you held % units, so you cannot sell %.',
            to_char(t.trade_date, 'FMDD Mon YYYY'), trim_scale(held), trim_scale(t.units)
            USING ERRCODE = 'check_violation';
        END IF;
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
      purchase_price = CASE WHEN total_units > eps THEN round(total_cost / total_units, 8) END,
      purchase_date = first_date
  WHERE id = p_investment;
  PERFORM set_config('finsage.trade_sync', was_syncing, true);
END $$;
REVOKE ALL ON FUNCTION public.sync_holding_from_trades(uuid) FROM PUBLIC, anon, authenticated;

-- 3. Daily values: someone who sold everything gets a row of 0 for the day, so a noon row from before the
--    sale does not stay as the day's figure.
CREATE OR REPLACE FUNCTION public.save_portfolio_snapshots()
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  written integer;
  day date := ((now() AT TIME ZONE 'Asia/Kolkata') - interval '1 hour')::date;
BEGIN
  INSERT INTO public.portfolio_daily_snapshots AS s (user_id, snapshot_date, value_inr, invested_inr, holdings, saved_at)
  SELECT i.user_id, day,
         round(coalesce(sum(i.shares * i.current_price) FILTER (WHERE i.shares > 0), 0), 2),
         round(coalesce(sum(i.shares * coalesce(i.purchase_price, i.current_price)) FILTER (WHERE i.shares > 0), 0), 2),
         count(*) FILTER (WHERE i.shares > 0), now()
  FROM public.investments i
  GROUP BY i.user_id
  ON CONFLICT (user_id, snapshot_date) DO UPDATE
    SET value_inr = excluded.value_inr, invested_inr = excluded.invested_inr,
        holdings = excluded.holdings, saved_at = excluded.saved_at;
  GET DIAGNOSTICS written = ROW_COUNT;
  -- Someone who removed every holding since the noon run keeps no stale row for the day.
  DELETE FROM public.portfolio_daily_snapshots s
  WHERE s.snapshot_date = day AND NOT EXISTS (SELECT 1 FROM public.investments i WHERE i.user_id = s.user_id);
  RETURN written;
END $$;
REVOKE ALL ON FUNCTION public.save_portfolio_snapshots() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_portfolio_snapshots() TO service_role;
