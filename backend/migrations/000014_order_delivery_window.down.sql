-- Undo 000014 (forgets every order's delivery option and chosen dates).
ALTER TABLE public.orders
    DROP CONSTRAINT orders_delivery_cod_dates_check,
    DROP CONSTRAINT orders_delivery_dates_check,
    DROP CONSTRAINT orders_delivery_option_check,
    DROP COLUMN delivery_date_to,
    DROP COLUMN delivery_date_from,
    DROP COLUMN delivery_option;
