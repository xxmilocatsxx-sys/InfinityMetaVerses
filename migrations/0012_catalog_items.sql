-- Catalog items share the existing avatar_items and inventory tables.
ALTER TABLE avatar_items ADD COLUMN price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0);

INSERT OR IGNORE INTO avatar_items (id, name, item_type, asset_url, price) VALUES
('catalog-classic-cap','Classic Cap','hat',NULL,250),
('catalog-star-crown','Star Crown','hat',NULL,1200),
('catalog-soft-bob','Soft Bob Hair','hair',NULL,500),
('catalog-long-hair','Long Flowing Hair','hair',NULL,900),
('catalog-blue-hoodie','Blue Hoodie','clothing',NULL,750),
('catalog-purple-jacket','Purple Jacket','clothing',NULL,950),
('catalog-round-glasses','Round Glasses','accessory',NULL,300),
('catalog-star-backpack','Star Backpack','accessory',NULL,650);
