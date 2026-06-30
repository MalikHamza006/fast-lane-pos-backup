-- Create suppliers table
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_name TEXT,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create purchase_orders table
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL UNIQUE,
  branch_id UUID REFERENCES public.branches(id),
  status TEXT DEFAULT 'pending',
  order_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expected_delivery TIMESTAMP WITH TIME ZONE,
  total_amount NUMERIC DEFAULT 0,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create purchase_order_items table
CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  inventory_component_id UUID REFERENCES public.inventory_components(id),
  quantity NUMERIC NOT NULL,
  unit_price NUMERIC NOT NULL,
  subtotal NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create shift_schedules table
CREATE TABLE IF NOT EXISTS public.shift_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.branches(id),
  shift_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  role TEXT,
  notes TEXT,
  status TEXT DEFAULT 'scheduled',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add loyalty automation trigger function
CREATE OR REPLACE FUNCTION public.process_loyalty_rewards()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') AND NEW.customer_id IS NOT NULL THEN
    -- Award points (1 point per currency unit spent)
    UPDATE customers
    SET 
      loyalty_points = loyalty_points + FLOOR(NEW.total_amount),
      total_spent = total_spent + NEW.total_amount,
      visit_count = visit_count + 1
    WHERE id = NEW.customer_id;
    
    -- Record loyalty transaction
    INSERT INTO loyalty_transactions (
      customer_id,
      order_id,
      points_change,
      transaction_type,
      description
    ) VALUES (
      NEW.customer_id,
      NEW.id,
      FLOOR(NEW.total_amount),
      'earned',
      'Points earned from order #' || NEW.order_number
    );
    
    -- Update loyalty tier
    UPDATE customers
    SET loyalty_tier = 
      CASE
        WHEN total_spent >= 10000 THEN 'platinum'
        WHEN total_spent >= 5000 THEN 'gold'
        WHEN total_spent >= 2000 THEN 'silver'
        ELSE 'bronze'
      END
    WHERE id = NEW.customer_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for loyalty rewards
DROP TRIGGER IF EXISTS loyalty_rewards_trigger ON orders;
CREATE TRIGGER loyalty_rewards_trigger
  AFTER INSERT OR UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION public.process_loyalty_rewards();

-- Enable RLS
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_schedules ENABLE ROW LEVEL SECURITY;

-- RLS Policies for suppliers
CREATE POLICY "Managers can manage suppliers"
  ON public.suppliers
  FOR ALL
  USING (has_role(auth.uid(), 'manager'));

CREATE POLICY "Anyone authenticated can view suppliers"
  ON public.suppliers
  FOR SELECT
  USING (true);

-- RLS Policies for purchase_orders
CREATE POLICY "Managers can manage purchase orders"
  ON public.purchase_orders
  FOR ALL
  USING (has_role(auth.uid(), 'manager'));

CREATE POLICY "Anyone authenticated can view purchase orders"
  ON public.purchase_orders
  FOR SELECT
  USING (true);

-- RLS Policies for purchase_order_items
CREATE POLICY "Managers can manage purchase order items"
  ON public.purchase_order_items
  FOR ALL
  USING (has_role(auth.uid(), 'manager'));

CREATE POLICY "Anyone authenticated can view purchase order items"
  ON public.purchase_order_items
  FOR SELECT
  USING (true);

-- RLS Policies for shift_schedules
CREATE POLICY "Managers can manage all shifts"
  ON public.shift_schedules
  FOR ALL
  USING (has_role(auth.uid(), 'manager'));

CREATE POLICY "Employees can view their shifts"
  ON public.shift_schedules
  FOR SELECT
  USING (auth.uid() = employee_id OR has_role(auth.uid(), 'manager'));

CREATE POLICY "Employees can update their shift status"
  ON public.shift_schedules
  FOR UPDATE
  USING (auth.uid() = employee_id)
  WITH CHECK (auth.uid() = employee_id);
