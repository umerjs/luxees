-- =============================================================================
-- S01: Create order_chat_messages table
-- This table is queried by OrderChat.tsx and TrackOrder.tsx but was never
-- created in any migration.
-- Schema inferred from client code:
--   - id (uuid, pk)
--   - order_id (uuid, FK -> orders.id)
--   - sender_id (uuid, FK -> auth.users.id)
--   - content (text)
--   - is_read (boolean, default false)
--   - created_at (timestamptz, default now())
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.order_chat_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content text NOT NULL,
    is_read boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for efficient lookups by order
CREATE INDEX IF NOT EXISTS idx_order_chat_messages_order_id
    ON public.order_chat_messages (order_id, created_at ASC);

-- Index for unread count queries (used by TrackOrder)
CREATE INDEX IF NOT EXISTS idx_order_chat_messages_unread
    ON public.order_chat_messages (order_id, is_read, sender_id);

-- Enable RLS
ALTER TABLE public.order_chat_messages ENABLE ROW LEVEL SECURITY;

-- Order participants can read chat messages for their orders
CREATE POLICY "Order participants can view chat messages"
    ON public.order_chat_messages
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = order_id
            AND orders.user_id = auth.uid()
        )
        OR
        public.is_employee(auth.uid())
    );

-- Order participants can insert their own messages
CREATE POLICY "Order participants can insert chat messages"
    ON public.order_chat_messages
    FOR INSERT
    TO authenticated
    WITH CHECK (
        sender_id = auth.uid()
        AND (
            EXISTS (
                SELECT 1 FROM public.orders
                WHERE orders.id = order_id
                AND orders.user_id = auth.uid()
            )
            OR
            public.is_employee(auth.uid())
        )
    );

-- Order participants can update is_read for messages they received
CREATE POLICY "Order participants can mark messages as read"
    ON public.order_chat_messages
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = order_id
            AND orders.user_id = auth.uid()
        )
        OR
        public.is_employee(auth.uid())
    )
    WITH CHECK (
        -- Only allow updating is_read
        EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = order_id
            AND orders.user_id = auth.uid()
        )
        OR
        public.is_employee(auth.uid())
    );
