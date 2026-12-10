-- Lock down parent profiles, children, and uniform orders with strict owner/staff RLS.
REVOKE ALL ON public.parent_profiles FROM PUBLIC, anon;
REVOKE ALL ON public.parent_children FROM PUBLIC, anon;
REVOKE ALL ON public.uniform_orders FROM PUBLIC, anon;
REVOKE ALL ON public.uniform_order_notes FROM PUBLIC, anon;

ALTER TABLE public.parent_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.parent_children ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_children FORCE ROW LEVEL SECURITY;
ALTER TABLE public.uniform_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uniform_orders FORCE ROW LEVEL SECURITY;
ALTER TABLE public.uniform_order_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uniform_order_notes FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Parents read own profile" ON public.parent_profiles;
CREATE POLICY "Parents read own profile; staff read all"
  ON public.parent_profiles
  FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (select public.has_any_role((select auth.uid()), ARRAY['super_admin','headteacher','bursar','teacher','director']::public.app_role[]))
  );

DROP POLICY IF EXISTS "Parents read own children" ON public.parent_children;
CREATE POLICY "Parents read own children; staff read all"
  ON public.parent_children
  FOR SELECT
  TO authenticated
  USING (
    parent_id = (select auth.uid())
    OR (select public.has_any_role((select auth.uid()), ARRAY['super_admin','headteacher','bursar','teacher','director']::public.app_role[]))
  );
