-- Custom pages can be shown as a list of blocks or one day at a time (like Pecado, Aqui Não!).
ALTER TABLE public.custom_pages
  ADD COLUMN IF NOT EXISTS layout text NOT NULL DEFAULT 'list';
ALTER TABLE public.custom_pages
  DROP CONSTRAINT IF EXISTS custom_pages_layout_check;
ALTER TABLE public.custom_pages
  ADD CONSTRAINT custom_pages_layout_check CHECK (layout IN ('list', 'days'));
COMMENT ON COLUMN public.custom_pages.layout IS
  'list: blocks one after another; days: each video starts a day shown one at a time with progress.';
