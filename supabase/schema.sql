
-- =========================================
-- White & Gold AI Solutions - Leads API
-- Database schema and security setup
-- =========================================

-- 1. Create leads table
CREATE TABLE IF NOT EXISTS public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    source TEXT NOT NULL
        CHECK (source IN (
            'website',
            'instagram',
            'facebook',
            'phone',
            'referral'
        )),
    budget NUMERIC(12,2)
        CHECK (budget IS NULL OR budget >= 0),
    looking_for TEXT,
    status TEXT NOT NULL DEFAULT 'new'
        CHECK (status IN (
            'new',
            'contacted',
            'qualified',
            'closed_won',
            'closed_lost'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Create lead notes table
CREATE TABLE IF NOT EXISTS public.lead_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID NOT NULL
        REFERENCES public.leads(id) ON DELETE CASCADE,
    note TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Create indexes for faster searching
CREATE INDEX IF NOT EXISTS leads_phone_idx
    ON public.leads(phone);

CREATE INDEX IF NOT EXISTS leads_status_idx
    ON public.leads(status);

CREATE INDEX IF NOT EXISTS leads_source_idx
    ON public.leads(source);

CREATE INDEX IF NOT EXISTS leads_created_at_idx
    ON public.leads(created_at DESC);

CREATE INDEX IF NOT EXISTS lead_notes_lead_id_idx
    ON public.lead_notes(lead_id);

-- 4. Prevent duplicate phone numbers
CREATE UNIQUE INDEX IF NOT EXISTS leads_phone_unique_idx
    ON public.leads(phone);

-- 5. Enable Row Level Security
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_notes ENABLE ROW LEVEL SECURITY;

-- 6. Remove direct access from public client roles
REVOKE ALL ON TABLE public.leads
    FROM anon, authenticated;

REVOKE ALL ON TABLE public.lead_notes
    FROM anon, authenticated;

-- =========================================
-- End of schema
-- =========================================
