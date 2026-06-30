-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE app_role AS ENUM ('manager', 'cashier');
CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway', 'drive_thru', 'delivery');
CREATE TYPE order_status AS ENUM ('pending', 'preparing', 'ready', 'completed', 'cancelled');
CREATE TYPE kds_status AS ENUM ('pending', 'preparing', 'ready');
CREATE TYPE payment_method AS ENUM ('cash', 'easypaisa', 'card');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed');
CREATE TYPE modifier_type AS ENUM ('size', 'addon', 'remove');

-- User profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  employee_id TEXT UNIQUE NOT NULL,
  clock_in_time TIMESTAMPTZ,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User roles table (CRITICAL for security)
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Categories table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  color TEXT NOT NULL DEFAULT '#FF6B35',
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Menu items table
CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  base_price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN DEFAULT true,
  prep_time_seconds INTEGER DEFAULT 180,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Modifiers table
CREATE TABLE modifiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  type modifier_type NOT NULL,
  required BOOLEAN DEFAULT false,
  multiple_select BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Modifier options table
CREATE TABLE modifier_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  modifier_id UUID NOT NULL REFERENCES modifiers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_adjustment DECIMAL(10,2) DEFAULT 0,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Item modifiers linking table
CREATE TABLE item_modifiers (
  menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  modifier_id UUID NOT NULL REFERENCES modifiers(id) ON DELETE CASCADE,
  PRIMARY KEY (menu_item_id, modifier_id)
);

