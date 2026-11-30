DROP POLICY "Staff read all orders" ON public.uniform_orders;
ALTER POLICY "Parents read own orders" ON public.uniform_orders USING (parent_id = (select auth.uid()) OR (select public.has_any_role((select auth.uid()), ARRAY['super_admin','headteacher','bursar','teacher','director']::public.app_role[])));
ALTER POLICY "Staff read notes" ON public.uniform_order_notes USING ((select public.has_any_role((select auth.uid()), ARRAY['super_admin','headteacher','bursar','teacher','director']::public.app_role[])));
CREATE POLICY "Director read inventory for reports" ON public.uniforms FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'director'::public.app_role)));
CREATE INDEX IF NOT EXISTS uniform_orders_created_at_id_idx ON public.uniform_orders (created_at, id);