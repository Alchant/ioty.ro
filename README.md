# 🏰 Târgul Vrăjit - Romanian Artisan Marketplace

A full-stack, three-sided marketplace built with Next.js, Supabase, and Stripe, designed specifically for Romanian crafters and artisans. This platform connects **buyers**, **sellers**, and **admins** in a medieval/fantasy-themed environment with comprehensive e-commerce functionality.

## 🎯 Overview

**Târgul Vrăjit** (The Enchanted Market) is a production-ready marketplace that enables:

- **Buyers** to browse, search, favorite, purchase, and review handmade Romanian products
- **Sellers** to create shops, list products, manage orders, and track analytics
- **Admins** to moderate listings, manage users, and oversee marketplace operations

All UI text is in **Romanian** with a medieval/fantasy tone, optimized for SEO and AEO around Romanian handmade/crafting keywords.

## ✨ Key Features

### For Buyers
- 🔍 Advanced product search with filters (category, price, location, tags)
- ❤️ Favorites (products and shops)
- 🛒 Shopping cart with multi-seller support
- 💳 Secure Stripe checkout
- 📦 Order tracking and history
- ⭐ Product reviews (after purchase)
- 💬 Direct messaging with sellers
- 🔐 GDPR-compliant account deletion

### For Sellers
- 🏪 Personal shop with customizable branding
- 📝 Product listing management (draft → pending → active workflow)
- 💰 2 RON listing fee via Stripe
- 📊 Analytics dashboard (views, clicks, purchases, revenue)
- 📈 Daily, monthly, quarterly, yearly sales reports
- 📮 Order management (mark as shipped, add tracking)
- 💸 Refund processing
- 💬 Customer messaging inbox

### For Admins
- ✅ Approve/reject product listings
- 👥 User account management
- 🔒 Ban/close accounts (with data preservation)
- 💰 Force refunds and dispute resolution
- 📊 Marketplace-wide analytics
- 📝 Admin action logging

## 🏗️ Architecture

### Tech Stack
- **Framework**: Next.js 14+ (App Router) with TypeScript
- **Database**: Supabase (PostgreSQL + Auth + RLS + Storage)
- **Payments**: Stripe (checkout, listing fees, refunds)
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **Authentication**: Supabase Auth (email/password + Google OAuth)

### Project Structure
```
ioty.ro/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes
│   │   │   ├── cart/          # Cart management
│   │   │   ├── checkout/      # Stripe checkout
│   │   │   ├── products/      # Product CRUD
│   │   │   ├── listing-fee/   # Listing fee payments
│   │   │   └── webhooks/      # Stripe webhooks
│   │   ├── produse/           # Product pages
│   │   ├── layout.tsx         # Root layout with SEO
│   │   └── page.tsx           # Homepage
│   ├── components/            # React components
│   ├── lib/                   # Utilities
│   │   ├── supabase.ts       # Supabase clients
│   │   ├── stripe.ts         # Stripe utilities
│   │   ├── validations.ts    # Zod schemas
│   │   ├── utils.ts          # Helper functions
│   │   └── seo.ts            # SEO utilities
│   └── types/                 # TypeScript types
│       └── database.ts        # Database types
├── supabase/
│   ├── schema.sql             # Complete database schema
│   ├── rls-policies.sql       # Row Level Security
│   └── functions.sql          # Helper functions
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── .env.example
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A Supabase account
- A Stripe account
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/ioty.ro.git
cd ioty.ro
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. In the SQL Editor, run the following scripts **in order**:
   - `supabase/schema.sql` - Creates tables, enums, indexes
   - `supabase/rls-policies.sql` - Enables RLS and creates policies
   - `supabase/functions.sql` - Creates helper functions

3. Enable Google OAuth (optional):
   - Go to Authentication → Providers
   - Enable Google provider
   - Add credentials from Google Cloud Console

4. Set up Storage buckets:
   - Create a `product-images` bucket (public)
   - Create a `shop-images` bucket (public)
   - Create an `avatars` bucket (public)

### 4. Set Up Stripe

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Get your API keys from Dashboard → Developers → API keys
3. Set up webhooks:
   ```bash
   # Install Stripe CLI
   brew install stripe/stripe-cli/stripe
   
   # Login
   stripe login
   
   # Forward webhooks to local development
   npm run stripe:listen
   ```
4. Add webhook endpoint in production:
   - URL: `https://yourdomain.com/api/webhooks/stripe`
   - Events: `payment_intent.succeeded`, `checkout.session.completed`, `charge.refunded`

