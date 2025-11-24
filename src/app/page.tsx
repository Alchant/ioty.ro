import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase';

export default async function HomePage() {
  const supabase = await createServerSupabaseClient();

  // Fetch featured categories
  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .limit(6);

  // Fetch newest products
  const { data: newestProducts } = await supabase
    .from('products')
    .select(
      `
      *,
      shop:shops(name, slug),
      images:product_images(image_url, alt_text),
      stats:product_stats(average_rating, purchases_count)
    `
    )
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(8);

  // Fetch popular products
  const { data: popularProducts } = await supabase
    .from('products')
    .select(
      `
      *,
      shop:shops(name, slug),
      images:product_images(image_url, alt_text),
      stats:product_stats(average_rating, purchases_count)
    `
    )
    .eq('status', 'active')
    .order('product_stats(purchases_count)', { ascending: false })
    .limit(8);

  return (
    <div className="min-h-screen">
      {/* Header/Navigation */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-50">
        <nav className="container-custom py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-2xl font-serif font-bold text-primary-700">
              🏰 Târgul Vrăjit
            </Link>

            <div className="flex items-center gap-6">
              <Link href="/produse" className="hover:text-primary-600 transition-colors">
                Toate Produsele
              </Link>
              <Link href="/ateliere" className="hover:text-primary-600 transition-colors">
                Ateliere
              </Link>
              <Link href="/despre" className="hover:text-primary-600 transition-colors">
                Despre Noi
              </Link>
              <Link href="/cos" className="hover:text-primary-600 transition-colors">
                🛒 Coș
              </Link>
              <Link href="/cont" className="btn-primary">
                Cont
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-50 to-accent-50 py-20">
        <div className="container-custom">
          <div className="max-w-3xl">
            <h1 className="text-5xl font-serif font-bold text-stone-900 mb-6">
              Bine ai venit la Târgul Vrăjit
            </h1>
            <p className="text-xl text-stone-700 mb-8 leading-relaxed">
              Descoperă comori artizanale create manual de meșteri pricepuți din toate colțurile
              țării. Fiecare produs poartă în sine tradiția, măiestria și sufletul artizanilor
              noștri.
            </p>
            <div className="flex gap-4">
              <Link href="/produse" className="btn-primary text-lg">
                Explorează Produsele
              </Link>
              <Link href="/ateliere" className="btn-outline text-lg">
                Cunoaște Meșterii
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-white">
        <div className="container-custom">
          <h2 className="text-3xl font-serif font-bold text-center mb-12">
            Explorează Categoriile Meșteșugurilor
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {categories?.map((category) => (
              <Link
                key={category.id}
                href={`/produse?categorie=${category.slug}`}
                className="card hover:shadow-lg transition-shadow duration-200"
              >
                <div className="aspect-square bg-gradient-to-br from-primary-100 to-accent-100 flex items-center justify-center text-4xl">
                  {/* Icon placeholder - you can add actual icons/images */}
                  🎨
                </div>
                <div className="p-4">
                  <h3 className="font-medium text-center">{category.name}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Newest Products */}
      <section className="py-16 bg-stone-50">
        <div className="container-custom">
          <div className="flex justify-between items-center mb-12">
            <h2 className="text-3xl font-serif font-bold">Creații Recente</h2>
            <Link href="/produse?sortBy=newest" className="text-primary-600 hover:underline">
              Vezi toate →
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {newestProducts?.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Popular Products */}
      <section className="py-16 bg-white">
        <div className="container-custom">
          <div className="flex justify-between items-center mb-12">
            <h2 className="text-3xl font-serif font-bold">Comori Populare</h2>
            <Link href="/produse?sortBy=popular" className="text-primary-600 hover:underline">
              Vezi toate →
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {popularProducts?.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-16 bg-gradient-to-br from-accent-50 to-primary-50">
        <div className="container-custom">
          <h2 className="text-3xl font-serif font-bold text-center mb-12">
            De Ce Târgul Vrăjit?
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-5xl mb-4">🏺</div>
              <h3 className="text-xl font-serif font-bold mb-3">Produse Autentice</h3>
              <p className="text-stone-700">
                Fiecare produs este creat manual cu răbdare și măiestrie de artizani pasionați.
              </p>
            </div>
            <div className="text-center">
              <div className="text-5xl mb-4">🛡️</div>
              <h3 className="text-xl font-serif font-bold mb-3">Calitate Garantată</h3>
              <p className="text-stone-700">
                Verificăm fiecare meșter și produs pentru a asigura cea mai înaltă calitate.
              </p>
            </div>
            <div className="text-center">
              <div className="text-5xl mb-4">🌿</div>
              <h3 className="text-xl font-serif font-bold mb-3">Tradiție Vie</h3>
              <p className="text-stone-700">
                Sprijină meșterii locali și păstrează vie tradiția meșteșugurilor românești.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-300 py-12">
        <div className="container-custom">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="text-white font-serif font-bold text-lg mb-4">Târgul Vrăjit</h3>
              <p className="text-sm">
                Piața online dedicată meșterilor și artizanilor români, unde tradiția întâlnește
                modernitatea.
              </p>
            </div>
            <div>
              <h4 className="text-white font-medium mb-4">Cumpărători</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/produse" className="hover:text-white">
                    Toate Produsele
                  </Link>
                </li>
                <li>
                  <Link href="/ateliere" className="hover:text-white">
                    Ateliere
                  </Link>
                </li>
                <li>
                  <Link href="/favorite" className="hover:text-white">
                    Favorite
                  </Link>
                </li>
                <li>
                  <Link href="/comenzi" className="hover:text-white">
                    Comenzile Mele
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-medium mb-4">Meșteri</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/vinde" className="hover:text-white">
                    Vinde pe Târgul Vrăjit
                  </Link>
                </li>
                <li>
                  <Link href="/tablou-de-bord" className="hover:text-white">
                    Tablou de Bord
                  </Link>
                </li>
                <li>
                  <Link href="/ajutor-meșteri" className="hover:text-white">
                    Ghid pentru Meșteri
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-medium mb-4">Informații</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/despre" className="hover:text-white">
                    Despre Noi
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/termeni" className="hover:text-white">
                    Termeni și Condiții
                  </Link>
                </li>
                <li>
                  <Link href="/confidentialitate" className="hover:text-white">
                    Politică de Confidențialitate
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-stone-800 pt-8 text-center text-sm">
            <p>&copy; 2025 Târgul Vrăjit. Toate drepturile rezervate.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Product Card Component
function ProductCard({ product }: { product: any }) {
  const mainImage = product.images?.[0];
  const rating = product.stats?.average_rating || 0;
  const purchases = product.stats?.purchases_count || 0;

  return (
    <Link href={`/produse/${product.id}`} className="card hover:shadow-lg transition-shadow">
      <div className="aspect-square bg-stone-100 relative overflow-hidden">
        {mainImage ? (
          <img
            src={mainImage.image_url}
            alt={mainImage.alt_text || product.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🎨</div>
        )}
      </div>
      <div className="p-4">
        <div className="text-xs text-stone-500 mb-1">{product.shop?.name}</div>
        <h3 className="font-medium mb-2 line-clamp-2">{product.title}</h3>
        <div className="flex items-center gap-2 mb-2 text-sm">
          {rating > 0 && (
            <>
              <div className="star-rating">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className={i < Math.floor(rating) ? 'star' : 'star-empty'}>
                    ★
                  </span>
                ))}
              </div>
              <span className="text-stone-500">({purchases})</span>
            </>
          )}
        </div>
        <div className="text-xl font-bold text-primary-700">{product.price_ron} RON</div>
      </div>
    </Link>
  );
}
