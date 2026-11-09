CREATE TABLE IF NOT EXISTS example_categories (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS example_entries (
 id TEXT PRIMARY KEY,
 category_id TEXT NOT NULL REFERENCES example_categories(id),
 home_id TEXT NOT NULL REFERENCES tenants(id),
 image_url TEXT NOT NULL,
 home_name TEXT NOT NULL,
 synopsis TEXT NOT NULL,
 position INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS example_category_order ON example_entries(category_id,position,id);
