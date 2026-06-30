-- Update the log_role_change function to handle system changes
CREATE OR REPLACE FUNCTION public.log_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO role_change_audit (user_id, target_user_id, role, action, changed_by)
    VALUES (NEW.user_id, NEW.user_id, NEW.role, 'assigned', COALESCE(auth.uid(), NEW.user_id));
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO role_change_audit (user_id, target_user_id, role, action, changed_by)
    VALUES (OLD.user_id, OLD.user_id, OLD.role, 'removed', COALESCE(auth.uid(), OLD.user_id));
  END IF;
  RETURN NULL;
END;
$$;
