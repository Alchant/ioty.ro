-- ================================================================
-- Târgul Vrăjit - Romanian Artisan Marketplace Database Schema
-- ================================================================
-- This schema supports a three-sided marketplace (buyers, sellers, admins)
-- with secure RLS policies, comprehensive product management, and analytics.

-- ================================================================
-- ENUMS
-- ================================================================

CREATE TYPE user_role AS ENUM ('buyer', 'seller', 'admin');
CREATE TYPE product_status AS ENUM ('draft', 'pending', 'active', 'rejected');
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'shipped', 'completed', 'disputed', 'refunded', 'cancelled');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
CREATE TYPE refund_status AS ENUM ('pending', 'processing', 'completed', 'failed');
CREATE TYPE admin_action_type AS ENUM ('approve_listing', 'reject_listing', 'ban_user', 'close_account', 'force_refund', 'resolve_dispute');

-- ================================================================
-- CORE TABLES
-- ================================================================

-- Profiles (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  location TEXT,
  is_seller BOOLEAN DEFAULT FALSE,
  is_admin BOOLEAN DEFAULT FALSE,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ, -- soft delete for GDPR
  
  CONSTRAINT username_length CHECK (char_length(username) >= 3 AND char_length(username) <= 30),
  CONSTRAINT username_format CHECK (username ~ '^[a-z0-9_-]+$')
);

-- Categories for products
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  parent_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  image_url TEXT,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT slug_format CHECK (slug ~ '^[a-z0-9-]+$')
);

-- Shops (seller storefronts)
CREATE TABLE shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  banner_url TEXT,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT slug_format CHECK (slug ~ '^[a-z0-9-]+$'),
  CONSTRAINT name_length CHECK (char_length(name) >= 3 AND char_length(name) <= 100)
);

-- Products (listings)
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price_ron DECIMAL(10, 2) NOT NULL CHECK (price_ron >= 0),
  manufacturing_method TEXT,
  stock INTEGER DEFAULT 0 CHECK (stock >= 0),
  delivery_method TEXT,
  delivery_price_ron DECIMAL(10, 2) DEFAULT 0 CHECK (delivery_price_ron >= 0),
  delivery_time_days INTEGER CHECK (delivery_time_days > 0),
  status product_status DEFAULT 'draft',
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  
  CONSTRAINT title_length CHECK (char_length(title) >= 5 AND char_length(title) <= 200),
  CONSTRAINT description_length CHECK (char_length(description) >= 20)
);

-- Product images
CREATE TABLE product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  position INTEGER DEFAULT 0,
  alt_text TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Product tags (for search optimization)
CREATE TABLE product_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(product_id, tag)
);

-- Product-Category mapping (many-to-many)
CREATE TABLE product_categories (
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  PRIMARY KEY (product_id, category_id)
);

-- Product statistics (real-time aggregates)
CREATE TABLE product_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID UNIQUE NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  views_count INTEGER DEFAULT 0,
  clicks_count INTEGER DEFAULT 0,
  purchases_count INTEGER DEFAULT 0,
  favorites_count INTEGER DEFAULT 0,
  average_rating DECIMAL(3, 2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily product analytics (time-series data)
CREATE TABLE product_stats_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  views_count INTEGER DEFAULT 0,
  clicks_count INTEGER DEFAULT 0,
  purchases_count INTEGER DEFAULT 0,
  revenue_ron DECIMAL(10, 2) DEFAULT 0,
  
  UNIQUE(product_id, date)
);

-- Favorites - Items
CREATE TABLE favorites_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, product_id)
);

-- Favorites - Shops
CREATE TABLE favorites_shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, shop_id)
);

-- Shopping carts
CREATE TABLE carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cart items
CREATE TABLE cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_snapshot DECIMAL(10, 2) NOT NULL,
  shipping_price_snapshot DECIMAL(10, 2) NOT NULL,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(cart_id, product_id)
);

