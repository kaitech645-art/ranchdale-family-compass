CREATE TABLE public.uniforms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, category text NOT NULL DEFAULT 'other', gender text NOT NULL DEFAULT 'Unisex', level text NOT NULL DEFAULT 'All levels', description text NOT NULL DEFAULT '', colour text NOT NULL DEFAULT '', material text NOT NULL DEFAULT '', sizes jsonb NOT NULL DEFAULT '[]'::jsonb, photos jsonb NOT NULL DEFAULT '[]'::jsonb, sample_photo text, is_sample boolean NOT NULL DEFAULT false, active boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT uniform_category CHECK (category IN ('shirt','skirt','trousers','jersey','tracksuit','PE kit','shoes','socks','bag','other')), CONSTRAINT uniform_gender CHECK (gender IN ('Boys','Girls','Unisex')), CONSTRAINT uniform_level CHECK (level IN ('Pre-Grade','Lower Primary','Upper Primary','All levels'))
);
GRANT SELECT ON public.uniforms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.uniforms TO authenticated;
GRANT ALL ON public.uniforms TO service_role;
ALTER TABLE public.uniforms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active uniforms public" ON public.uniforms FOR SELECT TO anon, authenticated USING (active);
CREATE POLICY "Staff manage uniforms" ON public.uniforms FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE TABLE public.uniform_shop_settings (
 id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1), whatsapp_number text NOT NULL DEFAULT '+260972235211', airtel_name text NOT NULL DEFAULT '', airtel_number text NOT NULL DEFAULT '', collection_info text NOT NULL DEFAULT '', size_guide text NOT NULL DEFAULT '', updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.uniform_shop_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.uniform_shop_settings TO authenticated;
GRANT ALL ON public.uniform_shop_settings TO service_role;
ALTER TABLE public.uniform_shop_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public shop information" ON public.uniform_shop_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff edit shop information" ON public.uniform_shop_settings FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE FUNCTION public.validate_uniform_sizes() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ DECLARE s jsonb; labels text[] := '{}'; BEGIN
 IF jsonb_typeof(NEW.sizes) <> 'array' OR jsonb_array_length(NEW.sizes) = 0 THEN RAISE EXCEPTION 'At least one size is required'; END IF;
 FOR s IN SELECT value FROM jsonb_array_elements(NEW.sizes) LOOP
 IF coalesce(s->>'label','') = '' OR (s->>'label') = ANY(labels) OR coalesce(s->>'status','') NOT IN ('In stock','Low stock','Out of stock') OR jsonb_typeof(s->'price') <> 'number' OR (s->>'price')::numeric < 0 THEN RAISE EXCEPTION 'Invalid size, price or stock status'; END IF;
 labels := array_append(labels, s->>'label'); END LOOP; NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER validate_uniform_sizes BEFORE INSERT OR UPDATE ON public.uniforms FOR EACH ROW EXECUTE FUNCTION public.validate_uniform_sizes();
CREATE POLICY "Staff read uniform photos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'uniform-photos' AND public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE POLICY "Active uniform photos public" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'uniform-photos' AND EXISTS (SELECT 1 FROM public.uniforms u WHERE u.active AND u.photos ? name));
CREATE POLICY "Staff upload uniform photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'uniform-photos' AND public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));
CREATE POLICY "Staff remove uniform photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'uniform-photos' AND public.has_any_role(auth.uid(), ARRAY['super_admin','headteacher','bursar','teacher']::public.app_role[]));