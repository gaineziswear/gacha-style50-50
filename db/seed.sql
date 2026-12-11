INSERT INTO items (id, name, rarity, element, item_type) VALUES
  (1, 'Aurelia, Dawnblade Sovereign', 5, 'Pyro', 'character'),
  (2, 'Vespera, Astral Weaver', 5, 'Cryo', 'character'),
  (3, 'Kaelen, Iron Sentinel', 5, 'Geo', 'character'),
  (4, 'Lyra, Gale Bard', 4, 'Anemo', 'character'),
  (5, 'Soren, Tidecaller', 4, 'Hydro', 'character'),
  (6, 'Nyx, Volt Striker', 4, 'Electro', 'character'),
  (7, 'Traveler''s Longsword', 3, 'Physical', 'weapon'),
  (8, 'Apprentice Grimoire', 3, 'Physical', 'weapon'),
  (9, 'Ironbound Recurve', 3, 'Physical', 'weapon')
ON CONFLICT (id) DO NOTHING;

INSERT INTO banners (id, name, type, featured_5star_id, start_date, end_date, is_active) VALUES
  (1, 'Crimson Eclipse — Aurelia', 'character', 1, NOW() - INTERVAL '1 day', NOW() + INTERVAL '20 days', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO banner_items (banner_id, item_id, rarity, featured) VALUES
  (1, 1, 5, true),
  (1, 2, 5, false),
  (1, 3, 5, false),
  (1, 4, 4, true),
  (1, 5, 4, true),
  (1, 6, 4, false),
  (1, 7, 3, false),
  (1, 8, 3, false),
  (1, 9, 3, false)
ON CONFLICT (banner_id, item_id) DO NOTHING;

INSERT INTO shop_packages (id, name, crystals, price_usd) VALUES
  (1, 'Handful of Crystals', 60, 0.99),
  (2, 'Pouch of Crystals', 300, 4.99),
  (3, 'Satchel of Crystals', 980, 14.99),
  (4, 'Chest of Crystals', 1980, 29.99),
  (5, 'Vault of Crystals', 6480, 99.99)
ON CONFLICT (id) DO NOTHING;

SELECT setval('items_id_seq', (SELECT COALESCE(MAX(id), 1) FROM items));
SELECT setval('banners_id_seq', (SELECT COALESCE(MAX(id), 1) FROM banners));
SELECT setval('shop_packages_id_seq', (SELECT COALESCE(MAX(id), 1) FROM shop_packages));
