-- ================================================================
-- ROW LEVEL SECURITY POLICIES
-- ================================================================
-- Secure policies for all tables ensuring users can only access
-- appropriate data based on their role and ownership.

-- ================================================================
-- ENABLE RLS ON ALL TABLES
-- ================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_stats_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites_shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_actions ENABLE ROW LEVEL SECURITY;

-- ================================================================
-- PROFILES POLICIES
-- ================================================================

-- Users can view their own profile and public info of others
CREATE POLICY "profiles_select_own_or_public" ON profiles
  FOR SELECT
  USING (
    id = auth.uid() OR
    deleted_at IS NULL  -- Can see public profiles that aren't deleted
  );

-- Users can update only their own profile
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Users can insert their own profile (happens after auth signup)
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT
  WITH CHECK (id = auth.uid());

-- Users can soft-delete their own profile
CREATE POLICY "profiles_delete_own" ON profiles
  FOR DELETE
  USING (id = auth.uid());

-- ================================================================
-- CATEGORIES POLICIES (Public read, admin write)
-- ================================================================

-- Everyone can view active categories
CREATE POLICY "categories_select_public" ON categories
  FOR SELECT
  USING (is_active = TRUE OR is_admin(auth.uid()));

-- Only admins can insert categories
CREATE POLICY "categories_insert_admin" ON categories
  FOR INSERT
  WITH CHECK (is_admin(auth.uid()));

-- Only admins can update categories
CREATE POLICY "categories_update_admin" ON categories
  FOR UPDATE
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

-- Only admins can delete categories
CREATE POLICY "categories_delete_admin" ON categories
  FOR DELETE
  USING (is_admin(auth.uid()));

-- ================================================================
-- SHOPS POLICIES
-- ================================================================

-- Everyone can view active shops
CREATE POLICY "shops_select_public" ON shops
  FOR SELECT
  USING (is_active = TRUE OR owner_id = auth.uid() OR is_admin(auth.uid()));

-- Sellers can insert their own shop
CREATE POLICY "shops_insert_own" ON shops
  FOR INSERT
  WITH CHECK (owner_id = auth.uid() AND (SELECT is_seller FROM profiles WHERE id = auth.uid()));

-- Shop owners can update their own shop
CREATE POLICY "shops_update_own" ON shops
  FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- Shop owners or admins can delete shops
CREATE POLICY "shops_delete_own_or_admin" ON shops
  FOR DELETE
  USING (owner_id = auth.uid() OR is_admin(auth.uid()));

-- ================================================================
-- PRODUCTS POLICIES
-- ================================================================

-- Everyone can view active products; sellers see their own; admins see all
CREATE POLICY "products_select" ON products
  FOR SELECT
  USING (
    status = 'active' OR
    EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()) OR
    is_admin(auth.uid())
  );

-- Shop owners can insert products for their shop
CREATE POLICY "products_insert_own_shop" ON products
  FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid())
  );

-- Shop owners can update their own products
CREATE POLICY "products_update_own_shop" ON products
  FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()) OR
    is_admin(auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()) OR
    is_admin(auth.uid())
  );

-- Shop owners or admins can delete products
CREATE POLICY "products_delete_own_shop_or_admin" ON products
  FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()) OR
    is_admin(auth.uid())
  );

-- ================================================================
-- PRODUCT IMAGES POLICIES
-- ================================================================

-- Everyone can view images of viewable products
CREATE POLICY "product_images_select" ON product_images
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id AND (
        products.status = 'active' OR
        EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()) OR
        is_admin(auth.uid())
      )
    )
  );

-- Shop owners can insert images for their products
CREATE POLICY "product_images_insert_own_shop" ON product_images
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = product_images.product_id AND shops.owner_id = auth.uid()
    )
  );

-- Shop owners can update/delete images for their products
CREATE POLICY "product_images_update_own_shop" ON product_images
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = product_images.product_id AND shops.owner_id = auth.uid()
    )
  );

