DROP POLICY IF EXISTS settings_read ON public.platform_settings;
CREATE POLICY settings_public_read ON public.platform_settings
  FOR SELECT USING (key IN ('shipping'));