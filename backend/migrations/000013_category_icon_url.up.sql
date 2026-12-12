-- A category's icon may now be a picture (an uploaded file's URL or a link
-- from the web) as well as a Font Awesome class, so it needs room for a URL.
ALTER TABLE public.categories ALTER COLUMN icon TYPE text;
ALTER TABLE public.categories
    ADD CONSTRAINT categories_icon_length CHECK (char_length(icon) <= 2048);
