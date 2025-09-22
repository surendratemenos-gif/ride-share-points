-- SQL to create an admin user
-- Replace 'user_uuid_here' with the actual UUID of the user you want to make admin
-- You can find the user UUID in the Supabase Auth > Users section

-- Example: Make a user admin
INSERT INTO public.user_roles (user_id, role)
VALUES ('user_uuid_here', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- To check if a user is admin, use this query:
-- SELECT * FROM public.user_roles WHERE user_id = 'user_uuid_here' AND role = 'admin';

-- Instructions:
-- 1. Go to Supabase Dashboard > Authentication > Users
-- 2. Find the user you want to make admin and copy their UUID
-- 3. Replace 'user_uuid_here' with the actual UUID
-- 4. Run this SQL in the Supabase SQL Editor