-- Add 'admin' role to the app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'admin';

-- Update the handle_new_user_role function to assign admin to first user
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count integer;
  admin_count integer;
BEGIN
  -- Count total users with roles
  SELECT COUNT(*) INTO user_count FROM user_roles;
  
  -- Count existing admins
  SELECT COUNT(*) INTO admin_count FROM user_roles WHERE role = 'admin';
  
  -- If this is the first user OR no admin exists, make them admin
  IF user_count = 0 OR admin_count = 0 THEN
    INSERT INTO user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    -- For new users, check if they have any roles
    -- If not, assign cashier by default
    INSERT INTO user_roles (user_id, role)
    SELECT NEW.id, 'cashier'
    WHERE NOT EXISTS (
      SELECT 1 FROM user_roles WHERE user_id = NEW.id
    )
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Helper function to promote a user to admin (can be called manually)
CREATE OR REPLACE FUNCTION public.promote_to_admin(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO user_roles (user_id, role)
  VALUES (_user_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;

-- Helper function to promote a user to manager
CREATE OR REPLACE FUNCTION public.promote_to_manager(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO user_roles (user_id, role)
  VALUES (_user_id, 'manager')
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;
