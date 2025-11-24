import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { productFiltersSchema } from '@/lib/validations';
import { calculatePagination } from '@/lib/utils';

/**
 * GET /api/products - Search and filter products
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    
    // Parse and validate query parameters
    const filters = productFiltersSchema.parse({
      category: searchParams.get('category') || undefined,
      minPrice: searchParams.get('minPrice') ? parseFloat(searchParams.get('minPrice')!) : undefined,
      maxPrice: searchParams.get('maxPrice') ? parseFloat(searchParams.get('maxPrice')!) : undefined,
      location: searchParams.get('location') || undefined,
      tags: searchParams.get('tags')?.split(',') || undefined,
      sortBy: searchParams.get('sortBy') || 'relevance',
      search: searchParams.get('search') || undefined,
      page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
      pageSize: searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize')!) : 24,
    });

    const supabase = await createServerSupabaseClient();

    // Build query
    let query = supabase
      .from('products')
      .select(
        `
        *,
        shop:shops(id, name, slug, avatar_url),
        images:product_images(id, image_url, position, alt_text),
        stats:product_stats(views_count, clicks_count, purchases_count, favorites_count, average_rating)
      `,
        { count: 'exact' }
      )
      .eq('status', 'active');

    // Apply filters
    if (filters.search) {
      query = query.textSearch('title', filters.search, {
        type: 'websearch',
        config: 'romanian',
      });
    }

    if (filters.category) {
      query = query.in(
        'id',
        supabase
          .from('product_categories')
          .select('product_id')
          .eq('category_id', filters.category)
      );
    }

    if (filters.minPrice) {
      query = query.gte('price_ron', filters.minPrice);
    }

    if (filters.maxPrice) {
      query = query.lte('price_ron', filters.maxPrice);
    }

    if (filters.location) {
      query = query.eq('shops.location', filters.location);
    }

    if (filters.tags && filters.tags.length > 0) {
      query = query.in(
        'id',
        supabase
          .from('product_tags')
          .select('product_id')
          .in('tag', filters.tags)
      );
    }

    // Apply sorting
    switch (filters.sortBy) {
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'price_asc':
        query = query.order('price_ron', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price_ron', { ascending: false });
        break;
      case 'popular':
        query = query.order('product_stats(purchases_count)', { ascending: false });
        break;
      default:
        // Relevance - default order
        query = query.order('created_at', { ascending: false });
    }

    // Apply pagination
    const from = (filters.page - 1) * filters.pageSize;
    const to = from + filters.pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching products:', error);
      return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
    }

    const pagination = calculatePagination(count || 0, filters.page, filters.pageSize);

    return NextResponse.json({
      data,
      ...pagination,
    });
  } catch (error) {
    console.error('Product search error:', error);
    return NextResponse.json({ error: 'Invalid request parameters' }, { status: 400 });
  }
}
