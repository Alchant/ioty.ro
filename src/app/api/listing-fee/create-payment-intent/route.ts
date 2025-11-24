import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { stripe, formatAmountForStripe, LISTING_FEE_AMOUNT } from '@/lib/stripe';

/**
 * POST /api/listing-fee/create-payment-intent
 * Create Stripe payment intent for listing fee (2 RON)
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
    const { product_id } = body;

    if (!product_id) {
      return NextResponse.json({ error: 'Product ID required' }, { status: 400 });
    }

    // Verify user owns the product
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, title, shop_id, shops(owner_id)')
      .eq('id', product_id)
      .single();

    if (productError || !product || product.shops?.owner_id !== user.id) {
      return NextResponse.json({ error: 'Product not found or unauthorized' }, { status: 403 });
    }

    // Check if listing fee already paid for this product
    const { data: existingFee } = await supabase
      .from('listing_fees')
      .select('id, status')
      .eq('product_id', product_id)
      .eq('status', 'completed')
      .single();

    if (existingFee) {
      return NextResponse.json({ error: 'Listing fee already paid' }, { status: 400 });
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: formatAmountForStripe(LISTING_FEE_AMOUNT, 'RON'),
      currency: 'ron',
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        type: 'listing_fee',
        product_id,
        user_id: user.id,
        shop_id: product.shop_id,
      },
      description: `Taxă listare produs: ${product.title}`,
    });

    // Create listing fee record
    const { error: feeError } = await supabase.from('listing_fees').insert({
      product_id,
      shop_id: product.shop_id,
      user_id: user.id,
      amount_ron: LISTING_FEE_AMOUNT,
      stripe_payment_intent_id: paymentIntent.id,
      status: 'pending',
    });

    if (feeError) {
      console.error('Error creating listing fee record:', feeError);
      return NextResponse.json({ error: 'Failed to create listing fee record' }, { status: 500 });
    }

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    console.error('Listing fee payment intent error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
