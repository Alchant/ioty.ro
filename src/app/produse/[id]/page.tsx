import { createServerSupabaseClient } from '@/lib/supabase';
import { notFound } from 'next/navigation';
import { generateProductStructuredData, generateBreadcrumbStructuredData, generateMetaDescription } from '@/lib/seo';
import type { Metadata } from 'next';

// Generate metadata for SEO
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const { data: product } = await supabase
    .from('products')
    .select(
      `
      *,
      shop:shops(name, slug),
      images:product_images(image_url, alt_text),
      stats:product_stats(average_rating, purchases_count)
    `
    )
    .eq('id', id)
    .eq('status', 'active')
    .single();

  if (!product) {
    return {
      title: 'Produs negăsit',
    };
  }

  const mainImage = product.images?.[0]?.image_url;
  const description = generateMetaDescription('product', product);

  return {
    title: `${product.title} - ${product.shop.name}`,
    description,
    keywords: [
      product.title,
      product.shop.name,
      'produs handmade',
      'artizanat românesc',
      'creat manual',
    ],
    openGraph: {
      title: product.title,
      description,
      images: mainImage ? [{ url: mainImage, width: 800, height: 800 }] : [],
      type: 'product',
    },
    twitter: {
      card: 'summary_large_image',
      title: product.title,
      description,
      images: mainImage ? [mainImage] : [],
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  // Fetch product with all details
  const { data: product, error } = await supabase
    .from('products')
    .select(
      `
      *,
      shop:shops(
        id,
        name,
        slug,
        description,
        avatar_url,
        owner_id
      ),
      images:product_images(
        id,
        image_url,
        position,
        alt_text
      ),
      tags:product_tags(
        tag
      ),
      categories:product_categories(
        category:categories(
          id,
          name,
          slug
        )
      ),
      stats:product_stats(
        views_count,
        clicks_count,
        purchases_count,
        favorites_count,
        average_rating
      )
    `
    )
    .eq('id', id)
    .eq('status', 'active')
    .single();

  if (error || !product) {
    notFound();
  }

  // Fetch reviews
  const { data: reviews } = await supabase
    .from('reviews')
    .select(
      `
      *,
      buyer:profiles(
        display_name,
        username,
        avatar_url
      )
    `
    )
    .eq('product_id', id)
    .order('created_at', { ascending: false });

  // Generate structured data for SEO
  const productStructuredData = generateProductStructuredData(product);
  const breadcrumbStructuredData = generateBreadcrumbStructuredData([
    { name: 'Acasă', url: '/' },
    { name: 'Produse', url: '/produse' },
    { name: product.categories?.[0]?.category?.name || 'Categorie', url: `/produse?categorie=${product.categories?.[0]?.category?.slug}` },
    { name: product.title, url: `/produse/${id}` },
  ]);

  const rating = product.stats?.average_rating || 0;
  const mainImage = product.images?.[0];

  return (
    <>
      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productStructuredData) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbStructuredData) }}
      />

      <main className="min-h-screen bg-stone-50">
        {/* Breadcrumb Navigation */}
        <nav className="bg-white border-b border-stone-200" aria-label="Breadcrumb">
          <div className="container-custom py-3">
            <ol className="flex items-center gap-2 text-sm">
              <li>
                <a href="/" className="text-primary-600 hover:underline">
                  Acasă
                </a>
              </li>
              <li className="text-stone-400">/</li>
              <li>
                <a href="/produse" className="text-primary-600 hover:underline">
                  Produse
                </a>
              </li>
              {product.categories?.[0] && (
                <>
                  <li className="text-stone-400">/</li>
                  <li>
                    <a
                      href={`/produse?categorie=${product.categories[0].category.slug}`}
                      className="text-primary-600 hover:underline"
                    >
                      {product.categories[0].category.name}
                    </a>
                  </li>
                </>
              )}
              <li className="text-stone-400">/</li>
              <li className="text-stone-700 truncate max-w-[200px]" aria-current="page">
                {product.title}
              </li>
            </ol>
          </div>
        </nav>

        {/* Product Details */}
        <article className="container-custom py-8">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Product Images */}
            <section className="space-y-4">
              <div className="aspect-square bg-white rounded-lg overflow-hidden shadow-md">
                {mainImage ? (
                  <img
                    src={mainImage.image_url}
                    alt={mainImage.alt_text || product.title}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-6xl">
                    🎨
                  </div>
                )}
              </div>
              {product.images && product.images.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {product.images.slice(1, 5).map((image: any) => (
                    <div
                      key={image.id}
                      className="aspect-square bg-white rounded-lg overflow-hidden border-2 border-stone-200 cursor-pointer hover:border-primary-500"
                    >
                      <img
                        src={image.image_url}
                        alt={image.alt_text || product.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Product Info */}
            <section className="space-y-6">
              <header>
                <h1 className="text-3xl font-serif font-bold text-stone-900 mb-2">
                  {product.title}
                </h1>
                <a
                  href={`/ateliere/${product.shop.slug}`}
                  className="text-primary-600 hover:underline"
                >
                  de la {product.shop.name}
                </a>
              </header>

              {/* Rating */}
              {rating > 0 && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <span
                        key={i}
                        className={`text-xl ${i < Math.floor(rating) ? 'text-yellow-400' : 'text-stone-300'}`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <span className="text-stone-600">
                    {rating.toFixed(1)} ({product.stats?.purchases_count || 0} recenzii)
                  </span>
                </div>
              )}

              {/* Price */}
              <div className="text-4xl font-bold text-primary-700">
                {product.price_ron} RON
              </div>

              {/* Stock Status */}
              <div className="text-sm">
                {product.stock > 0 ? (
                  <span className="text-green-600">✓ În stoc ({product.stock} bucăți)</span>
                ) : (
                  <span className="text-red-600">✗ Indisponibil momentan</span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <button className="btn-primary flex-1" disabled={product.stock === 0}>
                  🛒 Adaugă în Coș
                </button>
                <button className="btn-outline">❤️ Salvează</button>
              </div>

              {/* Delivery Info */}
              {product.delivery_method && (
                <div className="bg-stone-100 p-4 rounded-lg space-y-2">
                  <h3 className="font-medium">📦 Livrare</h3>
                  <p className="text-sm text-stone-700">{product.delivery_method}</p>
                  {product.delivery_price_ron > 0 && (
                    <p className="text-sm">Cost transport: {product.delivery_price_ron} RON</p>
                  )}
                  {product.delivery_time_days && (
                    <p className="text-sm">
                      Timp estimat: {product.delivery_time_days} zile lucrătoare
                    </p>
                  )}
                </div>
              )}

              {/* Description */}
              <div>
                <h2 className="text-xl font-serif font-bold mb-3">Descriere</h2>
                <p className="text-stone-700 whitespace-pre-line leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Manufacturing Method */}
              {product.manufacturing_method && (
                <div>
                  <h3 className="font-medium mb-2">🛠️ Metodă de fabricație</h3>
                  <p className="text-sm text-stone-700">{product.manufacturing_method}</p>
                </div>
              )}

              {/* Tags */}
              {product.tags && product.tags.length > 0 && (
                <div>
                  <h3 className="font-medium mb-2">🏷️ Etichete</h3>
                  <div className="flex flex-wrap gap-2">
                    {product.tags.map((tag: any) => (
                      <a
                        key={tag.id}
                        href={`/produse?tags=${tag.tag}`}
                        className="px-3 py-1 bg-stone-200 rounded-full text-sm hover:bg-stone-300 transition-colors"
                      >
                        {tag.tag}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Reviews Section */}
          {reviews && reviews.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-serif font-bold mb-6">
                Recenzii ({reviews.length})
              </h2>
              <div className="space-y-4">
                {reviews.map((review: any) => (
                  <article key={review.id} className="bg-white p-6 rounded-lg shadow-md">
                    <header className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-primary-200 rounded-full flex items-center justify-center font-bold text-primary-700">
                        {review.buyer?.display_name?.[0] || '?'}
                      </div>
                      <div>
                        <div className="font-medium">{review.buyer?.display_name}</div>
                        <div className="flex items-center gap-2 text-sm text-stone-600">
                          <div className="flex">
                            {[...Array(5)].map((_, i) => (
                              <span
                                key={i}
                                className={i < review.rating ? 'text-yellow-400' : 'text-stone-300'}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                          <time dateTime={review.created_at}>
                            {new Date(review.created_at).toLocaleDateString('ro-RO')}
                          </time>
                        </div>
                      </div>
                    </header>
                    {review.comment && <p className="text-stone-700 mb-3">{review.comment}</p>}
                    {review.seller_response && (
                      <div className="bg-stone-50 p-4 rounded-lg mt-3">
                        <div className="font-medium text-sm mb-1">Răspuns de la meșter:</div>
                        <p className="text-sm text-stone-700">{review.seller_response}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}
        </article>
      </main>
    </>
  );
}
