import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing STRIPE_SECRET_KEY environment variable');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-11-20.acacia',
  typescript: true,
});

export const LISTING_FEE_AMOUNT = parseFloat(process.env.LISTING_FEE_AMOUNT || '2.00');

// Currency settings
export const CURRENCY = 'RON';
export const MIN_AMOUNT = 1; // Minimum amount in RON

/**
 * Format amount for Stripe (convert to smallest currency unit)
 * For RON, 1 RON = 100 bani
 */
export function formatAmountForStripe(amount: number, currency: string = CURRENCY): number {
  return Math.round(amount * 100);
}

/**
 * Format amount for display (convert from smallest currency unit)
 */
export function formatAmountFromStripe(amount: number, currency: string = CURRENCY): number {
  return amount / 100;
}

/**
 * Format currency for Romanian display
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ro-RO', {
    style: 'currency',
    currency: CURRENCY,
  }).format(amount);
}
