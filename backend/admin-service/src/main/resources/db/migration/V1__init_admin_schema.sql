CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE operator_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    company_name VARCHAR(255) NOT NULL,
    kyc_status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    revenue_share_percentage NUMERIC(5,2) NOT NULL DEFAULT 80.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = now(); 
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_operator_profiles_modtime
    BEFORE UPDATE ON operator_profiles
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Seed an operator
INSERT INTO operator_profiles (user_id, company_name, kyc_status) 
VALUES ('operator-123e4567-e89b-12d3-a456-426614174000', 'Downtown Parking Corp', 'VERIFIED');
