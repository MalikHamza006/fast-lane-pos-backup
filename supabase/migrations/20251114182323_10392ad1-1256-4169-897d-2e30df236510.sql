-- Fix profiles table RLS - restrict to own profile or managers only
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;

CREATE POLICY "Users view own profile" ON profiles 
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Managers view all profiles" ON profiles 
  FOR SELECT USING (has_role(auth.uid(), 'manager'));

-- Fix chat system authentication
DROP POLICY IF EXISTS "Anyone can create conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Anyone can update conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Anyone can view conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Anyone can create messages" ON chat_messages;
DROP POLICY IF EXISTS "Anyone can view messages" ON chat_messages;

-- Chat conversations - require authentication
CREATE POLICY "Authenticated users create conversations" ON chat_conversations
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users update conversations" ON chat_conversations
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users view conversations" ON chat_conversations
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Chat messages - require authentication and validate sender
CREATE POLICY "Authenticated users create messages" ON chat_messages
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND
    (sender_type = 'staff' AND sender_id = auth.uid()) OR
    (sender_type = 'customer')
  );

CREATE POLICY "Authenticated users view messages" ON chat_messages
  FOR SELECT USING (auth.uid() IS NOT NULL);
