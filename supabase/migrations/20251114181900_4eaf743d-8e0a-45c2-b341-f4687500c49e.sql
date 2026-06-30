-- Drop existing views
DROP VIEW IF EXISTS public.daily_sales_report;
DROP VIEW IF EXISTS public.item_sales_report;

-- Recreate daily_sales_report view with SECURITY INVOKER (default, safer)
CREATE VIEW public.daily_sales_report
WITH (security_invoker = true)
AS
SELECT 
  o.branch_id,
  b.branch_name,
  DATE(o.completed_at) as sale_date,
  COUNT(o.id) as total_orders,
  SUM(o.total_amount) as total_sales,
  SUM(o.tax_amount) as total_tax,
  SUM(o.discount_amount) as total_discounts,
  SUM(o.total_amount - o.tax_amount) as net_sales
FROM orders o
LEFT JOIN branches b ON o.branch_id = b.id
WHERE o.status = 'completed'
GROUP BY o.branch_id, b.branch_name, DATE(o.completed_at)
ORDER BY sale_date DESC;

-- Recreate item_sales_report view with SECURITY INVOKER
CREATE VIEW public.item_sales_report
WITH (security_invoker = true)
AS
SELECT 
  oi.menu_item_id,
  mi.name as item_name,
  c.name as category_name,
  o.branch_id,
  b.branch_name,
  COUNT(DISTINCT o.id) as times_ordered,
  SUM(oi.quantity) as total_quantity,
  SUM(oi.subtotal) as total_revenue
FROM order_items oi
JOIN menu_items mi ON oi.menu_item_id = mi.id
JOIN categories c ON mi.category_id = c.id
JOIN orders o ON oi.order_id = o.id
LEFT JOIN branches b ON o.branch_id = b.id
WHERE o.status = 'completed'
GROUP BY oi.menu_item_id, mi.name, c.name, o.branch_id, b.branch_name
ORDER BY total_revenue DESC;

-- Grant appropriate permissions
GRANT SELECT ON public.daily_sales_report TO authenticated;
GRANT SELECT ON public.item_sales_report TO authenticated;
