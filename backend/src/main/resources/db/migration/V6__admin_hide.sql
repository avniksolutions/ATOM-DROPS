-- Hidden by an admin: only the admin panel shows it until it is unhidden.
ALTER TABLE products        ADD COLUMN hidden BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE orders          ADD COLUMN hidden BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE repair_requests ADD COLUMN hidden BOOLEAN NOT NULL DEFAULT FALSE;
