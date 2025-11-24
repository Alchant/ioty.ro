import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { stripe, formatAmountForStripe } from '@/lib/stripe';
import { shippingAddressSchema } from '@/lib/validations';

/**
 * POST /api/checkout/create-session
 * Create Stripe Checkout session for cart items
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
    const { shipping_address, buyer_notes } = body;

    // Validate shipping address
    const validatedAddress = shippingAddressSchema.parse(shipping_address);

    // Get cart with items
    const { data: cart, error: cartError } = await supabase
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
          product:products(
            id,
            title,
            stock,
            status,
            shop_id,
            images:product_images(image_url)
          )
        )
      `
      )
      .eq('user_id', user.id)
      .single();

    if (cartError || !cart || !cart.items || cart.items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    // Verify all products are still available
    for (const item of cart.items) {
      if (item.product.status !== 'active') {
        return NextResponse.json(
          { error: `Produsul "${item.product.title}" nu mai este disponibil` },
          { status: 400 }
        );
      }
      if (item.product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Stoc insuficient pentru "${item.product.title}"` },
          { status: 400 }
        );
      }
    }

    // Group items by shop (one order per shop)
    const itemsByShop = cart.items.reduce((acc, item) => {
      const shopId = item.product.shop_id;
      if (!acc[shopId]) {
        acc[shopId] = [];
      }
      acc[shopId].push(item);
      return acc;
    }, {} as Record<string, typeof cart.items>);

    // Create orders for each shop
    const orderIds: string[] = [];

    for (const [shopId, shopItems] of Object.entries(itemsByShop)) {
      const subtotal = shopItems.reduce(
        (sum, item) => sum + item.unit_price_snapshot * item.quantity,
        0
      );
      const shippingTotal = shopItems.reduce(
        (sum, item) => sum + item.shipping_price_snapshot,
        0
      );
      const total = subtotal + shippingTotal;

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          buyer_id: user.id,
          shop_id: shopId,
          status: 'pending',
          subtotal_ron: subtotal,
          shipping_total_ron: shippingTotal,
          total_ron: total,
          shipping_name: validatedAddress.name,
          shipping_phone: validatedAddress.phone,
          shipping_address_line1: validatedAddress.address_line1,
          shipping_address_line2: validatedAddress.address_line2,
          shipping_city: validatedAddress.city,
          shipping_county: validatedAddress.county,
          shipping_postal_code: validatedAddress.postal_code,
          shipping_country: validatedAddress.country,
          buyer_notes,
        })
        .select('id, order_number')
        .single();

      if (orderError || !order) {
        console.error('Error creating order:', orderError);
        return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
      }

      orderIds.push(order.id);

      // Create order items
      const orderItems = shopItems.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        product_title: item.product.title,
        product_image_url: item.product.images?.[0]?.image_url || null,
        quantity: item.quantity,
        unit_price_ron: item.unit_price_snapshot,
        shipping_price_ron: item.shipping_price_snapshot,
        subtotal_ron: item.unit_price_snapshot * item.quantity,
      }));

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems);

      if (itemsError) {
        console.error('Error creating order items:', itemsError);
        return NextResponse.json({ error: 'Failed to create order items' }, { status: 500 });
      }
    }

    // Calculate total for all orders
    const grandTotal = cart.items.reduce(
      (sum, item) => sum + (item.unit_price_snapshot * item.quantity + item.shipping_price_snapshot),
      0
    );

    // Create Stripe line items
    const lineItems = cart.items.map((item) => ({
      price_data: {
        currency: 'ron',
        product_data: {
          name: item.product.title,
          images: item.product.images?.[0]?.image_url
            ? [item.product.images[0].image_url]
            : [],
        },
        unit_amount: formatAmountForStripe(item.unit_price_snapshot, 'ron'),
      },
      quantity: item.quantity,
    }));

    // Add shipping as separate line item
    const shippingTotal = cart.items.reduce(
      (sum, item) => sum + item.shipping_price_snapshot,
      0
    );

    if (shippingTotal > 0) {
      lineItems.push({
        price_data: {
          currency: 'ron',
          product_data: {
            name: 'Transport',
          },
          unit_amount: formatAmountForStripe(shippingTotal, 'ron'),
        },
        quantity: 1,
      });
    }

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/comenzi?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/cos?canceled=true`,
      metadata: {
        order_ids: orderIds.join(','),
        user_id: user.id,
      },
      customer_email: user.email,
    });

    // Update orders with checkout session ID
    for (const orderId of orderIds) {
      await supabase
        .from('orders')
        .update({ stripe_checkout_session_id: session.id })
        .eq('id', orderId);
    }

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 });
  }
}
