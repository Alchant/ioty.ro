import { z } from 'zod';

// Profile validation
export const profileSchema = z.object({
  display_name: z.string().min(2, 'Numele trebuie să conțină cel puțin 2 caractere').max(100),
  username: z.string().min(3).max(30).regex(/^[a-z0-9_-]+$/, 'Username-ul poate conține doar litere mici, cifre, - și _'),
  bio: z.string().max(500).optional(),
  location: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
});

// Shop validation
export const shopSchema = z.object({
  name: z.string().min(3, 'Numele atelierului trebuie să conțină cel puțin 3 caractere').max(100),
  slug: z.string().min(3).max(100).regex(/^[a-z0-9-]+$/, 'URL-ul poate conține doar litere mici, cifre și -'),
  description: z.string().max(2000).optional(),
});

// Product validation
export const productSchema = z.object({
  title: z.string().min(5, 'Titlul trebuie să conțină cel puțin 5 caractere').max(200),
  description: z.string().min(20, 'Descrierea trebuie să conțină cel puțin 20 caractere').max(5000),
  price_ron: z.number().min(1, 'Prețul minim este 1 RON').max(100000),
  manufacturing_method: z.string().max(200).optional(),
  stock: z.number().int().min(0, 'Stocul nu poate fi negativ'),
  delivery_method: z.string().max(200).optional(),
  delivery_price_ron: z.number().min(0).max(1000),
  delivery_time_days: z.number().int().min(1).max(365).optional(),
  category_ids: z.array(z.string().uuid()).min(1, 'Selectați cel puțin o categorie'),
  tags: z.array(z.string().max(50)).max(20),
});

// Shipping address validation
export const shippingAddressSchema = z.object({
  name: z.string().min(2, 'Numele trebuie să conțină cel puțin 2 caractere'),
  phone: z.string().min(10, 'Numărul de telefon trebuie să conțină cel puțin 10 cifre'),
  address_line1: z.string().min(5, 'Adresa trebuie să conțină cel puțin 5 caractere'),
  address_line2: z.string().optional(),
  city: z.string().min(2, 'Orașul este obligatoriu'),
  county: z.string().min(2, 'Județul este obligatoriu'),
  postal_code: z.string().min(6, 'Codul poștal trebuie să conțină cel puțin 6 caractere'),
  country: z.string().length(2).default('RO'),
});

// Review validation
export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

// Message validation
export const messageSchema = z.object({
  content: z.string().min(1).max(5000, 'Mesajul este prea lung'),
});

// Refund request validation
export const refundRequestSchema = z.object({
  order_id: z.string().uuid(),
  amount_ron: z.number().positive(),
  reason: z.string().min(10, 'Motivul trebuie să conțină cel puțin 10 caractere').max(1000),
});

// Search/filter validation
export const productFiltersSchema = z.object({
  category: z.string().optional(),
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().min(0).optional(),
  location: z.string().optional(),
  tags: z.array(z.string()).optional(),
  sortBy: z.enum(['relevance', 'newest', 'price_asc', 'price_desc', 'popular']).default('relevance'),
  search: z.string().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(24),
});
