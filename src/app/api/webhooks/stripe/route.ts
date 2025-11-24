import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { createAdminClient } from '@/lib/supabase';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

/**
 * POST /api/webhooks/stripe
 * Handle Stripe webhooks
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const headersList = await headers();
    const signature = headersList.get('stripe-signature');

    if (!signature) {
      return NextResponse.json({ error: 'No signature' }, { status: 400 });
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;

        // Check if this is a listing fee payment
        if (paymentIntent.metadata.type === 'listing_fee') {
          const productId = paymentIntent.metadata.product_id;

          // Update listing fee status
          await supabase
            .from('listing_fees')
            .update({
              status: 'completed',
              paid_at: new Date().toISOString(),
            })
            .eq('stripe_payment_intent_id', paymentIntent.id);

          // Update product status to pending (awaiting admin approval)
          await supabase
            .from('products')
            .update({
              status: 'pending',
              updated_at: new Date().toISOString(),
            })
            .eq('id', productId);

          console.log(`Listing fee paid for product ${productId}`);
        }
        break;
      }

      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderIds = session.metadata?.order_ids?.split(',') || [];

        // Update orders status and payment info
        for (const orderId of orderIds) {
          await supabase
            .from('orders')
            .update({
              status: 'paid',
              stripe_payment_intent_id: session.payment_intent as string,
              updated_at: new Date().toISOString(),
            })
            .eq('id', orderId);

          // Get order items to update product stats and reduce stock
          const { data: orderItems } = await supabase
            .from('order_items')
            .select('product_id, quantity, subtotal_ron')
            .eq('order_id', orderId);

          if (orderItems) {
            for (const item of orderItems) {
              // Update product stats
              await supabase.rpc('increment_product_purchases', {
                product_id: item.product_id,
              });

              // Reduce stock
              await supabase.rpc('reduce_product_stock', {
                product_id: item.product_id,
                quantity: item.quantity,
              });

              // Update daily stats
              const today = new Date().toISOString().split('T')[0];
              await supabase.rpc('update_daily_product_stats', {
                product_id: item.product_id,
                date: today,
                revenue: item.subtotal_ron,
                purchases: 1,
              });
            }
          }
        }

        // Clear user's cart
        if (session.metadata?.user_id) {
          const { data: cart } = await supabase
            .from('carts')
            .select('id')
            .eq('user_id', session.metadata.user_id)
            .single();

          if (cart) {
            await supabase.from('cart_items').delete().eq('cart_id', cart.id);
          }
        }

        console.log(`Checkout completed for orders: ${orderIds.join(', ')}`);
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId = charge.payment_intent as string;

        // Find orders with this payment intent
        const { data: orders } = await supabase
          .from('orders')
          .select('id')
          .eq('stripe_payment_intent_id', paymentIntentId);

        if (orders) {
          for (const order of orders) {
            await supabase
              .from('orders')
              .update({
                status: 'refunded',
                updated_at: new Date().toISOString(),
              })
              .eq('id', order.id);
          }
        }

        // Update refund record if exists
        await supabase
          .from('refunds')
          .update({
            status: 'completed',
            stripe_refund_id: charge.refunds?.data[0]?.id,
            processed_at: new Date().toISOString(),
          })
          .eq('order_id', orders?.[0]?.id);

        console.log(`Refund processed for payment intent: ${paymentIntentId}`);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
