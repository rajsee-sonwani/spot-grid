CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE parking_lots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    operator_id UUID NOT NULL, -- references users(id) conceptually
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    total_slots INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE parking_floors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lot_id UUID NOT NULL REFERENCES parking_lots(id) ON DELETE CASCADE,
    floor_level INT NOT NULL,
    name VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE parking_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    floor_id UUID NOT NULL REFERENCES parking_floors(id) ON DELETE CASCADE,
    slot_number VARCHAR(50) NOT NULL,
    vehicle_type VARCHAR(50) NOT NULL DEFAULT 'CAR',
    is_ev BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(50) NOT NULL DEFAULT 'VACANT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ NULL
);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = now(); 
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_parking_lots_modtime
    BEFORE UPDATE ON parking_lots
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE TRIGGER update_parking_floors_modtime
    BEFORE UPDATE ON parking_floors
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE TRIGGER update_parking_slots_modtime
    BEFORE UPDATE ON parking_slots
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Spatial Index for location
CREATE INDEX idx_parking_lots_location ON parking_lots USING GIST(location);

-- Partial Indexes for soft deletes
CREATE INDEX idx_parking_lots_deleted_at ON parking_lots(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_parking_floors_deleted_at ON parking_floors(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_parking_slots_deleted_at ON parking_slots(deleted_at) WHERE deleted_at IS NULL;

-- Initial Seed Data
INSERT INTO parking_lots (id, operator_id, name, address, location, total_slots) 
VALUES 
('d5b4cbfa-3e58-45b0-8c2f-87033583cbf1', gen_random_uuid(), 'Central Plaza Parking', '123 Main St, City Center', ST_GeographyFromText('SRID=4326;POINT(-122.4194 37.7749)'), 100),
('f2a96dc5-8f78-43df-9730-a3e9c7081bb2', gen_random_uuid(), 'Westside Mall Garage', '456 West Blvd', ST_GeographyFromText('SRID=4326;POINT(-122.4294 37.7849)'), 250);

INSERT INTO parking_floors (id, lot_id, floor_level, name) 
VALUES 
('6a3e5c9b-1d7f-442a-89a1-7c9802c38d33', 'd5b4cbfa-3e58-45b0-8c2f-87033583cbf1', 1, 'Ground Floor'),
('8b4c7d0a-3e9a-41f2-95b3-8d0913e49e44', 'f2a96dc5-8f78-43df-9730-a3e9c7081bb2', 1, 'Level 1');

INSERT INTO parking_slots (id, floor_id, slot_number, vehicle_type, is_ev, status) 
VALUES 
(gen_random_uuid(), '6a3e5c9b-1d7f-442a-89a1-7c9802c38d33', 'A1', 'CAR', TRUE, 'VACANT'),
(gen_random_uuid(), '6a3e5c9b-1d7f-442a-89a1-7c9802c38d33', 'A2', 'CAR', FALSE, 'OCCUPIED'),
(gen_random_uuid(), '8b4c7d0a-3e9a-41f2-95b3-8d0913e49e44', 'B1', 'CAR', FALSE, 'VACANT');