-- Orders
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL, -- human-readable order number
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
  status order_status DEFAULT 'pending',
  
  -- Stripe payment info
  stripe_payment_intent_id TEXT,
  stripe_checkout_session_id TEXT,
  
  -- Pricing
  subtotal_ron DECIMAL(10, 2) NOT NULL,
  shipping_total_ron DECIMAL(10, 2) NOT NULL,
  total_ron DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'RON',
  
  -- Shipping address snapshot
  shipping_name TEXT NOT NULL,
  shipping_phone TEXT,
  shipping_address_line1 TEXT NOT NULL,
  shipping_address_line2 TEXT,
  shipping_city TEXT NOT NULL,
  shipping_county TEXT NOT NULL,
  shipping_postal_code TEXT NOT NULL,
  shipping_country TEXT DEFAULT 'RO',
  
  -- Tracking
  tracking_number TEXT,
  shipped_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  
  -- Metadata
  buyer_notes TEXT,
  seller_notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Order items
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  
  -- Snapshot at time of purchase
  product_title TEXT NOT NULL,
  product_image_url TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_ron DECIMAL(10, 2) NOT NULL,
  shipping_price_ron DECIMAL(10, 2) NOT NULL,
  subtotal_ron DECIMAL(10, 2) NOT NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reviews
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  seller_response TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- One review per product per order
  UNIQUE(order_id, product_id)
);

-- Conversations (messaging between buyers and sellers)
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(buyer_id, seller_id, order_id)
);

-- Messages
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT content_length CHECK (char_length(content) > 0 AND char_length(content) <= 5000)
);

-- Listing fees (2 RON per product listing)
CREATE TABLE listing_fees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount_ron DECIMAL(10, 2) NOT NULL DEFAULT 2.00,
  stripe_payment_intent_id TEXT,
  status payment_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

-- Refunds
CREATE TABLE refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  initiated_by_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  stripe_refund_id TEXT,
  amount_ron DECIMAL(10, 2) NOT NULL CHECK (amount_ron > 0),
  reason TEXT,
  status refund_status DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

-- Admin actions log
CREATE TABLE admin_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  action_type admin_action_type NOT NULL,
  target_type TEXT NOT NULL, -- 'product', 'user', 'order', etc.
  target_id UUID NOT NULL,
  reason TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================
-- INDEXES FOR PERFORMANCE
-- ================================================================

-- Profiles
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_profiles_is_seller ON profiles(is_seller) WHERE is_seller = TRUE;
CREATE INDEX idx_profiles_deleted_at ON profiles(deleted_at) WHERE deleted_at IS NULL;

-- Categories
CREATE INDEX idx_categories_slug ON categories(slug);
CREATE INDEX idx_categories_parent_id ON categories(parent_id);
CREATE INDEX idx_categories_is_active ON categories(is_active) WHERE is_active = TRUE;

-- Shops
CREATE INDEX idx_shops_owner_id ON shops(owner_id);
CREATE INDEX idx_shops_slug ON shops(slug);
CREATE INDEX idx_shops_is_active ON shops(is_active) WHERE is_active = TRUE;

-- Products
CREATE INDEX idx_products_shop_id ON products(shop_id);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_created_at ON products(created_at DESC);
CREATE INDEX idx_products_price_ron ON products(price_ron);
CREATE INDEX idx_products_active_listings ON products(status) WHERE status = 'active';
CREATE INDEX idx_products_pending_approval ON products(status) WHERE status = 'pending';

-- Product images
CREATE INDEX idx_product_images_product_id ON product_images(product_id);

-- Product tags (for search)
CREATE INDEX idx_product_tags_product_id ON product_tags(product_id);
CREATE INDEX idx_product_tags_tag ON product_tags(tag);

-- Product categories
CREATE INDEX idx_product_categories_product_id ON product_categories(product_id);
CREATE INDEX idx_product_categories_category_id ON product_categories(category_id);

-- Product stats
CREATE INDEX idx_product_stats_product_id ON product_stats(product_id);

-- Product stats daily
CREATE INDEX idx_product_stats_daily_product_date ON product_stats_daily(product_id, date DESC);

-- Favorites
CREATE INDEX idx_favorites_items_user_id ON favorites_items(user_id);
CREATE INDEX idx_favorites_items_product_id ON favorites_items(product_id);
CREATE INDEX idx_favorites_shops_user_id ON favorites_shops(user_id);
CREATE INDEX idx_favorites_shops_shop_id ON favorites_shops(shop_id);

-- Carts
CREATE INDEX idx_carts_user_id ON carts(user_id);
CREATE INDEX idx_cart_items_cart_id ON cart_items(cart_id);
CREATE INDEX idx_cart_items_product_id ON cart_items(product_id);