### 5. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
LISTING_FEE_AMOUNT=2.00
```

### 6. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📊 Database Schema

### Core Tables
- **profiles** - Extended user profiles (linked to Supabase auth)
- **categories** - Product categories
- **shops** - Seller storefronts
- **products** - Product listings with approval workflow
- **product_images** - Product photo gallery
- **product_tags** - Search tags
- **product_stats** - Real-time analytics
- **product_stats_daily** - Time-series data
- **favorites_items** / **favorites_shops** - User favorites
- **carts** / **cart_items** - Shopping cart
- **orders** / **order_items** - Purchase orders
- **reviews** - Product reviews
- **conversations** / **messages** - Buyer-seller messaging
- **listing_fees** - 2 RON listing fee tracking
- **refunds** - Refund requests
- **admin_actions** - Admin activity log

### Security
All tables have Row Level Security (RLS) enabled with policies ensuring:
- Users can only access their own sensitive data
- Public data is readable by everyone
- Shop owners can manage their own products
- Admins have elevated permissions
- Server-side validation mirrors RLS policies

## 💳 Payment Flows

### Listing Fee (2 RON)
1. Seller creates product (status: `draft`)
2. Frontend calls `/api/listing-fee/create-payment-intent`
3. Stripe Payment Intent created, stored in `listing_fees`
4. User completes payment
5. Webhook receives `payment_intent.succeeded`
6. Product status → `pending` (awaiting admin approval)

### Product Purchase
1. Buyer adds items to cart
2. Proceeds to checkout
3. Frontend calls `/api/checkout/create-session`
4. Orders created per shop (one order per seller)
5. Stripe Checkout Session created
6. User completes payment
7. Webhook receives `checkout.session.completed`
8. Orders marked as `paid`, stock reduced, stats updated
9. Cart cleared

### Refunds
1. Buyer/seller/admin initiates refund via API
2. Stripe refund created
3. Webhook receives `charge.refunded`
4. Order status → `refunded`
5. Refund record updated

## 🎨 UI/UX & SEO

### Romanian Medieval/Fantasy Theme
All user-facing text uses Romanian with a medieval/fantasy tone:
- "Târg Vrăjit" (Enchanted Market)
- "Meșteri Pricepuți" (Skilled Artisans)
- "Comori Făurite de Mână" (Hand-Forged Treasures)

### SEO Optimization
- **Semantic HTML**: Proper heading hierarchy, landmarks, ARIA labels
- **Meta Tags**: Dynamic titles, descriptions per page
- **Open Graph & Twitter Cards**: Social sharing optimization
- **Structured Data (JSON-LD)**:
  - Product schema with offers, ratings, availability
  - Organization schema
  - BreadcrumbList
  - WebSite with SearchAction
- **Romanian Keywords**: Naturally integrated throughout content
- **Full-text Search**: PostgreSQL `tsvector` with Romanian config
- **Canonical URLs**: Prevent duplicate content

### AEO (Answer Engine Optimization)
- Clear, concise product descriptions
- FAQ structured data
- Rich snippets via schema markup
- Mobile-first responsive design

## 🔐 Security Best Practices

1. **RLS Policies**: All database access controlled by Supabase RLS
2. **Server-side Validation**: Never trust client prices/data
3. **Zod Schemas**: Input validation on all API endpoints
4. **CSRF Protection**: Next.js built-in protection
5. **Environment Variables**: Secrets never committed to git
6. **Stripe Webhooks**: Signature verification required
7. **GDPR Compliance**: User data anonymization on account deletion
8. **SQL Injection Prevention**: Parameterized queries via Supabase SDK

## 🧪 Testing

### Local Testing
```bash
# Run type checking
npm run type-check

# Lint code
npm run lint

# Build for production
npm run build
```

### Stripe Webhook Testing
```bash
# In one terminal
npm run dev

# In another terminal
npm run stripe:listen
```

Use Stripe test cards:
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`

## 🚢 Deployment

### Recommended: Vercel + Supabase

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Deploy to Vercel**
   - Import your GitHub repo at [vercel.com](https://vercel.com)
   - Add environment variables (same as `.env.local`)
   - Deploy

3. **Configure Stripe Webhook**
   - Add webhook endpoint: `https://yourdomain.com/api/webhooks/stripe`
   - Select events: `payment_intent.succeeded`, `checkout.session.completed`, `charge.refunded`
   - Copy webhook secret to Vercel environment variables

4. **Update Supabase**
   - Add your Vercel domain to Supabase Auth → URL Configuration
   - Update CORS settings if needed

### Alternative: Self-hosted

Can be deployed to any Node.js hosting platform:
- Railway
- Render
- DigitalOcean App Platform
- AWS Amplify

## 📝 License

This project is provided as-is for educational and commercial use.

## 🤝 Contributing

Contributions welcome! Please follow Romanian language and medieval/fantasy theme conventions.

## 📧 Support

For issues or questions, open a GitHub issue or contact the development team.

---

**Bun venit la Târgul Vrăjit!** 🏰✨
