CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _roles app_role[])
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select _user_id = auth.uid() and exists (select 1 from public.user_roles where user_id = _user_id and role = any(_roles))
$function$;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select _user_id = auth.uid() and exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$function$;
CREATE OR REPLACE FUNCTION public.is_class_teacher(_user_id uuid, _class_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select _user_id = auth.uid() and exists (
    select 1 from public.classes c join public.staff s on s.id = c.class_teacher_id
    where c.id = _class_id and s.user_id = _user_id
  )
$function$;
REVOKE EXECUTE ON FUNCTION public.has_any_role(uuid, app_role[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_class_teacher(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_any_role(uuid, app_role[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_class_teacher(uuid, uuid) TO authenticated, service_role;
DROP POLICY IF EXISTS "Public shop information" ON public.uniform_shop_settings;
CREATE POLICY "Public shop information" ON public.uniform_shop_settings FOR SELECT TO anon, authenticated USING (id = 1);