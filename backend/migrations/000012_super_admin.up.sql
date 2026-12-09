-- Store owner role. 'super_admin' can do everything 'admin' can, plus manage
-- staff accounts, store settings and custom domains. Each store's oldest
-- active admin becomes its super admin, so no store is left without an owner.
UPDATE public.users u
SET role = 'super_admin'
WHERE u.id IN (
    SELECT DISTINCT ON (store_id) id
    FROM public.users
    WHERE role = 'admin' AND is_active
    ORDER BY store_id, id
)
AND NOT EXISTS (
    SELECT 1 FROM public.users o
    WHERE o.store_id = u.store_id AND o.role = 'super_admin' AND o.is_active
);

ALTER TABLE public.users
    ADD CONSTRAINT users_role_valid CHECK (role IN ('customer', 'admin', 'super_admin'));
