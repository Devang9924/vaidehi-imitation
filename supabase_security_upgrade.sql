-- ==============================================================================
-- VAIDEHI IMITATION - SPAM AND FAKE ORDER PROTECTION
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Safe to run more than once. It does not change or delete existing rows.
-- ==============================================================================

-- PART 1: RUN NOW ---------------------------------------------------------------

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

-- Remembers recent review senders as a one-way code, never the address itself
CREATE TABLE IF NOT EXISTS private.review_senders (
    sender TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_review_senders ON private.review_senders (sender, created_at);

-- Orders: sensible lengths, and at most 5 orders per phone number per hour
CREATE OR REPLACE FUNCTION private.guard_new_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF length(NEW.customer_name) > 120
        OR length(NEW.customer_phone) > 20
        OR length(NEW.shipping_address) > 600
        OR length(coalesce(NEW.notes, '')) > 600
        OR length(NEW.items::text) > 30000 THEN
        RAISE EXCEPTION 'ORDER_INVALID: order details are too long';
    END IF;

    IF (
        SELECT count(*) FROM public.orders o
        WHERE o.customer_phone = NEW.customer_phone
          AND o.created_at > now() - interval '1 hour'
    ) >= 5 THEN
        RAISE EXCEPTION 'ORDER_LIMIT: too many orders from this number';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_new_order ON public.orders;
CREATE TRIGGER trigger_guard_new_order
    BEFORE INSERT ON public.orders
    FOR EACH ROW EXECUTE FUNCTION private.guard_new_order();

-- Reviews: sensible lengths, and at most 3 reviews per internet connection per hour
CREATE OR REPLACE FUNCTION private.guard_new_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_ip TEXT;
    v_sender TEXT;
BEGIN
    IF length(NEW.customer_name) > 80
        OR length(coalesce(NEW.title, '')) > 150
        OR length(NEW.message) > 2000 THEN
        RAISE EXCEPTION 'REVIEW_INVALID: review is too long';
    END IF;

    v_ip := split_part(coalesce(
        nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1);
    IF v_ip <> '' THEN
        v_sender := md5('vaidehi-review:' || v_ip);
        DELETE FROM private.review_senders WHERE created_at < now() - interval '1 day';
        IF (
            SELECT count(*) FROM private.review_senders s
            WHERE s.sender = v_sender AND s.created_at > now() - interval '1 hour'
        ) >= 3 THEN
            RAISE EXCEPTION 'REVIEW_LIMIT: please try again later';
        END IF;
        INSERT INTO private.review_senders (sender) VALUES (v_sender);
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_new_review ON public.reviews;
CREATE TRIGGER trigger_guard_new_review
    BEFORE INSERT ON public.reviews
    FOR EACH ROW EXECUTE FUNCTION private.guard_new_review();


-- PART 2: BEFORE YOU SWITCH ON ONLINE CHECKOUT ----------------------------------
-- This stops anyone sending an order straight to the database with their own price.
-- First add SUPABASE_SERVICE_ROLE_KEY in Vercel (Settings -> Environment Variables)
-- and redeploy. Without that key, the website itself could no longer save orders.
-- Then remove the two dashes from the next line and run it:

-- DROP POLICY IF EXISTS "Public insert orders" ON public.orders;