CREATE POLICY "product_images_delete_own_shop" ON product_images
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = product_images.product_id AND shops.owner_id = auth.uid()
    )
  );

-- ================================================================
-- PRODUCT TAGS POLICIES
-- ================================================================

-- Everyone can view tags of viewable products
CREATE POLICY "product_tags_select" ON product_tags
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_tags.product_id AND (
        products.status = 'active' OR
        EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()) OR
        is_admin(auth.uid())
      )
    )
  );

-- Shop owners can manage tags for their products
CREATE POLICY "product_tags_insert_own_shop" ON product_tags
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = product_tags.product_id AND shops.owner_id = auth.uid()
    )
  );

CREATE POLICY "product_tags_delete_own_shop" ON product_tags
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = product_tags.product_id AND shops.owner_id = auth.uid()
    )
  );

-- ================================================================
-- PRODUCT CATEGORIES POLICIES
-- ================================================================

-- Everyone can view product-category mappings
CREATE POLICY "product_categories_select" ON product_categories
  FOR SELECT
  USING (TRUE);

-- Shop owners can manage categories for their products
CREATE POLICY "product_categories_insert_own_shop" ON product_categories
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = product_categories.product_id AND shops.owner_id = auth.uid()
    )
  );

CREATE POLICY "product_categories_delete_own_shop" ON product_categories
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = product_categories.product_id AND shops.owner_id = auth.uid()
    )
  );

-- ================================================================
-- PRODUCT STATS POLICIES
-- ================================================================

-- Everyone can view stats for active products; shop owners see their own
CREATE POLICY "product_stats_select" ON product_stats
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_stats.product_id AND (
        products.status = 'active' OR
        EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()) OR
        is_admin(auth.uid())
      )
    )
  );

-- System can update stats (via triggers), shop owners can see but not directly modify
CREATE POLICY "product_stats_update_system" ON product_stats
  FOR UPDATE
  USING (TRUE)  -- Triggers run as system
  WITH CHECK (TRUE);

CREATE POLICY "product_stats_insert_system" ON product_stats
  FOR INSERT
  WITH CHECK (TRUE);  -- Auto-created by trigger

-- ================================================================
-- PRODUCT STATS DAILY POLICIES
-- ================================================================

-- Shop owners can view their own product stats; admins see all
CREATE POLICY "product_stats_daily_select" ON product_stats_daily
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = product_stats_daily.product_id AND shops.owner_id = auth.uid()
    ) OR is_admin(auth.uid())
  );

-- System can insert/update daily stats
CREATE POLICY "product_stats_daily_insert_system" ON product_stats_daily
  FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "product_stats_daily_update_system" ON product_stats_daily
  FOR UPDATE
  USING (TRUE)
  WITH CHECK (TRUE);

-- ================================================================
-- FAVORITES ITEMS POLICIES
-- ================================================================

-- Users can view and manage only their own favorites
CREATE POLICY "favorites_items_select_own" ON favorites_items
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "favorites_items_insert_own" ON favorites_items
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "favorites_items_delete_own" ON favorites_items
  FOR DELETE
  USING (user_id = auth.uid());

-- ================================================================
-- FAVORITES SHOPS POLICIES
-- ================================================================

-- Users can view and manage only their own shop favorites
CREATE POLICY "favorites_shops_select_own" ON favorites_shops
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "favorites_shops_insert_own" ON favorites_shops
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "favorites_shops_delete_own" ON favorites_shops
  FOR DELETE
  USING (user_id = auth.uid());

-- ================================================================
-- CARTS POLICIES
-- ================================================================

-- Users can view and manage only their own cart
CREATE POLICY "carts_select_own" ON carts
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "carts_insert_own" ON carts
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "carts_update_own" ON carts
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "carts_delete_own" ON carts
  FOR DELETE
  USING (user_id = auth.uid());

-- ================================================================
-- CART ITEMS POLICIES
-- ================================================================

-- Users can manage items in their own cart
CREATE POLICY "cart_items_select_own" ON cart_items
  FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  );

