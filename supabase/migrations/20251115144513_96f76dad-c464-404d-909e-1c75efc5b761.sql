-- Fix chat_messages INSERT policy to allow public customer messages
-- Drop the restrictive policy first
DROP POLICY IF EXISTS "Authenticated users create messages" ON public.chat_messages;

-- Create new policy that allows:
-- 1. Authenticated staff to send as staff
-- 2. Anyone (including anonymous) to send as customer
CREATE POLICY "Allow message creation"
ON public.chat_messages
FOR INSERT
WITH CHECK (
  -- Staff must be authenticated and match their ID
  (sender_type = 'staff' AND auth.uid() IS NOT NULL AND sender_id = auth.uid())
  OR
  -- Customers can send without authentication
  (sender_type = 'customer')
);
