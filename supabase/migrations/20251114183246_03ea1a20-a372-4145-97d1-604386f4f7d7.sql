-- Create 2FA secrets table
CREATE TABLE IF NOT EXISTS public.user_2fa_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  secret text NOT NULL,
  enabled boolean DEFAULT false,
  backup_codes text[],
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.user_2fa_secrets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own 2FA" ON user_2fa_secrets
  FOR ALL USING (auth.uid() = user_id);

-- Data retention policy - cleanup old audit logs (older than 90 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_audit_logs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM audit_logs 
  WHERE created_at < now() - interval '90 days';
END;
$$;

-- Data retention policy - cleanup old rate limits (older than 7 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limits()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM rate_limits 
  WHERE created_at < now() - interval '7 days';
END;
$$;

-- Data retention policy - archive old completed orders (older than 2 years)
CREATE TABLE IF NOT EXISTS public.archived_orders (
  LIKE orders INCLUDING ALL
);

ALTER TABLE public.archived_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers view archived orders" ON archived_orders
  FOR SELECT USING (has_role(auth.uid(), 'manager'));

CREATE OR REPLACE FUNCTION public.archive_old_orders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  archived_count integer;
BEGIN
  -- Move orders older than 2 years to archive
  WITH moved_orders AS (
    INSERT INTO archived_orders
    SELECT * FROM orders
    WHERE completed_at < now() - interval '2 years'
      AND status = 'completed'
    RETURNING id
  )
  SELECT COUNT(*) INTO archived_count FROM moved_orders;
  
  -- Delete archived orders from main table
  DELETE FROM orders
  WHERE completed_at < now() - interval '2 years'
    AND status = 'completed';
  
  RETURN archived_count;
END;
$$;

-- Function to run all cleanup tasks
CREATE OR REPLACE FUNCTION public.run_data_retention_cleanup()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  archived_orders_count integer;
  result jsonb;
BEGIN
  -- Run all cleanup functions
  PERFORM cleanup_old_audit_logs();
  PERFORM cleanup_old_rate_limits();
  archived_orders_count := archive_old_orders();
  
  result := jsonb_build_object(
    'audit_logs_cleaned', true,
    'rate_limits_cleaned', true,
    'orders_archived', archived_orders_count,
    'executed_at', now()
  );
  
  RETURN result;
END;
$$;

-- Create a log table for retention policy runs
CREATE TABLE IF NOT EXISTS public.data_retention_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_name text NOT NULL,
  records_affected integer,
  executed_at timestamp with time zone DEFAULT now(),
  executed_by uuid REFERENCES auth.users(id)
);

ALTER TABLE public.data_retention_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers view retention logs" ON data_retention_logs
  FOR SELECT USING (has_role(auth.uid(), 'manager'));
