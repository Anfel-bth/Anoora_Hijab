-- Anóora database schema
-- Safe to run more than once (IF NOT EXISTS)

-- ADMINS ---------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CATEGORIES -----------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(120) NOT NULL UNIQUE,
  description TEXT,
  image_url   TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PRODUCTS -------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id    INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  name           VARCHAR(150) NOT NULL,
  slug           VARCHAR(170) NOT NULL UNIQUE,
  description    TEXT,
  price          INTEGER NOT NULL CHECK (price >= 0),
  status         VARCHAR(20) NOT NULL DEFAULT 'draft'
                 CHECK (status IN ('active', 'draft', 'out_of_stock')),
  is_new         BOOLEAN NOT NULL DEFAULT FALSE,
  is_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status   ON products(status);

-- PRODUCT VARIANTS (one row per color + size, holds the stock)
CREATE TABLE IF NOT EXISTS product_variants (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color_name VARCHAR(50) NOT NULL,
  color_hex  VARCHAR(7)  NOT NULL,
  size       VARCHAR(10) NOT NULL,
  stock      INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  UNIQUE (product_id, color_name, size)
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);

-- PRODUCT IMAGES -------------------------------------------
CREATE TABLE IF NOT EXISTS product_images (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url  TEXT NOT NULL,
  position   INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id);

-- ORDERS ---------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference     VARCHAR(30) NOT NULL UNIQUE,
  customer_name VARCHAR(150) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  wilaya        VARCHAR(80)  NOT NULL,
  commune       VARCHAR(120) NOT NULL,
  address       TEXT NOT NULL,
  delivery_type VARCHAR(10) NOT NULL
                CHECK (delivery_type IN ('home', 'desk')),
  notes         TEXT,
  subtotal      INTEGER NOT NULL CHECK (subtotal >= 0),
  delivery_fee  INTEGER NOT NULL CHECK (delivery_fee >= 0),
  total         INTEGER NOT NULL CHECK (total >= 0),
  status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_status     ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

-- ORDER ITEMS ----------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   INTEGER REFERENCES products(id) ON DELETE SET NULL,
  variant_id   INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name VARCHAR(150) NOT NULL,
  color        VARCHAR(50)  NOT NULL,
  size         VARCHAR(10)  NOT NULL,
  unit_price   INTEGER NOT NULL CHECK (unit_price >= 0),
  quantity     INTEGER NOT NULL CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- DELIVERY RATES (fee per wilaya) --------------------------
CREATE TABLE IF NOT EXISTS delivery_rates (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  wilaya_code INTEGER NOT NULL UNIQUE CHECK (wilaya_code BETWEEN 1 AND 58),
  wilaya_name VARCHAR(80) NOT NULL,
  home_fee    INTEGER NOT NULL DEFAULT 0 CHECK (home_fee >= 0),
  desk_fee    INTEGER NOT NULL DEFAULT 0 CHECK (desk_fee >= 0)
);

-- SETTINGS (key / value) -----------------------------------
CREATE TABLE IF NOT EXISTS settings (
  key   VARCHAR(80) PRIMARY KEY,
  value TEXT NOT NULL
);

-- NEWSLETTER SUBSCRIBERS -----------------------------------
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email      VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TESTIMONIALS ---------------------------------------------
CREATE TABLE IF NOT EXISTS testimonials (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_name VARCHAR(100) NOT NULL,
  wilaya        VARCHAR(80)  NOT NULL,
  text          TEXT NOT NULL,
  is_visible    BOOLEAN NOT NULL DEFAULT TRUE
);