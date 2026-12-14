REVOKE UPDATE ON public.orders FROM PUBLIC, anon, authenticated;
REVOKE UPDATE (id, customer_name, phone, address, quantity, total_taka, payment_method, status, created_at) ON public.orders FROM PUBLIC, anon, authenticated;
GRANT UPDATE (status) ON public.orders TO authenticated;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT _user_id = (SELECT auth.uid()) AND EXISTS (
   SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
 );
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

DELETE FROM public.admin_invites i USING auth.users u, public.user_roles r
WHERE lower(u.email) = i.email AND r.user_id = u.id AND r.role = 'admin';

CREATE OR REPLACE FUNCTION public.activate_admin()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE accepted_email text;
BEGIN
 DELETE FROM public.admin_invites i USING auth.users u
 WHERE u.id = (SELECT auth.uid()) AND u.email_confirmed_at IS NOT NULL AND lower(u.email) = i.email
 RETURNING i.email INTO accepted_email;
 IF accepted_email IS NOT NULL THEN
   INSERT INTO public.user_roles(user_id, role) VALUES ((SELECT auth.uid()), 'admin')
   ON CONFLICT (user_id, role) DO NOTHING;
 END IF;
 RETURN public.has_role((SELECT auth.uid()), 'admin');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.activate_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_admin() TO authenticated;

DROP POLICY "Anyone can read site settings" ON public.site_settings;
CREATE POLICY "Public active storefront settings" ON public.site_settings FOR SELECT TO anon USING (id IS TRUE);
CREATE POLICY "Read active storefront settings" ON public.site_settings FOR SELECT TO authenticated USING (id IS TRUE OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));