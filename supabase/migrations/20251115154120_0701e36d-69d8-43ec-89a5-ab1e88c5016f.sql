-- Create employee attendance table
CREATE TABLE IF NOT EXISTS employee_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
  clock_in TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  clock_out TIMESTAMP WITH TIME ZONE,
  total_hours NUMERIC,
  device_ip TEXT,
  photo_url TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE employee_attendance ENABLE ROW LEVEL SECURITY;

-- Employees can view their own attendance
CREATE POLICY "Employees view own attendance"
ON employee_attendance
FOR SELECT
USING (auth.uid() = employee_id);

-- Employees can insert their own attendance (clock in)
CREATE POLICY "Employees clock in"
ON employee_attendance
FOR INSERT
WITH CHECK (auth.uid() = employee_id);

-- Employees can update their own attendance (clock out)
CREATE POLICY "Employees clock out"
ON employee_attendance
FOR UPDATE
USING (auth.uid() = employee_id);

-- Managers can view all attendance
CREATE POLICY "Managers view all attendance"
ON employee_attendance
FOR SELECT
USING (has_role(auth.uid(), 'manager'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Managers can manage all attendance
CREATE POLICY "Managers manage attendance"
ON employee_attendance
FOR ALL
USING (has_role(auth.uid(), 'manager'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Create index for performance
CREATE INDEX idx_attendance_employee ON employee_attendance(employee_id);
CREATE INDEX idx_attendance_branch ON employee_attendance(branch_id);
CREATE INDEX idx_attendance_clock_in ON employee_attendance(clock_in);

-- Function to calculate total hours on clock out
CREATE OR REPLACE FUNCTION calculate_attendance_hours()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.clock_out IS NOT NULL AND NEW.clock_in IS NOT NULL THEN
    NEW.total_hours := EXTRACT(EPOCH FROM (NEW.clock_out - NEW.clock_in)) / 3600;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate hours
CREATE TRIGGER calculate_hours_trigger
BEFORE UPDATE ON employee_attendance
FOR EACH ROW
EXECUTE FUNCTION calculate_attendance_hours();
