-- Create branches table for multi-location support
CREATE TABLE public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_code TEXT UNIQUE NOT NULL,
  branch_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  manager_id UUID REFERENCES auth.users(id),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add branch_id to existing tables
ALTER TABLE public.orders ADD COLUMN branch_id UUID REFERENCES public.branches(id);
ALTER TABLE public.inventory_components ADD COLUMN branch_id UUID REFERENCES public.branches(id);
ALTER TABLE public.employee_shifts ADD COLUMN branch_id UUID REFERENCES public.branches(id);
ALTER TABLE public.restaurant_tables ADD COLUMN branch_id UUID REFERENCES public.branches(id);

-- Create promotions table
CREATE TABLE public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id),
  name TEXT NOT NULL,
  description TEXT,
  promotion_type TEXT NOT NULL CHECK (promotion_type IN ('percentage', 'fixed_amount', 'buy_x_get_y', 'combo_discount')),
  discount_value NUMERIC NOT NULL DEFAULT 0,
  min_order_amount NUMERIC DEFAULT 0,
  max_discount_amount NUMERIC,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create promotion items (which items are included)
CREATE TABLE public.promotion_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  promotion_id UUID REFERENCES public.promotions(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items(id),
  category_id UUID REFERENCES public.categories(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create bulk orders table for inter-branch ordering
CREATE TABLE public.bulk_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  requesting_branch_id UUID REFERENCES public.branches(id) NOT NULL,
  supplying_branch_id UUID REFERENCES public.branches(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'in_transit', 'delivered', 'cancelled')),
  requested_by UUID REFERENCES auth.users(id),
  approved_by UUID REFERENCES auth.users(id),
  total_amount NUMERIC DEFAULT 0,
  notes TEXT,
  requested_date TIMESTAMPTZ DEFAULT now(),
  delivery_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create bulk order items
CREATE TABLE public.bulk_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bulk_order_id UUID REFERENCES public.bulk_orders(id) ON DELETE CASCADE,
  inventory_component_id UUID REFERENCES public.inventory_components(id),
  quantity_requested NUMERIC NOT NULL,
  quantity_approved NUMERIC,
  unit_cost NUMERIC NOT NULL,
  subtotal NUMERIC NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create payment splits table
CREATE TABLE public.payment_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method payment_method NOT NULL,
  amount NUMERIC NOT NULL,
  status payment_status DEFAULT 'completed',
  transaction_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add discount columns to orders
ALTER TABLE public.orders ADD COLUMN promotion_id UUID REFERENCES public.promotions(id);
ALTER TABLE public.orders ADD COLUMN discount_amount NUMERIC DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN subtotal_before_discount NUMERIC DEFAULT 0;

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id),
  user_id UUID REFERENCES auth.users(id),
  notification_type TEXT NOT NULL CHECK (notification_type IN ('low_inventory', 'new_order', 'employee_clock', 'bulk_order', 'promotion')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  data JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create financial transactions table for comprehensive reporting
CREATE TABLE public.financial_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id),
  transaction_date TIMESTAMPTZ DEFAULT now(),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('sale', 'refund', 'expense', 'transfer', 'adjustment')),
  order_id UUID REFERENCES public.orders(id),
  amount NUMERIC NOT NULL,
  payment_method payment_method,
  category TEXT,
  description TEXT,
  reference_number TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulk_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulk_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for branches
