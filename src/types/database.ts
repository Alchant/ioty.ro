// Database types mirroring Supabase schema
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// Enums
export type UserRole = 'buyer' | 'seller' | 'admin';
export type ProductStatus = 'draft' | 'pending' | 'active' | 'rejected';
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'disputed' | 'refunded' | 'cancelled';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';
export type RefundStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type AdminActionType = 'approve_listing' | 'reject_listing' | 'ban_user' | 'close_account' | 'force_refund' | 'resolve_dispute';

// Database Tables
export interface Profile {
  id: string;
  display_name: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  is_seller: boolean;
  is_admin: boolean;
  phone: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Shop {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  banner_url: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  title: string;
  description: string;
  price_ron: number;
  manufacturing_method: string | null;
  stock: number;
  delivery_method: string | null;
  delivery_price_ron: number;
  delivery_time_days: number | null;
  status: ProductStatus;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  position: number;
  alt_text: string | null;
  created_at: string;
}

export interface ProductTag {
  id: string;
  product_id: string;
  tag: string;
  created_at: string;
}

export interface ProductStats {
  id: string;
  product_id: string;
  views_count: number;
  clicks_count: number;
  purchases_count: number;
  favorites_count: number;
  average_rating: number;
  updated_at: string;
}

export interface ProductStatsDaily {
  id: string;
  product_id: string;
  date: string;
  views_count: number;
  clicks_count: number;
  purchases_count: number;
  revenue_ron: number;
}

export interface FavoriteItem {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
}

export interface FavoriteShop {
  id: string;
  user_id: string;
  shop_id: string;
  created_at: string;
}

export interface Cart {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
  unit_price_snapshot: number;
  shipping_price_snapshot: number;
  added_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  buyer_id: string;
  shop_id: string;
  status: OrderStatus;
  stripe_payment_intent_id: string | null;
  stripe_checkout_session_id: string | null;
  subtotal_ron: number;
  shipping_total_ron: number;
  total_ron: number;
  currency: string;
  shipping_name: string;
  shipping_phone: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_county: string;
  shipping_postal_code: string;
  shipping_country: string;
  tracking_number: string | null;
  shipped_at: string | null;
  completed_at: string | null;
  buyer_notes: string | null;
  seller_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_title: string;
  product_image_url: string | null;
  quantity: number;
  unit_price_ron: number;
  shipping_price_ron: number;
  subtotal_ron: number;
  created_at: string;
}

export interface Review {
  id: string;
  order_id: string;
  product_id: string;
  buyer_id: string;
  rating: number;
  comment: string | null;
  seller_response: string | null;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  buyer_id: string;
  seller_id: string;
  order_id: string | null;
  product_id: string | null;
  last_message_at: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface ListingFee {
  id: string;
  product_id: string;
  shop_id: string;
  user_id: string;
  amount_ron: number;
  stripe_payment_intent_id: string | null;
  status: PaymentStatus;
  created_at: string;
  paid_at: string | null;
}

export interface Refund {
  id: string;
  order_id: string;
  initiated_by_user_id: string;
  stripe_refund_id: string | null;
  amount_ron: number;
  reason: string | null;
  status: RefundStatus;
  admin_notes: string | null;
  created_at: string;
  processed_at: string | null;
}

export interface AdminAction {
  id: string;
  admin_id: string;
  action_type: AdminActionType;
  target_type: string;
  target_id: string;
  reason: string | null;
  metadata: Json | null;
  created_at: string;
}

// Extended types with relations
export interface ProductWithDetails extends Product {
  shop: Shop;
  images: ProductImage[];
  tags: ProductTag[];
  categories: Category[];
  stats: ProductStats;
}

export interface OrderWithDetails extends Order {
  items: OrderItem[];
  shop: Shop;
  buyer: Profile;
}

export interface CartItemWithProduct extends CartItem {
  product: Product & {
    images: ProductImage[];
    shop: Shop;
  };
}

// API Response types
export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Search/Filter types
export interface ProductFilters {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  location?: string;
  tags?: string[];
  sortBy?: 'relevance' | 'newest' | 'price_asc' | 'price_desc' | 'popular';
  search?: string;
}

export interface ShopAnalytics {
  shop_id: string;
  shop_name: string;
  total_products: number;
  active_products: number;
  total_orders: number;
  total_revenue_ron: number;
  completed_orders: number;
  average_shop_rating: number;
}

// Form types for client-side validation
export interface ProductFormData {
  title: string;
  description: string;
  price_ron: number;
  manufacturing_method: string;
  stock: number;
  delivery_method: string;
  delivery_price_ron: number;
  delivery_time_days: number;
  category_ids: string[];
  tags: string[];
  images: File[];
}

export interface ShippingAddress {
  name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  county: string;
  postal_code: string;
  country: string;
}

export interface CheckoutData {
  shipping_address: ShippingAddress;
  buyer_notes?: string;
}