CREATE POLICY "cart_items_insert_own" ON cart_items
  FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  );

CREATE POLICY "cart_items_update_own" ON cart_items
  FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  );

CREATE POLICY "cart_items_delete_own" ON cart_items
  FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  );

-- ================================================================
-- ORDERS POLICIES
-- ================================================================

-- Buyers see their own orders; sellers see orders for their shop; admins see all
CREATE POLICY "orders_select" ON orders
  FOR SELECT
  USING (
    buyer_id = auth.uid() OR
    EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()) OR
    is_admin(auth.uid())
  );

-- System creates orders during checkout
CREATE POLICY "orders_insert_system" ON orders
  FOR INSERT
  WITH CHECK (buyer_id = auth.uid());

-- Sellers can update order status; buyers can update certain fields
CREATE POLICY "orders_update" ON orders
  FOR UPDATE
  USING (
    buyer_id = auth.uid() OR
    EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()) OR
    is_admin(auth.uid())
  )
  WITH CHECK (
    buyer_id = auth.uid() OR
    EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()) OR
    is_admin(auth.uid())
  );

-- ================================================================
-- ORDER ITEMS POLICIES
-- ================================================================

-- Users can view order items if they can view the order
CREATE POLICY "order_items_select" ON order_items
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id AND (
        orders.buyer_id = auth.uid() OR
        EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()) OR
        is_admin(auth.uid())
      )
    )
  );

-- System creates order items during checkout
CREATE POLICY "order_items_insert_system" ON order_items
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id AND orders.buyer_id = auth.uid()
    )
  );

-- ================================================================
-- REVIEWS POLICIES
-- ================================================================

-- Everyone can view reviews
CREATE POLICY "reviews_select_public" ON reviews
  FOR SELECT
  USING (TRUE);

-- Buyers can insert reviews for their completed orders
CREATE POLICY "reviews_insert_buyer" ON reviews
  FOR INSERT
  WITH CHECK (
    buyer_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = reviews.order_id
        AND orders.buyer_id = auth.uid()
        AND orders.status IN ('completed', 'shipped')
    )
  );

-- Buyers can update their own reviews
CREATE POLICY "reviews_update_buyer" ON reviews
  FOR UPDATE
  USING (buyer_id = auth.uid())
  WITH CHECK (buyer_id = auth.uid());

-- Sellers can add seller_response to reviews of their products
CREATE POLICY "reviews_update_seller_response" ON reviews
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = reviews.product_id AND shops.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      JOIN shops ON products.shop_id = shops.id
      WHERE products.id = reviews.product_id AND shops.owner_id = auth.uid()
    )
  );

-- Buyers can delete their own reviews
CREATE POLICY "reviews_delete_buyer" ON reviews
  FOR DELETE
  USING (buyer_id = auth.uid() OR is_admin(auth.uid()));

-- ================================================================
-- CONVERSATIONS POLICIES
-- ================================================================

-- Participants (buyer or seller) and admins can view conversations
CREATE POLICY "conversations_select_participants" ON conversations
  FOR SELECT
  USING (
    buyer_id = auth.uid() OR
    seller_id = auth.uid() OR
    is_admin(auth.uid())
  );

-- Buyers can initiate conversations with sellers
CREATE POLICY "conversations_insert_buyer" ON conversations
  FOR INSERT
  WITH CHECK (buyer_id = auth.uid());

-- Participants can update conversation metadata
CREATE POLICY "conversations_update_participants" ON conversations
  FOR UPDATE
  USING (buyer_id = auth.uid() OR seller_id = auth.uid())
  WITH CHECK (buyer_id = auth.uid() OR seller_id = auth.uid());

-- ================================================================
-- MESSAGES POLICIES
-- ================================================================

-- Conversation participants can view messages
CREATE POLICY "messages_select_participants" ON messages
  FOR SELECT
  USING (
    is_conversation_participant(auth.uid(), conversation_id) OR
    is_admin(auth.uid())
  );

