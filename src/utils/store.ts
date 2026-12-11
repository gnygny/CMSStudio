import type { StoreCoupon, StoreProduct } from '../types/cms';

export interface CartItem {
  productId: string;
  size?: string;
  option?: string;
  quantity: number;
}

export interface CartSummary {
  subtotal: number;
  discount: number;
  total: number;
  appliedCoupon: StoreCoupon | null;
  couponError: string | null;
  itemCount: number;
}

export function calculateCartSummary(
  cart: CartItem[],
  products: StoreProduct[],
  coupons: StoreCoupon[],
  couponCodeInput: string
): CartSummary {
  let subtotal = 0;
  let itemCount = 0;

  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || item.quantity <= 0) continue;
    subtotal += product.price * item.quantity;
    itemCount += item.quantity;
  }

  subtotal = Math.round(subtotal * 100) / 100;

  const trimmedCode = couponCodeInput.trim().toUpperCase();
  if (!trimmedCode) {
    return {
      subtotal,
      discount: 0,
      total: subtotal,
      appliedCoupon: null,
      couponError: null,
      itemCount,
    };
  }

  const matched = coupons.find((c) => c.code.toUpperCase() === trimmedCode && c.active);
  if (!matched) {
    return {
      subtotal,
      discount: 0,
      total: subtotal,
      appliedCoupon: null,
      couponError: 'Coupon code is invalid or inactive.',
      itemCount,
    };
  }

  if (subtotal < matched.minSubtotal) {
    return {
      subtotal,
      discount: 0,
      total: subtotal,
      appliedCoupon: null,
      couponError: `Minimum subtotal of $${matched.minSubtotal.toFixed(2)} required.`,
      itemCount,
    };
  }

  const rawDiscount =
    matched.discountType === 'percent'
      ? (subtotal * matched.value) / 100
      : matched.value;
  const discount = Math.min(subtotal, Math.round(rawDiscount * 100) / 100);
  const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

  return {
    subtotal,
    discount,
    total,
    appliedCoupon: matched,
    couponError: null,
    itemCount,
  };
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  const symbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  return `${symbol}${amount.toFixed(2)}`;
}
