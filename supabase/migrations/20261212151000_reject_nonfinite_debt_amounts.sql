-- Keep existing rows available for correction while rejecting non-finite
-- balances and minimum payments on future inserts and updates.
ALTER TABLE public.debts
  ADD CONSTRAINT debts_balance_finite CHECK (balance < 'Infinity'::numeric) NOT VALID;

ALTER TABLE public.debts
  ADD CONSTRAINT debts_minimum_payment_finite
  CHECK (minimum_payment IS NULL OR minimum_payment < 'Infinity'::numeric) NOT VALID;
