-- Picture icons do not fit in 100 characters: they go back to the default icon.
ALTER TABLE public.categories DROP CONSTRAINT IF EXISTS categories_icon_length;
UPDATE public.categories SET icon = '' WHERE char_length(icon) > 100;
ALTER TABLE public.categories ALTER COLUMN icon TYPE character varying(100);