-- Orders
CREATE INDEX idx_orders_buyer_id ON orders(buyer_id);
CREATE INDEX idx_orders_shop_id ON orders(shop_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_stripe_payment_intent ON orders(stripe_payment_intent_id);

-- Order items
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- Reviews
CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_reviews_buyer_id ON reviews(buyer_id);
CREATE INDEX idx_reviews_order_id ON reviews(order_id);
CREATE INDEX idx_reviews_created_at ON reviews(created_at DESC);

-- Conversations & Messages
CREATE INDEX idx_conversations_buyer_id ON conversations(buyer_id);
CREATE INDEX idx_conversations_seller_id ON conversations(seller_id);
CREATE INDEX idx_conversations_order_id ON conversations(order_id);
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_unread ON messages(is_read) WHERE is_read = FALSE;

-- Listing fees
CREATE INDEX idx_listing_fees_product_id ON listing_fees(product_id);
CREATE INDEX idx_listing_fees_user_id ON listing_fees(user_id);
CREATE INDEX idx_listing_fees_status ON listing_fees(status);

-- Refunds
CREATE INDEX idx_refunds_order_id ON refunds(order_id);
CREATE INDEX idx_refunds_status ON refunds(status);

-- Admin actions
CREATE INDEX idx_admin_actions_admin_id ON admin_actions(admin_id);
CREATE INDEX idx_admin_actions_target ON admin_actions(target_type, target_id);
CREATE INDEX idx_admin_actions_created_at ON admin_actions(created_at DESC);

-- ================================================================
-- FULL TEXT SEARCH INDEXES
-- ================================================================

-- Products full-text search (Romanian)
CREATE INDEX idx_products_fts ON products USING GIN (
  to_tsvector('romanian', title || ' ' || description)
);

-- Shop full-text search
CREATE INDEX idx_shops_fts ON shops USING GIN (
  to_tsvector('romanian', name || ' ' || COALESCE(description, ''))
);

-- ================================================================
-- TRIGGERS & FUNCTIONS
-- ================================================================

-- Auto-update updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shops_updated_at BEFORE UPDATE ON shops
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_carts_updated_at BEFORE UPDATE ON carts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Generate order number automatically
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT AS $$
BEGIN
  RETURN 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('order_number_seq')::TEXT, 6, '0');
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE order_number_seq;

CREATE OR REPLACE FUNCTION set_order_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_number IS NULL THEN
    NEW.order_number := generate_order_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_order_number_trigger BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION set_order_number();

