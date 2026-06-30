-- Add customer feedback table
CREATE TABLE IF NOT EXISTS public.customer_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  food_rating INTEGER CHECK (food_rating >= 1 AND food_rating <= 5),
  service_rating INTEGER CHECK (service_rating >= 1 AND service_rating <= 5),
  ambiance_rating INTEGER CHECK (ambiance_rating >= 1 AND ambiance_rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add currency settings table
CREATE TABLE IF NOT EXISTS public.currency_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  currency_code VARCHAR(3) NOT NULL DEFAULT 'PKR',
  currency_symbol VARCHAR(10) NOT NULL DEFAULT 'Rs.',
  exchange_rate DECIMAL(10, 4) NOT NULL DEFAULT 1.0,
  is_default BOOLEAN DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(branch_id)
);

-- Add email report settings table
CREATE TABLE IF NOT EXISTS public.email_report_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  report_type VARCHAR(50) NOT NULL,
  frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  email VARCHAR(255) NOT NULL,
  enabled BOOLEAN DEFAULT true,
  last_sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, report_type, frequency)
);

-- Add barcode column to inventory
ALTER TABLE public.inventory_components 
ADD COLUMN IF NOT EXISTS barcode VARCHAR(100);

-- Enable RLS
ALTER TABLE public.customer_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.currency_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_report_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for customer_feedback
CREATE POLICY "Anyone can insert feedback"
ON public.customer_feedback FOR INSERT
WITH CHECK (true);

CREATE POLICY "Managers can view all feedback"
ON public.customer_feedback FOR SELECT
USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for currency_settings
CREATE POLICY "Anyone authenticated can view currency"
ON public.currency_settings FOR SELECT
USING (true);

CREATE POLICY "Managers can manage currency"
ON public.currency_settings FOR ALL
USING (has_role(auth.uid(), 'manager'));

-- RLS Policies for email_report_settings
CREATE POLICY "Users can manage their own email settings"
ON public.email_report_settings FOR ALL
USING (auth.uid() = user_id);

CREATE POLICY "Managers can view all email settings"
ON public.email_report_settings FOR SELECT
USING (has_role(auth.uid(), 'manager'));

-- Insert default currency
INSERT INTO public.currency_settings (currency_code, currency_symbol, exchange_rate, is_default)
VALUES ('PKR', 'Rs.', 1.0, true)
ON CONFLICT DO NOTHING;
