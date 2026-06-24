-- ============================================================
-- LeadFinder Full Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS searches (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query            TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','running','completed','failed')),
  total_businesses INTEGER NOT NULL DEFAULT 0,
  emails_found     INTEGER NOT NULL DEFAULT 0,
  phones_found     INTEGER NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS businesses (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  search_id           UUID NOT NULL REFERENCES searches(id) ON DELETE CASCADE,
  business_name       TEXT NOT NULL,
  email               TEXT,
  phone               TEXT,
  website             TEXT,
  address             TEXT,
  city                TEXT,
  state               TEXT,
  category            TEXT,
  contact_source      TEXT CHECK (contact_source IN (
                        'Business Profile','Website','Contact Page',
                        'About Page','Footer','Privacy Policy',
                        'Terms of Service','Sitemap','FAQ',
                        'Search Engine','Internal Search'
                      )),
  contact_source_url  TEXT,
  discovery_method    TEXT,
  confidence_score    INTEGER DEFAULT 0 CHECK (confidence_score BETWEEN 0 AND 100),
  completeness_score  INTEGER DEFAULT 0 CHECK (completeness_score BETWEEN 0 AND 100),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_emails (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id      UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  email            TEXT NOT NULL,
  source_url       TEXT,
  source_label     TEXT,
  discovery_method TEXT,
  confidence       INTEGER DEFAULT 80 CHECK (confidence BETWEEN 0 AND 100),
  is_primary       BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(business_id, email)
);

CREATE TABLE IF NOT EXISTS business_phones (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id  UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  phone        TEXT NOT NULL,
  source_label TEXT,
  is_primary   BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(business_id, phone)
);

CREATE TABLE IF NOT EXISTS contact_forms (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  form_url    TEXT NOT NULL,
  form_type   TEXT NOT NULL CHECK (form_type IN (
                'Contact','Inquiry','Support','Request Quote',
                'Book Appointment','Consultation','Lead','Other'
              )),
  source_page TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(business_id, form_url)
);

CREATE TABLE IF NOT EXISTS social_profiles (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  platform    TEXT NOT NULL CHECK (platform IN (
                'Instagram','Facebook','LinkedIn','TikTok',
                'X','YouTube','Pinterest','Threads',
                'WhatsApp','Telegram'
              )),
  profile_url TEXT NOT NULL,
  username    TEXT,
  source_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(business_id, platform)
);

CREATE TABLE IF NOT EXISTS saved_lists (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_list_items (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  list_id     UUID NOT NULL REFERENCES saved_lists(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(list_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_businesses_search_id    ON businesses(search_id);
CREATE INDEX IF NOT EXISTS idx_businesses_email        ON businesses(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_businesses_phone        ON businesses(phone) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_businesses_completeness ON businesses(completeness_score DESC);
CREATE INDEX IF NOT EXISTS idx_business_emails_bid     ON business_emails(business_id);
CREATE INDEX IF NOT EXISTS idx_business_phones_bid     ON business_phones(business_id);
CREATE INDEX IF NOT EXISTS idx_contact_forms_bid       ON contact_forms(business_id);
CREATE INDEX IF NOT EXISTS idx_social_profiles_bid     ON social_profiles(business_id);
CREATE INDEX IF NOT EXISTS idx_saved_list_items_list   ON saved_list_items(list_id);
CREATE INDEX IF NOT EXISTS idx_saved_list_items_biz    ON saved_list_items(business_id);
CREATE INDEX IF NOT EXISTS idx_searches_status         ON searches(status);
CREATE INDEX IF NOT EXISTS idx_searches_created_at     ON searches(created_at DESC);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_businesses_updated_at  ON businesses;
DROP TRIGGER IF EXISTS trg_saved_lists_updated_at ON saved_lists;

CREATE TRIGGER trg_businesses_updated_at
  BEFORE UPDATE ON businesses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_saved_lists_updated_at
  BEFORE UPDATE ON saved_lists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
