import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';

/**
 * GET /api/cart - Get user's cart with items
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get cart with items
    const { data: cart, error } = await supabase
      .from('carts')
      .select(
        `
        id,
        items:cart_items(
          id,
          product_id,
          quantity,
          unit_price_snapshot,
          shipping_price_snapshot,
          added_at,
          product:products(
            id,
            title,
            price_ron,
            delivery_price_ron,
            stock,
            status,
            shop:shops(
              id,
              name,
              slug
            ),
            images:product_images(
              image_url,
              alt_text
            )
          )
        )
      `
      )
      .eq('user_id', user.id)
      .single();

    if (error) {
      console.error('Error fetching cart:', error);
      return NextResponse.json({ error: 'Failed to fetch cart' }, { status: 500 });
    }

    // Calculate totals
    const items = cart?.items || [];
    const subtotal = items.reduce(
      (sum, item) => sum + item.unit_price_snapshot * item.quantity,
      0
    );
    const shippingTotal = items.reduce(
      (sum, item) => sum + item.shipping_price_snapshot,
      0
    );
    const total = subtotal + shippingTotal;

    return NextResponse.json({
      data: {
        ...cart,
        subtotal,
        shippingTotal,
        total,
        itemCount: items.length,
      },
    });
  } catch (error) {
    console.error('Cart error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/cart - Add item to cart
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { product_id, quantity } = body;

    if (!product_id || !quantity || quantity < 1) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    // Get product to verify it exists and get current price
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('price_ron, delivery_price_ron, stock, status')
      .eq('id', product_id)
      .single();

    if (productError || !product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    if (product.status !== 'active') {
      return NextResponse.json({ error: 'Product is not available' }, { status: 400 });
    }

    if (product.stock < quantity) {
      return NextResponse.json({ error: 'Insufficient stock' }, { status: 400 });
    }

    // Get user's cart
    const { data: cart } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    // Check if item already exists in cart
    const { data: existingItem } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cart.id)
      .eq('product_id', product_id)
      .single();

    if (existingItem) {
      // Update quantity
      const newQuantity = existingItem.quantity + quantity;

      if (product.stock < newQuantity) {
        return NextResponse.json({ error: 'Insufficient stock' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('cart_items')
        .update({
          quantity: newQuantity,
          unit_price_snapshot: product.price_ron,
          shipping_price_snapshot: product.delivery_price_ron,
        })
        .eq('id', existingItem.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating cart item:', error);
        return NextResponse.json({ error: 'Failed to update cart' }, { status: 500 });
      }

      return NextResponse.json({ data, message: 'Cart updated' });
    } else {
      // Add new item
      const { data, error } = await supabase
        .from('cart_items')
        .insert({
          cart_id: cart.id,
          product_id,
          quantity,
          unit_price_snapshot: product.price_ron,
          shipping_price_snapshot: product.delivery_price_ron,
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding to cart:', error);
        return NextResponse.json({ error: 'Failed to add to cart' }, { status: 500 });
      }

      return NextResponse.json({ data, message: 'Added to cart' });
    }
  } catch (error) {
    console.error('Cart error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PUT /api/cart - Update cart item quantity
 */
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { cart_item_id, quantity } = body;

    if (!cart_item_id || !quantity || quantity < 0) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    if (quantity === 0) {
      // Delete item
      const { error } = await supabase.from('cart_items').delete().eq('id', cart_item_id);

      if (error) {
        console.error('Error removing cart item:', error);
        return NextResponse.json({ error: 'Failed to remove item' }, { status: 500 });
      }

      return NextResponse.json({ message: 'Item removed from cart' });
    }

    // Update quantity
    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', cart_item_id)
      .select()
      .single();

    if (error) {
      console.error('Error updating cart item:', error);
      return NextResponse.json({ error: 'Failed to update cart' }, { status: 500 });
    }

    return NextResponse.json({ data, message: 'Cart updated' });
  } catch (error) {
    console.error('Cart error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/cart - Clear cart
 */
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's cart
    const { data: cart } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    // Delete all items
    const { error } = await supabase.from('cart_items').delete().eq('cart_id', cart.id);

    if (error) {
      console.error('Error clearing cart:', error);
      return NextResponse.json({ error: 'Failed to clear cart' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Cart cleared' });
  } catch (error) {
    console.error('Cart error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
