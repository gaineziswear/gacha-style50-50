CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  premium_currency INT NOT NULL DEFAULT 1600 CHECK (premium_currency >= 0),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  rarity INT NOT NULL CHECK (rarity IN (3, 4, 5)),
  element VARCHAR(30),
  item_type VARCHAR(30) NOT NULL DEFAULT 'character',
  art_url TEXT
);

CREATE TABLE IF NOT EXISTS banners (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('character', 'weapon', 'standard')),
  featured_5star_id INT REFERENCES items(id),
  banner_art_url TEXT,
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS banner_items (
  banner_id INT REFERENCES banners(id) ON DELETE CASCADE,
  item_id INT REFERENCES items(id) ON DELETE CASCADE,
  rarity INT NOT NULL CHECK (rarity IN (3, 4, 5)),
  featured BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (banner_id, item_id)
);

CREATE TABLE IF NOT EXISTS pity_counters (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  banner_type VARCHAR(20) NOT NULL,
  pulls_since_5star INT NOT NULL DEFAULT 0 CHECK (pulls_since_5star >= 0),
  pulls_since_4star INT NOT NULL DEFAULT 0 CHECK (pulls_since_4star >= 0),
  lost_50_50 BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (user_id, banner_type)
);

CREATE TABLE IF NOT EXISTS pull_history (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  banner_id INT REFERENCES banners(id) ON DELETE CASCADE,
  item_id INT REFERENCES items(id),
  rarity INT NOT NULL CHECK (rarity IN (3, 4, 5)),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  pity_at_pull INT NOT NULL,
  idempotency_key VARCHAR(128) NOT NULL,
  pull_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_pull_history_idempotency
  ON pull_history (user_id, idempotency_key, pull_index);

CREATE INDEX IF NOT EXISTS idx_pull_history_user_recent
  ON pull_history (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS shop_packages (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  crystals INT NOT NULL CHECK (crystals > 0),
  price_usd NUMERIC(8, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS user_first_purchases (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  package_id INT REFERENCES shop_packages(id) ON DELETE CASCADE,
  purchased_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (user_id, package_id)
);

CREATE TABLE IF NOT EXISTS currency_transactions (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  amount INT NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('purchase', 'spend', 'bonus')),
  reference_id VARCHAR(128),
  idempotency_key VARCHAR(128),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_currency_tx_idempotency
  ON currency_transactions (user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