-- Combos table
CREATE TABLE combos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  combo_price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Combo items table
CREATE TABLE combo_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  combo_id UUID NOT NULL REFERENCES combos(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  default_modifier_option_id UUID REFERENCES modifier_options(id),
  modifiable BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Inventory components table
CREATE TABLE inventory_components (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  current_stock DECIMAL(10,2) NOT NULL DEFAULT 0,
  min_stock_alert DECIMAL(10,2) NOT NULL DEFAULT 0,
  cost_per_unit DECIMAL(10,2) NOT NULL DEFAULT 0,
  last_restocked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Recipes table (links menu items to inventory components)
CREATE TABLE recipes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  modifier_option_id UUID REFERENCES modifier_options(id),
  inventory_component_id UUID NOT NULL REFERENCES inventory_components(id) ON DELETE CASCADE,
  quantity_used DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Orders table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number SERIAL UNIQUE,
  order_type order_type NOT NULL DEFAULT 'dine_in',
  status order_status NOT NULL DEFAULT 'pending',
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  cashier_id UUID NOT NULL REFERENCES auth.users(id),
  customer_name TEXT,
  kds_started_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Order items table
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES menu_items(id),
  combo_id UUID REFERENCES combos(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  special_instructions TEXT,
  kds_status kds_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Order item modifiers table
CREATE TABLE order_item_modifiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  modifier_option_id UUID NOT NULL REFERENCES modifier_options(id),
  price_adjustment DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Payments table
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  payment_method payment_method NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  transaction_id TEXT,
  status payment_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE modifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE modifier_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_modifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE combos ENABLE ROW LEVEL SECURITY;
ALTER TABLE combo_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_item_modifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- RLS Policies for user_roles (only managers can manage roles)
CREATE POLICY "Managers can view all roles" ON user_roles FOR SELECT TO authenticated USING (has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers can insert roles" ON user_roles FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers can delete roles" ON user_roles FOR DELETE TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for categories (read all, managers can modify)
CREATE POLICY "Anyone authenticated can view categories" ON categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can insert categories" ON categories FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers can update categories" ON categories FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers can delete categories" ON categories FOR DELETE TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for menu_items (read all, managers can modify)
CREATE POLICY "Anyone authenticated can view menu items" ON menu_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can insert menu items" ON menu_items FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers can update menu items" ON menu_items FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers can delete menu items" ON menu_items FOR DELETE TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for modifiers (read all, managers can modify)
CREATE POLICY "Anyone authenticated can view modifiers" ON modifiers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can manage modifiers" ON modifiers FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for modifier_options
CREATE POLICY "Anyone authenticated can view modifier options" ON modifier_options FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can manage modifier options" ON modifier_options FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for item_modifiers
CREATE POLICY "Anyone authenticated can view item modifiers" ON item_modifiers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can manage item modifiers" ON item_modifiers FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for combos
CREATE POLICY "Anyone authenticated can view combos" ON combos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can manage combos" ON combos FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for combo_items
CREATE POLICY "Anyone authenticated can view combo items" ON combo_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can manage combo items" ON combo_items FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for inventory_components
CREATE POLICY "Anyone authenticated can view inventory" ON inventory_components FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can manage inventory" ON inventory_components FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for recipes
CREATE POLICY "Anyone authenticated can view recipes" ON recipes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can manage recipes" ON recipes FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for orders (everyone can create, view their shift's orders)
CREATE POLICY "Anyone authenticated can view orders" ON orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone authenticated can create orders" ON orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = cashier_id);
CREATE POLICY "Anyone authenticated can update orders" ON orders FOR UPDATE TO authenticated USING (true);

-- RLS Policies for order_items
CREATE POLICY "Anyone authenticated can view order items" ON order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone authenticated can create order items" ON order_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Anyone authenticated can update order items" ON order_items FOR UPDATE TO authenticated USING (true);

-- RLS Policies for order_item_modifiers
CREATE POLICY "Anyone authenticated can view order item modifiers" ON order_item_modifiers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone authenticated can create order item modifiers" ON order_item_modifiers FOR INSERT TO authenticated WITH CHECK (true);

-- RLS Policies for payments
CREATE POLICY "Anyone authenticated can view payments" ON payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone authenticated can create payments" ON payments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Anyone authenticated can update payments" ON payments FOR UPDATE TO authenticated USING (true);

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (id, full_name, employee_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New Employee'),
    COALESCE(NEW.raw_user_meta_data->>'employee_id', 'EMP' || substr(NEW.id::text, 1, 8))
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Function to deduct inventory when order is completed
CREATE OR REPLACE FUNCTION deduct_inventory_on_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recipe_record RECORD;
BEGIN
  -- Only deduct if status changed to 'completed'
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    -- Loop through all order items
    FOR recipe_record IN
      SELECT r.inventory_component_id, r.quantity_used * oi.quantity as total_quantity
      FROM order_items oi
      JOIN recipes r ON r.menu_item_id = oi.menu_item_id
      WHERE oi.order_id = NEW.id
    LOOP
      -- Deduct from inventory
      UPDATE inventory_components
      SET current_stock = current_stock - recipe_record.total_quantity
      WHERE id = recipe_record.inventory_component_id;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_order_completed
  AFTER UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION deduct_inventory_on_order();

-- Enable realtime for KDS
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE order_items;

-- Insert sample data
-- Categories
INSERT INTO categories (name, display_order, color) VALUES
  ('Burgers', 1, '#FF6B35'),
  ('Chicken', 2, '#F7931E'),
  ('Sides', 3, '#FDC830'),
  ('Drinks', 4, '#4ECDC4'),
  ('Desserts', 5, '#FF6B9D');

-- Sample menu items
INSERT INTO menu_items (category_id, name, base_price, display_order) VALUES
  ((SELECT id FROM categories WHERE name = 'Burgers'), 'Big Mac', 550, 1),
  ((SELECT id FROM categories WHERE name = 'Burgers'), 'Quarter Pounder', 600, 2),
  ((SELECT id FROM categories WHERE name = 'Burgers'), 'McChicken', 450, 3),
  ((SELECT id FROM categories WHERE name = 'Chicken'), 'McNuggets (6pc)', 350, 1),
  ((SELECT id FROM categories WHERE name = 'Chicken'), 'McNuggets (9pc)', 500, 2),
  ((SELECT id FROM categories WHERE name = 'Sides'), 'French Fries', 150, 1),
  ((SELECT id FROM categories WHERE name = 'Sides'), 'Apple Pie', 120, 2),
  ((SELECT id FROM categories WHERE name = 'Drinks'), 'Coca Cola', 100, 1),
  ((SELECT id FROM categories WHERE name = 'Drinks'), 'Sprite', 100, 2),
  ((SELECT id FROM categories WHERE name = 'Desserts'), 'McFlurry', 250, 1);

-- Size modifiers
INSERT INTO modifiers (name, type, required, multiple_select) VALUES
  ('Size', 'size', true, false);

INSERT INTO modifier_options (modifier_id, name, price_adjustment, display_order) VALUES
  ((SELECT id FROM modifiers WHERE name = 'Size'), 'Small', 0, 1),
  ((SELECT id FROM modifiers WHERE name = 'Size'), 'Medium', 50, 2),
  ((SELECT id FROM modifiers WHERE name = 'Size'), 'Large', 100, 3);

-- Link size modifier to drinks and fries
INSERT INTO item_modifiers (menu_item_id, modifier_id)
SELECT mi.id, m.id
FROM menu_items mi
CROSS JOIN modifiers m
WHERE m.name = 'Size'
AND mi.name IN ('French Fries', 'Coca Cola', 'Sprite');

-- Sample inventory components
INSERT INTO inventory_components (name, unit, current_stock, min_stock_alert, cost_per_unit) VALUES
  ('Beef Patty', 'pieces', 500, 50, 45),
  ('Sesame Bun', 'pieces', 400, 40, 15),
  ('Cheese Slice', 'pieces', 600, 60, 10),
  ('Lettuce', 'grams', 5000, 500, 0.5),
  ('Special Sauce', 'ml', 10000, 1000, 0.3),
  ('Chicken Patty', 'pieces', 300, 30, 40),
  ('Chicken Nugget', 'pieces', 1000, 100, 8),
  ('Potato', 'grams', 20000, 2000, 0.2),
  ('Coca Cola Syrup', 'ml', 50000, 5000, 0.1),
  ('Sprite Syrup', 'ml', 50000, 5000, 0.1);

-- Sample recipes (Big Mac)
INSERT INTO recipes (menu_item_id, inventory_component_id, quantity_used) VALUES
  ((SELECT id FROM menu_items WHERE name = 'Big Mac'), (SELECT id FROM inventory_components WHERE name = 'Beef Patty'), 2),
  ((SELECT id FROM menu_items WHERE name = 'Big Mac'), (SELECT id FROM inventory_components WHERE name = 'Sesame Bun'), 1),
  ((SELECT id FROM menu_items WHERE name = 'Big Mac'), (SELECT id FROM inventory_components WHERE name = 'Cheese Slice'), 1),
  ((SELECT id FROM menu_items WHERE name = 'Big Mac'), (SELECT id FROM inventory_components WHERE name = 'Lettuce'), 20),
  ((SELECT id FROM menu_items WHERE name = 'Big Mac'), (SELECT id FROM inventory_components WHERE name = 'Special Sauce'), 30);