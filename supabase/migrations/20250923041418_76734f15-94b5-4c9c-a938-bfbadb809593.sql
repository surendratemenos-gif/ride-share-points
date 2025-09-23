-- Make the current user an admin
INSERT INTO public.user_roles (user_id, role)
VALUES ('68470f90-a421-4ce2-b017-bc3126e6e844', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;