-- Auto-create cart when user is created
CREATE OR REPLACE FUNCTION create_user_cart()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO carts (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_cart_on_user_creation AFTER INSERT ON profiles
  FOR EACH ROW EXECUTE FUNCTION create_user_cart();

-- Auto-create product stats when product is created
CREATE OR REPLACE FUNCTION create_product_stats()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO product_stats (product_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_stats_on_product_creation AFTER INSERT ON products
  FOR EACH ROW EXECUTE FUNCTION create_product_stats();

-- Update favorites count when favorite is added/removed
CREATE OR REPLACE FUNCTION update_product_favorites_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE product_stats SET favorites_count = favorites_count + 1 WHERE product_id = NEW.product_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE product_stats SET favorites_count = favorites_count - 1 WHERE product_id = OLD.product_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_favorites_count_on_insert AFTER INSERT ON favorites_items
  FOR EACH ROW EXECUTE FUNCTION update_product_favorites_count();

CREATE TRIGGER update_favorites_count_on_delete AFTER DELETE ON favorites_items
  FOR EACH ROW EXECUTE FUNCTION update_product_favorites_count();

-- Update average rating when review is added/updated/deleted
CREATE OR REPLACE FUNCTION update_product_rating()
RETURNS TRIGGER AS $$
DECLARE
  v_product_id UUID;
  v_avg_rating DECIMAL(3,2);
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_product_id := OLD.product_id;
  ELSE
    v_product_id := NEW.product_id;
  END IF;
  
  SELECT AVG(rating)::DECIMAL(3,2) INTO v_avg_rating
  FROM reviews
  WHERE product_id = v_product_id;
  
  UPDATE product_stats
  SET average_rating = COALESCE(v_avg_rating, 0)
  WHERE product_id = v_product_id;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_rating_on_review_change AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_product_rating();

-- Update conversation last_message_at when message is sent
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET last_message_at = NEW.created_at
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_conversation_on_message AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION update_conversation_timestamp();

-- ================================================================
-- HELPER FUNCTIONS FOR RLS
-- ================================================================

-- Check if user is admin
CREATE OR REPLACE FUNCTION is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT is_admin FROM profiles WHERE id = user_id;
$$ LANGUAGE sql SECURITY DEFINER;

-- Check if user owns shop
CREATE OR REPLACE FUNCTION owns_shop(user_id UUID, shop_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS(SELECT 1 FROM shops WHERE id = shop_id AND owner_id = user_id);
$$ LANGUAGE sql SECURITY DEFINER;

-- Check if user is participant in conversation
CREATE OR REPLACE FUNCTION is_conversation_participant(user_id UUID, conversation_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS(
    SELECT 1 FROM conversations
    WHERE id = conversation_id AND (buyer_id = user_id OR seller_id = user_id)
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- ================================================================
-- VIEWS FOR CONVENIENCE
-- ================================================================

-- Active products with shop info
CREATE VIEW active_products_view AS
SELECT 
  p.*,
  s.name as shop_name,
  s.slug as shop_slug,
  s.avatar_url as shop_avatar,
  ps.views_count,
  ps.clicks_count,
  ps.purchases_count,
  ps.favorites_count,
  ps.average_rating
FROM products p
JOIN shops s ON p.shop_id = s.id
JOIN product_stats ps ON p.id = ps.product_id
WHERE p.status = 'active' AND s.is_active = TRUE;

-- Shop analytics view
CREATE VIEW shop_analytics_view AS
SELECT
  s.id as shop_id,
  s.name as shop_name,
  COUNT(DISTINCT p.id) as total_products,
  COUNT(DISTINCT p.id) FILTER (WHERE p.status = 'active') as active_products,
  COUNT(DISTINCT o.id) as total_orders,
  COALESCE(SUM(o.total_ron), 0) as total_revenue_ron,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'completed') as completed_orders,
  AVG(r.rating) as average_shop_rating
FROM shops s
LEFT JOIN products p ON s.id = p.shop_id
LEFT JOIN orders o ON s.id = o.shop_id
LEFT JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN reviews r ON oi.product_id = r.product_id
GROUP BY s.id, s.name;

-- ================================================================
-- SEED DATA (Romanian categories)
-- ================================================================

INSERT INTO categories (name, slug, description, display_order) VALUES
('Bijuterii Artizanale', 'bijuterii-artizanale', 'Podoabe și bijuterii create manual de meșteri pricepuți', 1),
('Ceramică și Olărit', 'ceramica-olarit', 'Ceramică tradițională și obiecte din lut arse în cuptoare de epocă', 2),
('Textile și Cusături', 'textile-cusaturi', 'Ii, carpete, covoare și broderii tradiționale românești', 3),
('Lemn Sculptat', 'lemn-sculptat', 'Obiecte decorative și utilitare din lemn lucrate manual', 4),
('Pictură și Arte Vizuale', 'pictura-arte-vizuale', 'Tablouri, icoane și alte creații artistice pe suport tradițional', 5),
('Meșteșuguri din Metal', 'mestesuguri-metal', 'Fierărie artistică, cuțite, armuri și unelte forjate', 6),
('Cosmetice Naturale', 'cosmetice-naturale', 'Produse de îngrijire din ingrediente naturale și rețete tradiționale', 7),
('Decorațiuni Casa', 'decoratiuni-casa', 'Ornamente, lumânări și obiecte decorative pentru cămin', 8),
('Jucării Handmade', 'jucarii-handmade', 'Jucării din lemn, pluș și materiale naturale', 9),
('Delicatese Artizanale', 'delicatese-artizanale', 'Dulciuri, conserve și preparate culinare tradiționale', 10);

-- ================================================================
-- COMMENTS FOR DOCUMENTATION
-- ================================================================

COMMENT ON TABLE profiles IS 'Extended user profiles linked to Supabase auth.users';
COMMENT ON TABLE shops IS 'Seller storefronts - each seller can have one shop';
COMMENT ON TABLE products IS 'Product listings with approval workflow';
COMMENT ON TABLE orders IS 'Customer orders grouped by shop (one order per shop per checkout)';
COMMENT ON TABLE product_stats IS 'Real-time aggregated statistics per product';
COMMENT ON TABLE product_stats_daily IS 'Time-series analytics for seller dashboards';
COMMENT ON TABLE listing_fees IS 'Tracks 2 RON listing fee payments via Stripe';

COMMENT ON COLUMN products.status IS 'draft -> pending (after fee paid) -> active/rejected (admin decision)';
COMMENT ON COLUMN orders.order_number IS 'Human-readable order identifier like ORD-20251124-000042';