CREATE POLICY "Anyone authenticated can view branches" ON public.branches FOR SELECT USING (true);
CREATE POLICY "Managers can manage branches" ON public.branches FOR ALL USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for promotions
CREATE POLICY "Anyone authenticated can view active promotions" ON public.promotions FOR SELECT USING (active = true);
CREATE POLICY "Managers can manage promotions" ON public.promotions FOR ALL USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for promotion_items
CREATE POLICY "Anyone authenticated can view promotion items" ON public.promotion_items FOR SELECT USING (true);
CREATE POLICY "Managers can manage promotion items" ON public.promotion_items FOR ALL USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for bulk orders
CREATE POLICY "Users can view bulk orders for their branch" ON public.bulk_orders FOR SELECT USING (true);
CREATE POLICY "Managers can manage bulk orders" ON public.bulk_orders FOR ALL USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for bulk order items
CREATE POLICY "Anyone authenticated can view bulk order items" ON public.bulk_order_items FOR SELECT USING (true);
CREATE POLICY "Managers can manage bulk order items" ON public.bulk_order_items FOR ALL USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for payment splits
CREATE POLICY "Anyone authenticated can view payment splits" ON public.payment_splits FOR SELECT USING (true);
CREATE POLICY "Anyone authenticated can create payment splits" ON public.payment_splits FOR INSERT WITH CHECK (true);

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications FOR SELECT USING (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "Anyone authenticated can create notifications" ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update their own notifications" ON public.notifications FOR UPDATE USING (user_id = auth.uid());

-- RLS Policies for financial transactions
CREATE POLICY "Managers can view all transactions" ON public.financial_transactions FOR SELECT USING (has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers can manage transactions" ON public.financial_transactions FOR ALL USING (has_role(auth.uid(), 'manager'));

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Create function to auto-create financial transaction on order completion
CREATE OR REPLACE FUNCTION create_financial_transaction_on_order()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    INSERT INTO public.financial_transactions (
      branch_id,
      transaction_type,
      order_id,
      amount,
      category,
      description,
      created_by
    ) VALUES (
      NEW.branch_id,
      'sale',
      NEW.id,
      NEW.total_amount,
      'sales',
      'Order #' || NEW.order_number,
      NEW.cashier_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER create_financial_transaction_trigger
AFTER UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION create_financial_transaction_on_order();

-- Create function to send low inventory notifications
CREATE OR REPLACE FUNCTION check_low_inventory()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.current_stock <= NEW.min_stock_alert THEN
    INSERT INTO public.notifications (
      branch_id,
      notification_type,
      title,
      message,
      data
    ) VALUES (
      NEW.branch_id,
      'low_inventory',
      'Low Inventory Alert',
      'Inventory item "' || NEW.name || '" is running low. Current stock: ' || NEW.current_stock || ' ' || NEW.unit,
      jsonb_build_object('inventory_id', NEW.id, 'current_stock', NEW.current_stock)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER low_inventory_notification_trigger
AFTER UPDATE ON public.inventory_components
FOR EACH ROW
WHEN (NEW.current_stock <= NEW.min_stock_alert)
EXECUTE FUNCTION check_low_inventory();

-- Insert sample branches
INSERT INTO public.branches (branch_code, branch_name, address, phone) VALUES
  ('BR001', 'Main Branch', '123 Main Street, City Center', '+1234567890'),
  ('BR002', 'North Branch', '456 North Avenue, Uptown', '+1234567891'),
  ('BR003', 'East Branch', '789 East Road, Downtown', '+1234567892');

-- Create reporting views
CREATE OR REPLACE VIEW public.daily_sales_report AS
SELECT 
  o.branch_id,
  b.branch_name,
  DATE(o.created_at) as sale_date,
  COUNT(o.id) as total_orders,
  SUM(o.total_amount) as total_sales,
  SUM(o.discount_amount) as total_discounts,
  SUM(o.tax_amount) as total_tax,
  SUM(o.total_amount - o.discount_amount) as net_sales
FROM public.orders o
LEFT JOIN public.branches b ON o.branch_id = b.id
WHERE o.status = 'completed'
GROUP BY o.branch_id, b.branch_name, DATE(o.created_at);

CREATE OR REPLACE VIEW public.item_sales_report AS
SELECT 
  oi.menu_item_id,
  mi.name as item_name,
  c.name as category_name,
  o.branch_id,
  b.branch_name,
  COUNT(oi.id) as times_ordered,
  SUM(oi.quantity) as total_quantity,
  SUM(oi.subtotal) as total_revenue
FROM public.order_items oi
JOIN public.orders o ON oi.order_id = o.id
LEFT JOIN public.menu_items mi ON oi.menu_item_id = mi.id
LEFT JOIN public.categories c ON mi.category_id = c.id
LEFT JOIN public.branches b ON o.branch_id = b.id
WHERE o.status = 'completed'
GROUP BY oi.menu_item_id, mi.name, c.name, o.branch_id, b.branch_name;
