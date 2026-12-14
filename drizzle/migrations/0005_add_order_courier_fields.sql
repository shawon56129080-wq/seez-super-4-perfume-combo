ALTER TABLE public.orders
  ADD COLUMN courier_consignment_id text,
  ADD COLUMN courier_tracking_code text,
  ADD COLUMN courier_status text,
  ADD COLUMN courier_sent_at timestamptz;

GRANT SELECT (courier_consignment_id, courier_tracking_code, courier_status, courier_sent_at) ON public.orders TO authenticated;