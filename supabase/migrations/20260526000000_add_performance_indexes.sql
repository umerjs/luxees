-- Performance indexes for common query patterns
-- Run: Check existing indexes first, then create missing ones

-- Orders
CREATE INDEX IF NOT EXISTS idx_orders_user_id
  ON orders(user_id);

CREATE INDEX IF NOT EXISTS idx_orders_status
  ON orders(status);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
  ON orders(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_status_created
  ON orders(status, created_at DESC);

-- Products
CREATE INDEX IF NOT EXISTS idx_products_category_id
  ON products(category_id);

CREATE INDEX IF NOT EXISTS idx_products_is_active
  ON products(is_active);

CREATE INDEX IF NOT EXISTS idx_products_created_at
  ON products(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_price
  ON products(price);

-- Order items
CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON order_items(order_id);

CREATE INDEX IF NOT EXISTS idx_order_items_product_id
  ON order_items(product_id);

-- User roles (auth performance)
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id
  ON user_roles(user_id);

-- Inventory
CREATE INDEX IF NOT EXISTS idx_inventory_product_id
  ON inventory(product_id);

-- Reviews
CREATE INDEX IF NOT EXISTS idx_reviews_product_id
  ON reviews(product_id);

CREATE INDEX IF NOT EXISTS idx_reviews_user_id
  ON reviews(user_id);

-- Abandoned carts
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_user_id
  ON abandoned_carts(user_id);