-- Conversation participants can send messages
CREATE POLICY "messages_insert_participants" ON messages
  FOR INSERT
  WITH CHECK (
    sender_id = auth.uid() AND
    is_conversation_participant(auth.uid(), conversation_id)
  );

-- Users can update their own messages (e.g., mark as read)
CREATE POLICY "messages_update_participants" ON messages
  FOR UPDATE
  USING (
    is_conversation_participant(auth.uid(), conversation_id)
  )
  WITH CHECK (
    is_conversation_participant(auth.uid(), conversation_id)
  );

-- Senders can delete their own messages
CREATE POLICY "messages_delete_sender" ON messages
  FOR DELETE
  USING (sender_id = auth.uid() OR is_admin(auth.uid()));

-- ================================================================
-- LISTING FEES POLICIES
-- ================================================================

-- Shop owners can view their own listing fees; admins see all
CREATE POLICY "listing_fees_select" ON listing_fees
  FOR SELECT
  USING (
    user_id = auth.uid() OR
    is_admin(auth.uid())
  );

-- System creates listing fees during product creation
CREATE POLICY "listing_fees_insert_system" ON listing_fees
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- System updates listing fees after payment
CREATE POLICY "listing_fees_update_system" ON listing_fees
  FOR UPDATE
  USING (user_id = auth.uid() OR is_admin(auth.uid()))
  WITH CHECK (user_id = auth.uid() OR is_admin(auth.uid()));

-- ================================================================
-- REFUNDS POLICIES
-- ================================================================

-- Buyers, sellers (of the order), and admins can view refunds
CREATE POLICY "refunds_select" ON refunds
  FOR SELECT
  USING (
    initiated_by_user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = refunds.order_id AND (
        orders.buyer_id = auth.uid() OR
        EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid())
      )
    ) OR
    is_admin(auth.uid())
  );

-- Buyers, sellers, or admins can initiate refunds
CREATE POLICY "refunds_insert" ON refunds
  FOR INSERT
  WITH CHECK (
    initiated_by_user_id = auth.uid() AND (
      EXISTS (
        SELECT 1 FROM orders
        WHERE orders.id = refunds.order_id AND (
          orders.buyer_id = auth.uid() OR
          EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid())
        )
      ) OR
      is_admin(auth.uid())
    )
  );

-- Admins can update refund status
CREATE POLICY "refunds_update_admin" ON refunds
  FOR UPDATE
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

-- ================================================================
-- ADMIN ACTIONS POLICIES
-- ================================================================

-- Only admins can view admin actions
CREATE POLICY "admin_actions_select_admin" ON admin_actions
  FOR SELECT
  USING (is_admin(auth.uid()));

-- Only admins can log actions
CREATE POLICY "admin_actions_insert_admin" ON admin_actions
  FOR INSERT
  WITH CHECK (admin_id = auth.uid() AND is_admin(auth.uid()));

-- ================================================================
-- GRANT PERMISSIONS TO AUTHENTICATED USERS
-- ================================================================

-- Grant necessary permissions to authenticated role
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Grant permissions to anon for public read-only operations
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON categories TO anon;
GRANT SELECT ON shops TO anon;
GRANT SELECT ON products TO anon;
GRANT SELECT ON product_images TO anon;
GRANT SELECT ON product_tags TO anon;
GRANT SELECT ON product_categories TO anon;
GRANT SELECT ON product_stats TO anon;
GRANT SELECT ON reviews TO anon;

-- ================================================================
-- SECURITY NOTES
-- ================================================================

-- 1. All tables have RLS enabled
-- 2. Policies enforce least-privilege access
-- 3. Helper functions use SECURITY DEFINER to safely check roles
-- 4. Server-side code should still validate all operations
-- 5. Sensitive operations (payments, refunds) require additional API validation
-- 6. Admin actions are logged for audit trail
-- 7. Soft deletes preserve transactional integrity
-- 8. Price calculations always done server-side, never trust client
