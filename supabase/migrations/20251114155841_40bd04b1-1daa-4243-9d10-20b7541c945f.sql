-- Employee Shifts Table
CREATE TABLE employee_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  clock_in TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  clock_out TIMESTAMP WITH TIME ZONE,
  break_minutes INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE employee_shifts ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own shifts"
  ON employee_shifts FOR SELECT
  USING (auth.uid() = employee_id);

CREATE POLICY "Users can insert their own shifts"
  ON employee_shifts FOR INSERT
  WITH CHECK (auth.uid() = employee_id);

CREATE POLICY "Users can update their own shifts"
  ON employee_shifts FOR UPDATE
  USING (auth.uid() = employee_id);

CREATE POLICY "Managers can view all shifts"
  ON employee_shifts FOR SELECT
  USING (has_role(auth.uid(), 'manager'));

CREATE POLICY "Managers can manage all shifts"
  ON employee_shifts FOR ALL
  USING (has_role(auth.uid(), 'manager'));

-- Restaurant Tables
CREATE TABLE restaurant_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number INTEGER NOT NULL UNIQUE,
  seats INTEGER NOT NULL DEFAULT 4,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'reserved', 'maintenance')),
  current_order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE restaurant_tables ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone authenticated can view tables"
  ON restaurant_tables FOR SELECT
  USING (true);

CREATE POLICY "Anyone authenticated can update tables"
  ON restaurant_tables FOR UPDATE
  USING (true);

CREATE POLICY "Managers can manage tables"
  ON restaurant_tables FOR ALL
  USING (has_role(auth.uid(), 'manager'));

-- Add table_id to orders
ALTER TABLE orders ADD COLUMN table_id UUID REFERENCES restaurant_tables(id) ON DELETE SET NULL;

-- Customer Loyalty Program
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  loyalty_points INTEGER DEFAULT 0,
  loyalty_tier TEXT DEFAULT 'bronze' CHECK (loyalty_tier IN ('bronze', 'silver', 'gold', 'platinum')),
  total_spent NUMERIC DEFAULT 0,
  visit_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone authenticated can view customers"
  ON customers FOR SELECT
  USING (true);

CREATE POLICY "Anyone authenticated can create customers"
  ON customers FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone authenticated can update customers"
  ON customers FOR UPDATE
  USING (true);

CREATE POLICY "Managers can manage customers"
  ON customers FOR ALL
  USING (has_role(auth.uid(), 'manager'));

-- Add customer_id to orders
ALTER TABLE orders ADD COLUMN customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;

-- Loyalty Transactions
CREATE TABLE loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  points_change INTEGER NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('earned', 'redeemed', 'adjusted')),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE loyalty_transactions ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone authenticated can view loyalty transactions"
  ON loyalty_transactions FOR SELECT
  USING (true);

CREATE POLICY "Anyone authenticated can create loyalty transactions"
  ON loyalty_transactions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Managers can manage loyalty transactions"
  ON loyalty_transactions FOR ALL
  USING (has_role(auth.uid(), 'manager'));

-- Create indexes for performance
CREATE INDEX idx_employee_shifts_employee ON employee_shifts(employee_id);
CREATE INDEX idx_employee_shifts_clock_in ON employee_shifts(clock_in);
CREATE INDEX idx_orders_table_id ON orders(table_id);
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_loyalty_transactions_customer ON loyalty_transactions(customer_id);

-- Insert sample tables
INSERT INTO restaurant_tables (table_number, seats, status) VALUES
  (1, 4, 'available'),
  (2, 4, 'available'),
  (3, 2, 'available'),
  (4, 6, 'available'),
  (5, 4, 'available'),
  (6, 2, 'available'),
  (7, 8, 'available'),
  (8, 4, 'available');
