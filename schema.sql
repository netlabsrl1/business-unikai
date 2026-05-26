CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  billing_mode TEXT NOT NULL DEFAULT 'prepaid',
  default_environment TEXT NOT NULL DEFAULT 'sandbox',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE tenant_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'sandbox',
  status TEXT NOT NULL DEFAULT 'active',
  last_used_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  revoked_at TIMESTAMP
);

CREATE TABLE wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  balance_eur NUMERIC(12,4) NOT NULL DEFAULT 0,
  balance_sms_units INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EUR',
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  type TEXT NOT NULL,
  amount_eur NUMERIC(12,4) DEFAULT 0,
  sms_units INTEGER DEFAULT 0,
  description TEXT,
  reference_id TEXT,
  created_by UUID,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE otp_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  api_key_id UUID REFERENCES api_keys(id),
  environment TEXT NOT NULL,
  recipient TEXT NOT NULL,
  external_user_id TEXT,
  purpose TEXT,
  openapi_message_id TEXT,
  state TEXT NOT NULL DEFAULT 'created',
  otp_hash TEXT,
  otp_length INTEGER DEFAULT 5,
  expires_at TIMESTAMP,
  verified_at TIMESTAMP,
  attempt_count INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  price_openapi NUMERIC(12,4) DEFAULT 0,
  price_charged NUMERIC(12,4) DEFAULT 0,
  message_count INTEGER DEFAULT 1,
  country_code TEXT,
  error_code TEXT,
  error_message TEXT,
  raw_openapi_response JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE otp_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  otp_request_id UUID REFERENCES otp_requests(id),
  event_type TEXT NOT NULL,
  payload_json JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE tenant_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  otp_length INTEGER DEFAULT 5,
  otp_alphanumeric BOOLEAN DEFAULT false,
  otp_ttl_seconds INTEGER DEFAULT 300,
  max_attempts INTEGER DEFAULT 3,
  daily_limit INTEGER DEFAULT 1000,
  per_number_limit_10min INTEGER DEFAULT 5,
  webhook_url TEXT,
  webhook_secret TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);
CREATE INDEX idx_api_keys_tenant_env ON api_keys(tenant_id, environment);
CREATE INDEX idx_wallets_tenant ON wallets(tenant_id);
CREATE INDEX idx_wallet_transactions_tenant_created ON wallet_transactions(tenant_id, created_at DESC);
CREATE INDEX idx_otp_requests_tenant_created ON otp_requests(tenant_id, created_at DESC);
CREATE INDEX idx_otp_requests_recipient_created ON otp_requests(recipient, created_at DESC);
CREATE INDEX idx_otp_requests_openapi_message ON otp_requests(openapi_message_id);
CREATE INDEX idx_otp_events_request_created ON otp_events(otp_request_id, created_at DESC);
