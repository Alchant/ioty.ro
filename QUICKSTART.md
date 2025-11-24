# 🚀 Quick Start Guide - Târgul Vrăjit

## Prerequisites Checklist
- [ ] Node.js 18+ installed
- [ ] Git installed
- [ ] Supabase account created
- [ ] Stripe account created

---

## Setup Steps (15 minutes)

### 1. Database Setup (5 min)

1. Go to [supabase.com](https://supabase.com) → New Project
2. Wait for project to initialize
3. Go to SQL Editor
4. Run these scripts **in order**:
   ```sql
   -- First: Create schema
   [Paste contents of supabase/schema.sql]
   
   -- Second: Enable RLS
   [Paste contents of supabase/rls-policies.sql]
   
   -- Third: Add functions
   [Paste contents of supabase/functions.sql]
   ```
5. Go to Storage → Create these buckets (all public):
   - `product-images`
   - `shop-images`
   - `avatars`

6. Go to Authentication → URL Configuration:
   - Add `http://localhost:3000` to Site URL
   - Add `http://localhost:3000/**` to Redirect URLs

### 2. Stripe Setup (3 min)

1. Go to [stripe.com](https://stripe.com) → Dashboard
2. Copy API keys from Developers → API keys
3. Enable test mode
4. Install Stripe CLI:
   ```bash
   brew install stripe/stripe-cli/stripe
   stripe login
   ```

### 3. Project Setup (2 min)

```bash
# Clone and install
cd ioty.ro
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your keys
```

### 4. Environment Variables (2 min)

Edit `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...

NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx (get from stripe listen)

NEXT_PUBLIC_APP_URL=http://localhost:3000
LISTING_FEE_AMOUNT=2.00
```

### 5. Run Development (3 min)

Terminal 1:
```bash
npm run dev
```

Terminal 2:
```bash
npm run stripe:listen
# Copy the webhook secret to .env.local
```

Open http://localhost:3000 🎉

---

## Testing the Platform (10 minutes)

### Test Flow 1: Create Seller Account
1. Sign up at `/signup`
2. Go to profile → Enable seller mode
3. Create shop (name, slug, description)
4. Create product (draft)
5. Pay 2 RON listing fee
6. Product → pending (awaiting admin)

### Test Flow 2: Admin Approval
1. Login as admin (set `is_admin = true` in Supabase profiles table)
2. View pending products
3. Approve product
4. Product → active (visible to buyers)

### Test Flow 3: Purchase Product
1. Browse products
2. Add to cart
3. Checkout
4. Use Stripe test card: `4242 4242 4242 4242`
5. Complete purchase
6. Check order in dashboard

### Test Flow 4: Leave Review
1. Mark order as completed (seller or auto after time)
2. Buyer leaves review (rating + comment)
3. Review appears on product page
4. Seller can respond

---

## Stripe Test Cards

```
Success:        4242 4242 4242 4242
Decline:        4000 0000 0000 0002
Requires Auth:  4000 0025 0000 3155

Expiry: Any future date
CVC:    Any 3 digits
ZIP:    Any 5 digits
```

---

## Common Issues & Solutions

### Issue: "Invalid Supabase URL"
✅ Make sure URL starts with `https://`
✅ No trailing slash

### Issue: "Stripe webhook signature invalid"
✅ Make sure `stripe listen` is running
✅ Copy the webhook secret it provides
✅ Restart dev server after updating .env.local

### Issue: "Product not visible after payment"
✅ Check Stripe webhook logs in terminal
✅ Check product status in Supabase
✅ Admin must approve (status → active)

### Issue: "Cannot add to cart"
✅ Make sure you're logged in
✅ Check product has stock > 0
✅ Check product status is 'active'

### Issue: Database functions missing
✅ Run `supabase/functions.sql` in SQL Editor
✅ Make sure no errors in execution

---

## Key URLs

```
Homepage:           http://localhost:3000
Products:           http://localhost:3000/produse
Product Detail:     http://localhost:3000/produse/[id]
Cart:               http://localhost:3000/cos
Supabase Dashboard: https://app.supabase.com
Stripe Dashboard:   https://dashboard.stripe.com
```

---

## Database Quick Access

### View all products:
```sql
SELECT * FROM products ORDER BY created_at DESC;
```

### Make user admin:
```sql
UPDATE profiles SET is_admin = true WHERE id = 'user-uuid';
```

### Approve product:
```sql
UPDATE products SET status = 'active' WHERE id = 'product-uuid';
```

### Check orders:
```sql
SELECT * FROM orders ORDER BY created_at DESC;
```

---

## Development Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Lint code
npm run type-check   # TypeScript checking
npm run stripe:listen # Forward Stripe webhooks
```

---

## File Locations Reference

```
Database Schema:     supabase/schema.sql
RLS Policies:        supabase/rls-policies.sql
API Routes:          src/app/api/
Frontend Pages:      src/app/
Components:          src/components/
Types:               src/types/database.ts
Utilities:           src/lib/
Validations:         src/lib/validations.ts
```

---

## Next Steps After Setup

1. **Customize branding**:
   - Edit colors in `tailwind.config.js`
   - Update Romanian text in pages
   - Add logo images

2. **Build missing pages**:
   - Seller dashboard (`/tablou-de-bord`)
   - Admin panel (`/admin`)
   - User profile (`/cont`)
   - Shop pages (`/ateliere/[slug]`)

3. **Add features**:
   - Email notifications
   - Real-time messaging UI
   - Advanced search filters
   - Image upload forms

4. **Deploy**:
   - Push to GitHub
   - Deploy to Vercel
   - Configure production webhooks
   - Update environment variables

---

## Getting Help

- **Setup issues**: Check README.md
- **Database questions**: See schema.sql comments
- **API documentation**: See api/ route files
- **Architecture**: See ARCHITECTURE.md
- **Delivery summary**: See DELIVERY_SUMMARY.md

---

## Success Checklist

- [ ] Development server running
- [ ] Stripe webhooks forwarding
- [ ] Can create account
- [ ] Can create shop
- [ ] Can create product
- [ ] Can pay listing fee
- [ ] Can approve product (admin)
- [ ] Can browse products
- [ ] Can add to cart
- [ ] Can complete checkout
- [ ] Can leave review

✅ **All checked? You're ready to develop!**

---

**Happy coding! 🏰✨**
