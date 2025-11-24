import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';

/**
 * GET /api/products/[id] - Get product details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();

    // Fetch product with all related data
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
          id,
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
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Increment views count
    await supabase.rpc('increment_product_views', { product_id: id });

    // Fetch reviews separately
    const { data: reviews } = await supabase
      .from('reviews')
      .select(
        `
        *,
        buyer:profiles(
          id,
          display_name,
          username,
          avatar_url
        )
      `
      )
      .eq('product_id', id)
      .order('created_at', { ascending: false });

    return NextResponse.json({
      data: {
        ...product,
        reviews: reviews || [],
      },
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/products/[id] - Update product (seller only)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify user owns the product
    const { data: product } = await supabase
      .from('products')
      .select('shop_id, shops(owner_id)')
      .eq('id', id)
      .single();

    if (!product || product.shops?.owner_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Update product
    const { data, error } = await supabase
      .from('products')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating product:', error);
      return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/products/[id] - Delete product (seller only)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify user owns the product
    const { data: product } = await supabase
      .from('products')
      .select('shop_id, shops(owner_id)')
      .eq('id', id)
      .single();

    if (!product || product.shops?.owner_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete product
    const { error } = await supabase.from('products').delete().eq('id', id);

    if (error) {
      console.error('Error deleting product:', error);
      return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
