-- Security & performance hardening.
-- 1) profiles: no more public read (emails were exposed to anyone); own row or admins only.
-- 2) RLS policies use (select auth.uid()) so it is evaluated once per query.
-- 3) "ALL" admin policies split per action to avoid duplicate SELECT policies.
-- 4) Lock down SECURITY DEFINER helpers that should not be public RPCs.
-- 5) Remove policies for the "media" bucket, which no longer exists.
-- 6) page-images bucket only accepts images.

-- profiles ------------------------------------------------------------------
DROP POLICY IF EXISTS "Permitir leitura pública dos perfis" ON public.profiles;
DROP POLICY IF EXISTS "Permitir inserção do próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "Permitir atualização do próprio perfil" ON public.profiles;
CREATE POLICY "Own profile or admin read" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Insert own profile" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

-- user_roles ----------------------------------------------------------------
DROP POLICY IF EXISTS "Own roles or admin read" ON public.user_roles;
DROP POLICY IF EXISTS "Full admins add roles" ON public.user_roles;
DROP POLICY IF EXISTS "Full admins update roles" ON public.user_roles;
DROP POLICY IF EXISTS "Full admins remove roles" ON public.user_roles;
CREATE POLICY "Own roles or admin read" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Full admins add roles" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.is_full_admin((select auth.uid())));
CREATE POLICY "Full admins update roles" ON public.user_roles FOR UPDATE TO authenticated
  USING (public.is_full_admin((select auth.uid()))) WITH CHECK (public.is_full_admin((select auth.uid())));
CREATE POLICY "Full admins remove roles" ON public.user_roles FOR DELETE TO authenticated
  USING (public.is_full_admin((select auth.uid())));

-- app_settings --------------------------------------------------------------
DROP POLICY IF EXISTS "Admins update settings" ON public.app_settings;
CREATE POLICY "Admins update settings" ON public.app_settings FOR UPDATE TO authenticated
  USING (public.has_role((select auth.uid()), 'admin')) WITH CHECK (public.has_role((select auth.uid()), 'admin'));

-- videos / announcements / custom_pages / system_pages ------------------------
-- (published content readable; admins read drafts and write)
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['videos', 'announcements', 'custom_pages', 'system_pages'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Users read videos" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users read announcements" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users read pages" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users read system pages" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "admins manage pages" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins manage system pages" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins insert videos" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins update videos" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins delete videos" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins insert announcements" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins update announcements" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins delete announcements" ON public.%I', t);

    EXECUTE format($p$CREATE POLICY "Users read %1$s" ON public.%1$I FOR SELECT TO authenticated
      USING (published OR public.has_role((select auth.uid()), 'admin'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Admins insert %1$s" ON public.%1$I FOR INSERT TO authenticated
      WITH CHECK (public.has_role((select auth.uid()), 'admin'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Admins update %1$s" ON public.%1$I FOR UPDATE TO authenticated
      USING (public.has_role((select auth.uid()), 'admin')) WITH CHECK (public.has_role((select auth.uid()), 'admin'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Admins delete %1$s" ON public.%1$I FOR DELETE TO authenticated
      USING (public.has_role((select auth.uid()), 'admin'))$p$, t);
  END LOOP;
END $$;

-- content_overrides / devotional_overrides (readable by everyone) -------------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['content_overrides', 'devotional_overrides'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Admins manage overrides" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins insert devotionals" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins update devotionals" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins delete devotionals" ON public.%I', t);

    EXECUTE format($p$CREATE POLICY "Admins insert %1$s" ON public.%1$I FOR INSERT TO authenticated
      WITH CHECK (public.has_role((select auth.uid()), 'admin'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Admins update %1$s" ON public.%1$I FOR UPDATE TO authenticated
      USING (public.has_role((select auth.uid()), 'admin')) WITH CHECK (public.has_role((select auth.uid()), 'admin'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Admins delete %1$s" ON public.%1$I FOR DELETE TO authenticated
      USING (public.has_role((select auth.uid()), 'admin'))$p$, t);
  END LOOP;
END $$;

-- storage ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins upload media" ON storage.objects;
DROP POLICY IF EXISTS "Admins update media" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete media" ON storage.objects;
DROP POLICY IF EXISTS "Leaders upload page images" ON storage.objects;
DROP POLICY IF EXISTS "Leaders manage page images" ON storage.objects;
CREATE POLICY "Leaders upload page images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'page-images' AND public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Leaders manage page images" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'page-images' AND public.has_role((select auth.uid()), 'admin'));

UPDATE storage.buckets
  SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
  WHERE id = 'page-images';

-- functions -------------------------------------------------------------------
-- Trigger-only function: nobody should call it as an RPC.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
-- Only used by signed-in users on /admin.
REVOKE EXECUTE ON FUNCTION public.admin_exists() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.claim_first_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_exists() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_first_admin() TO authenticated;
