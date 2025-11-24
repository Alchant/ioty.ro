-- ================================================================
-- HELPER FUNCTIONS FOR API AND WEBHOOKS
-- ================================================================

-- Increment product views count
CREATE OR REPLACE FUNCTION increment_product_views(product_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE product_stats
  SET views_count = views_count + 1,
      updated_at = NOW()
  WHERE product_stats.product_id = increment_product_views.product_id;
  
  -- Also update daily stats
  INSERT INTO product_stats_daily (product_id, date, views_count)
  VALUES (product_id, CURRENT_DATE, 1)
  ON CONFLICT (product_id, date)
  DO UPDATE SET views_count = product_stats_daily.views_count + 1;
END;
$$ LANGUAGE plpgsql;

-- Increment product clicks count
CREATE OR REPLACE FUNCTION increment_product_clicks(product_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE product_stats
  SET clicks_count = clicks_count + 1,
      updated_at = NOW()
  WHERE product_stats.product_id = increment_product_clicks.product_id;
  
  -- Also update daily stats
  INSERT INTO product_stats_daily (product_id, date, clicks_count)
  VALUES (product_id, CURRENT_DATE, 1)
  ON CONFLICT (product_id, date)
  DO UPDATE SET clicks_count = product_stats_daily.clicks_count + 1;
END;
$$ LANGUAGE plpgsql;

-- Increment product purchases count
CREATE OR REPLACE FUNCTION increment_product_purchases(product_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE product_stats
  SET purchases_count = purchases_count + 1,
      updated_at = NOW()
  WHERE product_stats.product_id = increment_product_purchases.product_id;
END;
$$ LANGUAGE plpgsql;

-- Reduce product stock after purchase
CREATE OR REPLACE FUNCTION reduce_product_stock(product_id UUID, quantity INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE products
  SET stock = stock - quantity,
      updated_at = NOW()
  WHERE products.id = reduce_product_stock.product_id
    AND stock >= quantity;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient stock for product %', product_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Update daily product stats (upsert)
CREATE OR REPLACE FUNCTION update_daily_product_stats(
  product_id UUID,
  date DATE,
  revenue DECIMAL DEFAULT 0,
  purchases INTEGER DEFAULT 0
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO product_stats_daily (product_id, date, revenue_ron, purchases_count)
  VALUES (product_id, date, revenue, purchases)
  ON CONFLICT (product_id, date)
  DO UPDATE SET
    revenue_ron = product_stats_daily.revenue_ron + EXCLUDED.revenue_ron,
    purchases_count = product_stats_daily.purchases_count + EXCLUDED.purchases_count;
END;
$$ LANGUAGE plpgsql;

-- Get shop analytics
CREATE OR REPLACE FUNCTION get_shop_analytics(
  shop_id_param UUID,
  start_date DATE DEFAULT NULL,
  end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  total_products INTEGER,
  active_products INTEGER,
  total_orders INTEGER,
  total_revenue_ron DECIMAL,
  completed_orders INTEGER,
  average_rating DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(DISTINCT p.id)::INTEGER as total_products,
    COUNT(DISTINCT p.id) FILTER (WHERE p.status = 'active')::INTEGER as active_products,
    COUNT(DISTINCT o.id)::INTEGER as total_orders,
    COALESCE(SUM(o.total_ron), 0)::DECIMAL as total_revenue_ron,
    COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'completed')::INTEGER as completed_orders,
    COALESCE(AVG(ps.average_rating), 0)::DECIMAL as average_rating
  FROM shops s
  LEFT JOIN products p ON s.id = p.shop_id
  LEFT JOIN orders o ON s.id = o.shop_id
    AND (start_date IS NULL OR o.created_at >= start_date)
    AND (end_date IS NULL OR o.created_at <= end_date)
  LEFT JOIN product_stats ps ON p.id = ps.product_id
  WHERE s.id = shop_id_param
  GROUP BY s.id;
END;
$$ LANGUAGE plpgsql;

-- Search products with full-text search
CREATE OR REPLACE FUNCTION search_products(
  search_query TEXT,
  category_id_param UUID DEFAULT NULL,
  min_price DECIMAL DEFAULT NULL,
  max_price DECIMAL DEFAULT NULL,
  limit_param INTEGER DEFAULT 24,
  offset_param INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  price_ron DECIMAL,
  shop_id UUID,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.title,
    p.description,
    p.price_ron,
    p.shop_id,
    p.created_at
  FROM products p
  LEFT JOIN product_categories pc ON p.id = pc.product_id
  WHERE p.status = 'active'
    AND (search_query IS NULL OR
         to_tsvector('romanian', p.title || ' ' || p.description) @@ plainto_tsquery('romanian', search_query))
    AND (category_id_param IS NULL OR pc.category_id = category_id_param)
    AND (min_price IS NULL OR p.price_ron >= min_price)
    AND (max_price IS NULL OR p.price_ron <= max_price)
  ORDER BY p.created_at DESC
  LIMIT limit_param
  OFFSET offset_param;
END;
$$ LANGUAGE plpgsql;

-- Get unread message count for user
CREATE OR REPLACE FUNCTION get_unread_message_count(user_id_param UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM messages m
    JOIN conversations c ON m.conversation_id = c.id
    WHERE (c.buyer_id = user_id_param OR c.seller_id = user_id_param)
      AND m.sender_id != user_id_param
      AND m.is_read = FALSE
  );
END;
$$ LANGUAGE plpgsql;

-- Mark conversation messages as read
CREATE OR REPLACE FUNCTION mark_conversation_as_read(
  conversation_id_param UUID,
  user_id_param UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE messages
  SET is_read = TRUE
  WHERE conversation_id = conversation_id_param
    AND sender_id != user_id_param
    AND is_read = FALSE;
END;
$$ LANGUAGE plpgsql;

-- GDPR: Anonymize user data (soft delete)
CREATE OR REPLACE FUNCTION anonymize_user_profile(user_id_param UUID)
RETURNS VOID AS $$
BEGIN
  -- Anonymize profile
  UPDATE profiles
  SET
    display_name = 'Utilizator șters',
    username = 'deleted_' || gen_random_uuid(),
    avatar_url = NULL,
    bio = NULL,
    location = NULL,
    phone = NULL,
    deleted_at = NOW()
  WHERE id = user_id_param;
  
  -- Anonymize reviews (keep rating but remove comment)
  UPDATE reviews
  SET comment = NULL
  WHERE buyer_id = user_id_param;
  
  -- Keep orders for transactional integrity but anonymize address
  UPDATE orders
  SET
    shipping_name = 'Anonim',
    shipping_phone = NULL,
    buyer_notes = NULL
  WHERE buyer_id = user_id_param;
END;
$$ LANGUAGE plpgsql;
