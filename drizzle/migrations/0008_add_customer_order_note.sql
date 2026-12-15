ALTER TABLE public.orders ADD COLUMN customer_note text NOT NULL DEFAULT '';
GRANT SELECT (customer_note) ON public.orders TO authenticated;
COMMENT ON COLUMN public.orders.customer_note IS 'Optional customer note submitted with an order; visible only to administrators.';