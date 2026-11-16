CREATE TABLE public.parent_profiles (
  user_id uuid PRIMARY KEY,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  whatsapp text NOT NULL DEFAULT '' CHECK (whatsapp = '' OR whatsapp ~ '^(\+?260|0)\d{9}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.parent_profiles TO authenticated;
GRANT ALL ON public.parent_profiles TO service_role;
ALTER TABLE public.parent_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents read own profile" ON public.parent_profiles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Parents create own profile" ON public.parent_profiles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Parents update own profile" ON public.parent_profiles FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER parent_profiles_touch BEFORE UPDATE ON public.parent_profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.parent_children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  level text NOT NULL DEFAULT '' CHECK (char_length(level) <= 80),
  gender text NOT NULL CHECK (gender IN ('Boy','Girl')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX parent_children_parent_idx ON public.parent_children(parent_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.parent_children TO authenticated;
GRANT ALL ON public.parent_children TO service_role;
ALTER TABLE public.parent_children ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents read own children" ON public.parent_children FOR SELECT TO authenticated USING (parent_id = auth.uid());
CREATE POLICY "Parents add own children" ON public.parent_children FOR INSERT TO authenticated WITH CHECK (parent_id = auth.uid());
CREATE POLICY "Parents update own children" ON public.parent_children FOR UPDATE TO authenticated USING (parent_id = auth.uid()) WITH CHECK (parent_id = auth.uid());
CREATE POLICY "Parents delete own children" ON public.parent_children FOR DELETE TO authenticated USING (parent_id = auth.uid());

CREATE SEQUENCE public.uniform_order_seq;
CREATE TABLE public.uniform_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  parent_id uuid NOT NULL,
  child_id uuid,
  parent_name text NOT NULL,
  parent_whatsapp text NOT NULL,
  child_name text NOT NULL,
  child_level text NOT NULL DEFAULT '',
  child_gender text NOT NULL DEFAULT '',
  items jsonb NOT NULL,
  total numeric(12,2) NOT NULL CHECK (total >= 0),
  status text NOT NULL DEFAULT 'Awaiting payment' CHECK (status IN ('Awaiting payment','Payment received','Ready for collection','Collected','Cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX uniform_orders_parent_idx ON public.uniform_orders(parent_id, created_at DESC);
GRANT SELECT ON public.uniform_orders TO authenticated;
GRANT UPDATE (status) ON public.uniform_orders TO authenticated;
GRANT ALL ON public.uniform_orders TO service_role;
ALTER TABLE public.uniform_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents read own orders" ON public.uniform_orders FOR SELECT TO authenticated USING (parent_id = auth.uid());
CREATE POLICY "Staff read all orders" ON public.uniform_orders FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE POLICY "Staff update order status" ON public.uniform_orders FOR UPDATE TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE TRIGGER uniform_orders_touch BEFORE UPDATE ON public.uniform_orders FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.uniform_order_notes (
  order_id uuid PRIMARY KEY REFERENCES public.uniform_orders(id) ON DELETE CASCADE,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 4000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.uniform_order_notes TO authenticated;
GRANT ALL ON public.uniform_order_notes TO service_role;
ALTER TABLE public.uniform_order_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read notes" ON public.uniform_order_notes FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE POLICY "Staff add notes" ON public.uniform_order_notes FOR INSERT TO authenticated WITH CHECK (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE POLICY "Staff edit notes" ON public.uniform_order_notes FOR UPDATE TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE TRIGGER uniform_order_notes_touch BEFORE UPDATE ON public.uniform_order_notes FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.place_uniform_order(_child_id uuid, _lines jsonb)
RETURNS TABLE(id uuid, order_number text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _p public.parent_profiles;
  _c public.parent_children;
  _line jsonb; _u public.uniforms; _size jsonb; _qty int;
  _items jsonb := '[]'::jsonb; _total numeric := 0;
  _num text; _id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Please sign in to place an order'; END IF;
  SELECT * INTO _p FROM public.parent_profiles WHERE user_id = _uid;
  IF _p.user_id IS NULL OR trim(_p.full_name) = '' OR _p.whatsapp = '' THEN RAISE EXCEPTION 'Add your name and WhatsApp number to your profile first'; END IF;
  SELECT * INTO _c FROM public.parent_children WHERE parent_children.id = _child_id AND parent_id = _uid;
  IF _c.id IS NULL THEN RAISE EXCEPTION 'Choose one of your saved children'; END IF;
  IF jsonb_typeof(_lines) <> 'array' OR jsonb_array_length(_lines) = 0 OR jsonb_array_length(_lines) > 40 THEN RAISE EXCEPTION 'Your bag is empty'; END IF;
  FOR _line IN SELECT * FROM jsonb_array_elements(_lines) LOOP
    _qty := (_line->>'quantity')::int;
    IF _qty IS NULL OR _qty < 1 OR _qty > 50 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
    SELECT * INTO _u FROM public.uniforms WHERE uniforms.id = (_line->>'id')::uuid AND active;
    IF _u.id IS NULL THEN RAISE EXCEPTION 'An item in your bag is no longer available'; END IF;
    SELECT s INTO _size FROM jsonb_array_elements(_u.sizes) s WHERE s->>'label' = _line->>'size';
    IF _size IS NULL OR _size->>'status' = 'Out of stock' THEN RAISE EXCEPTION '% size % is not available', _u.name, _line->>'size'; END IF;
    _items := _items || jsonb_build_object('id', _u.id, 'name', _u.name, 'size', _size->>'label', 'quantity', _qty, 'price', (_size->>'price')::numeric);
    _total := _total + _qty * (_size->>'price')::numeric;
  END LOOP;
  _num := 'RA-' || lpad(nextval('public.uniform_order_seq')::text, 4, '0');
  INSERT INTO public.uniform_orders(order_number, parent_id, child_id, parent_name, parent_whatsapp, child_name, child_level, child_gender, items, total)
  VALUES (_num, _uid, _c.id, _p.full_name, _p.whatsapp, _c.name, _c.level, _c.gender, _items, _total) RETURNING uniform_orders.id INTO _id;
  RETURN QUERY SELECT _id, _num;
END $$;

CREATE OR REPLACE FUNCTION public.cancel_uniform_order(_order_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.uniform_orders SET status = 'Cancelled' WHERE id = _order_id AND parent_id = auth.uid() AND status = 'Awaiting payment';
  IF NOT FOUND THEN RAISE EXCEPTION 'This order can no longer be cancelled'; END IF;
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.place_uniform_order(uuid, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.cancel_uniform_order(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_uniform_order(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_uniform_order(uuid) TO authenticated;
REVOKE ALL ON SEQUENCE public.uniform_order_seq FROM PUBLIC, anon, authenticated;