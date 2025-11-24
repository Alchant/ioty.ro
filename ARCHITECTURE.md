# Project Structure Overview

## Complete File Listing

```
ioty.ro/
│
├── README.md                               # Main documentation
├── package.json                            # Dependencies and scripts
├── tsconfig.json                           # TypeScript configuration
├── next.config.mjs                         # Next.js configuration
├── tailwind.config.js                      # Tailwind CSS configuration
├── postcss.config.js                       # PostCSS configuration
├── .env.example                            # Environment variables template
├── .gitignore                              # Git ignore rules
│
├── supabase/                               # Database scripts
│   ├── schema.sql                          # Complete database schema with tables, enums, indexes
│   ├── rls-policies.sql                    # Row Level Security policies for all tables
│   └── functions.sql                       # PostgreSQL functions (increment stats, search, etc.)
│
└── src/
    ├── app/                                # Next.js App Router
    │   ├── layout.tsx                      # Root layout with SEO metadata
    │   ├── page.tsx                        # Homepage with featured products
    │   ├── globals.css                     # Global styles and Tailwind directives
    │   │
    │   ├── api/                            # API Routes (server-side)
    │   │   ├── cart/
    │   │   │   └── route.ts                # GET, POST, PUT, DELETE cart operations
    │   │   ├── checkout/
    │   │   │   └── create-session/
    │   │   │       └── route.ts            # Create Stripe Checkout Session
    │   │   ├── products/
    │   │   │   ├── route.ts                # GET products with search/filter
    │   │   │   └── [id]/
    │   │   │       └── route.ts            # GET, PATCH, DELETE specific product
    │   │   ├── listing-fee/
    │   │   │   └── create-payment-intent/
    │   │   │       └── route.ts            # Create listing fee payment intent
    │   │   └── webhooks/
    │   │       └── stripe/
    │   │           └── route.ts            # Handle Stripe webhooks
    │   │
    │   └── produse/
    │       └── [id]/
    │           └── page.tsx                # Product detail page with structured data
    │
    ├── components/                         # React Components
    │   └── ProductComponents.tsx           # Reusable product UI components
    │
    ├── lib/                                # Utilities and configurations
    │   ├── supabase.ts                     # Supabase client factories
    │   ├── stripe.ts                       # Stripe configuration and helpers
    │   ├── validations.ts                  # Zod validation schemas
    │   ├── utils.ts                        # Helper functions (slugify, format, etc.)
    │   └── seo.ts                          # SEO utilities and structured data generators
    │
    └── types/
        └── database.ts                     # TypeScript types for database entities
```

## Key Architecture Decisions

### 1. Next.js App Router
**Why**: 
- Server Components for optimal performance
- Built-in API routes eliminate need for separate backend
- File-based routing simplifies structure
- Excellent TypeScript support
- Perfect for SEO with server-side rendering

### 2. Supabase (PostgreSQL + Auth + RLS)
**Why**:
- Powerful relational database with JSONB support
- Built-in authentication with multiple providers
- Row Level Security for fine-grained access control
- Real-time subscriptions (future enhancement)
- Storage for images
- Free tier generous for MVP

### 3. Stripe for Payments
**Why**:
- Industry-standard payment processing
- Excellent documentation and TypeScript support
- Supports RON currency
- Webhooks for reliable payment status updates
- Built-in refund handling

### 4. Tailwind CSS
**Why**:
- Utility-first approach perfect for rapid development
- Excellent with GitHub Copilot
- Minimal CSS file size in production
- Easy theming with custom colors

## Implementation Highlights

### Database Design
- **27 tables** with comprehensive relationships
- **6 enums** for type safety (order_status, product_status, etc.)
- **40+ indexes** for query optimization
- **Full-text search** with Romanian language support
- **Triggers** for automatic timestamp updates, order numbering
- **Views** for common queries (active products, shop analytics)

### Security Features
- RLS policies on all tables
- Helper functions with SECURITY DEFINER for role checks
- Server-side price validation (never trust client)
- Zod schemas for input validation
- Stripe webhook signature verification
- GDPR-compliant data anonymization

### SEO/AEO Implementation
- Dynamic metadata per page
- Structured data (Product, Organization, BreadcrumbList, WebSite)
- Romanian keyword optimization
- Semantic HTML with proper landmarks
- Open Graph and Twitter Cards
- Mobile-first responsive design

### Payment Workflows
1. **Listing Fee**: Draft → Pay 2 RON → Pending → Admin Approval → Active
2. **Purchase**: Cart → Checkout → Stripe → Paid → Reduce Stock → Clear Cart
3. **Refunds**: Request → Admin/Seller Approval → Stripe Refund → Update Order

## Romanian Medieval/Fantasy Branding

All user-facing text follows a consistent medieval/fantasy theme in Romanian:

- **Site Name**: "Târgul Vrăjit" (The Enchanted Market)
- **Tone**: Formal but warm, emphasizing tradition and craftsmanship
- **Keywords**: meșteri pricepuți, comori artizanale, făurite de mână, tradiții românești
- **UI Elements**: 
  - "Explorează Produsele" (Explore Products)
  - "Cunoaște Meșterii" (Meet the Artisans)
  - "Comoarte din Tradiție" (Treasures from Tradition)

## Copilot-Friendly Features

✅ Clear file structure with purpose-driven naming
✅ Comprehensive TypeScript types
✅ Consistent code style and conventions
✅ Self-documenting function names
✅ Comments for non-obvious logic
✅ Modular components and utilities
✅ Zod schemas for runtime validation

## Future Enhancements (Not Implemented)

- Real-time messaging with Supabase subscriptions
- Advanced seller analytics dashboard
- Email notifications (order confirmations, shipping updates)
- Admin dashboard UI
- Multi-language support (Hungarian, English)
- Image optimization and lazy loading
- Seller dashboard pages
- Order management interfaces
- Review submission forms
- User profile pages
- Advanced search with Algolia/Meilisearch

## Performance Considerations

- Server Components minimize client-side JavaScript
- API routes use SELECT only needed fields
- Database indexes on frequently queried columns
- Image URLs (not base64) for faster loading
- Pagination for large result sets
- Debounced search inputs

## Estimated Development Time

- **Database Schema**: 4-6 hours
- **API Routes**: 6-8 hours
- **Frontend Components**: 8-10 hours
- **Stripe Integration**: 4-6 hours
- **SEO Implementation**: 2-3 hours
- **Testing & Debugging**: 4-6 hours
- **Total**: ~30-40 hours for experienced developer

## Quick Start Checklist

- [ ] Create Supabase project
- [ ] Run database scripts (schema → RLS → functions)
- [ ] Create Stripe account and get API keys
- [ ] Set up Stripe webhooks
- [ ] Configure environment variables
- [ ] Install dependencies (`npm install`)
- [ ] Run development server (`npm run dev`)
- [ ] Create test user and shop
- [ ] Test listing fee payment
- [ ] Test product purchase flow
- [ ] Test refund flow
- [ ] Deploy to Vercel

## Support

For detailed setup instructions, see README.md.
For database schema details, see supabase/schema.sql comments.
For API endpoints, see src/app/api/ directory.
