-- Create trigger to automatically assign manager role to first user, cashier to others
CREATE OR REPLACE FUNCTION public.assign_default_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count integer;
BEGIN
  -- Count existing users with roles
  SELECT COUNT(*) INTO user_count FROM user_roles;
  
  -- If this is the first user, make them a manager
  IF user_count = 0 THEN
    INSERT INTO user_roles (user_id, role)
    VALUES (NEW.id, 'manager');
  ELSE
    -- Otherwise, make them a cashier by default
    INSERT INTO user_roles (user_id, role)
    VALUES (NEW.id, 'cashier');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on auth.users (using profiles as proxy since we can't directly trigger on auth.users)
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count integer;
BEGIN
  -- Count existing users with roles
  SELECT COUNT(*) INTO user_count FROM user_roles WHERE user_id != NEW.id;
  
  -- If this is the first user, make them a manager
  IF user_count = 0 THEN
    INSERT INTO user_roles (user_id, role)
    VALUES (NEW.id, 'manager')
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    -- Otherwise, make them a cashier by default
    INSERT INTO user_roles (user_id, role)
    VALUES (NEW.id, 'cashier')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS on_profile_created_assign_role ON profiles;

-- Create trigger on profiles table
CREATE TRIGGER on_profile_created_assign_role
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user_role();
