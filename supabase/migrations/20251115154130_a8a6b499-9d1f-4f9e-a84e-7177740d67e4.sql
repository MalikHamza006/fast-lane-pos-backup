-- Fix search_path for the calculate_attendance_hours function
DROP FUNCTION IF EXISTS calculate_attendance_hours() CASCADE;

CREATE OR REPLACE FUNCTION calculate_attendance_hours()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.clock_out IS NOT NULL AND NEW.clock_in IS NOT NULL THEN
    NEW.total_hours := EXTRACT(EPOCH FROM (NEW.clock_out - NEW.clock_in)) / 3600;
  END IF;
  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER calculate_hours_trigger
BEFORE UPDATE ON employee_attendance
FOR EACH ROW
EXECUTE FUNCTION calculate_attendance_hours();
