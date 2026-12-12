-- How the customer wants the order delivered, chosen at checkout:
--   standard          - the store's usual delivery, no dates chosen
--   cash_on_delivery  - the customer picks a range of days to receive it
--                       (delivery_date_from .. delivery_date_to, both included)
-- The range must start at least 4 days after the order date; the backend
-- checks that (it depends on the store's time zone). Admins can change the
-- range later under the same rule. Existing orders become "standard".
ALTER TABLE public.orders
    ADD COLUMN delivery_option text NOT NULL DEFAULT 'standard',
    ADD COLUMN delivery_date_from date,
    ADD COLUMN delivery_date_to date,
    ADD CONSTRAINT orders_delivery_option_check
        CHECK (delivery_option IN ('standard', 'cash_on_delivery')),
    ADD CONSTRAINT orders_delivery_dates_check
        CHECK ((delivery_date_from IS NULL) = (delivery_date_to IS NULL)
               AND (delivery_date_to IS NULL OR delivery_date_to >= delivery_date_from)),
    ADD CONSTRAINT orders_delivery_cod_dates_check
        CHECK (delivery_option <> 'cash_on_delivery' OR delivery_date_from IS NOT NULL);
