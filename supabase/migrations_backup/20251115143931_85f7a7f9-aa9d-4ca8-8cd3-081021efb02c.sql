-- Ensure at least one manager exists and improve default role assignment
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  managers_count integer;
BEGIN
  -- Count existing managers
  SELECT COUNT(*) INTO managers_count FROM user_roles WHERE role = 'manager';
  
  IF managers_count = 0 THEN
    -- If no managers exist, make this user a manager
    INSERT INTO user_roles (user_id, role)
    VALUES (NEW.id, 'manager')
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    -- Otherwise, assign cashier by default if the user has no roles yet
    INSERT INTO user_roles (user_id, role)
    SELECT NEW.id, 'cashier'
    WHERE NOT EXISTS (
      SELECT 1 FROM user_roles WHERE user_id = NEW.id
    )
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Chat policies: allow public conversations and public viewing of messages/conversations
DO $$ BEGIN
  -- chat_conversations: public can create conversations
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='chat_conversations' AND policyname='Public can create conversations'
  ) THEN
    CREATE POLICY "Public can create conversations"
    ON public.chat_conversations
    FOR INSERT
    WITH CHECK (true);
  END IF;

  -- chat_conversations: public can view conversations
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='chat_conversations' AND policyname='Public can view conversations'
  ) THEN
    CREATE POLICY "Public can view conversations"
    ON public.chat_conversations
    FOR SELECT
    USING (true);
  END IF;

  -- chat_messages: public can view messages
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='chat_messages' AND policyname='Public can view messages'
  ) THEN
    CREATE POLICY "Public can view messages"
    ON public.chat_messages
    FOR SELECT
    USING (true);
  END IF;
END $$;
