-- Create audit_logs table for role changes
CREATE TABLE IF NOT EXISTS public.role_change_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL,
  role app_role NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('assigned', 'removed')),
  changed_by UUID NOT NULL REFERENCES auth.users(id),
  changed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  notes TEXT
);

-- Enable RLS
ALTER TABLE public.role_change_audit ENABLE ROW LEVEL SECURITY;

-- Create policy for admins to view audit logs
CREATE POLICY "Admins can view role change audit"
ON public.role_change_audit
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Create function to log role changes
CREATE OR REPLACE FUNCTION public.log_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO role_change_audit (user_id, target_user_id, role, action, changed_by)
    VALUES (NEW.user_id, NEW.user_id, NEW.role, 'assigned', auth.uid());
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO role_change_audit (user_id, target_user_id, role, action, changed_by)
    VALUES (OLD.user_id, OLD.user_id, OLD.role, 'removed', auth.uid());
  END IF;
  RETURN NULL;
END;
$$;

-- Create trigger for role changes
DROP TRIGGER IF EXISTS audit_role_changes ON public.user_roles;
CREATE TRIGGER audit_role_changes
AFTER INSERT OR DELETE ON public.user_roles
FOR EACH ROW
EXECUTE FUNCTION public.log_role_change();
