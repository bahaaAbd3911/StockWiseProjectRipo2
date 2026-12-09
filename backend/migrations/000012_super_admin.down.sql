-- Undo 000012: super admins go back to plain admins.
ALTER TABLE public.users DROP CONSTRAINT users_role_valid;
UPDATE public.users SET role = 'admin' WHERE role = 'super_admin';
