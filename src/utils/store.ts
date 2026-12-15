import type { PaymentGatewaysConfig, StoreCoupon, StoreProduct } from '../types/cms';
import { sanitizeShopifyDomain } from './security';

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

export type PaymentGatewayId = 'stripe' | 'paypal' | 'applePay' | 'googlePay' | 'sepaBank' | 'klarna' | 'shopify';

export interface CheckoutCustomerInfo {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  customerCompany?: string;
  customerVat?: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  country: string;
  billingSameAsShipping?: boolean;
  billingAddress?: string;
}

export interface CheckoutPaymentInput {
  gatewayId: PaymentGatewayId;
  cardholderName?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvc?: string;
  paypalEmail?: string;
  sepaIban?: string;
}

export function addOrIncrementCartItem(
  cart: CartItem[],
  incoming: CartItem,
  maxStock?: number
): CartItem[] {
  const safeQty = Math.max(1, Math.floor(incoming.quantity || 1));
  const stockCap = typeof maxStock === 'number' && maxStock >= 0 ? maxStock : Infinity;
  if (stockCap === 0) return cart;

  const existingTotalForProduct = cart
    .filter((c) => c.productId === incoming.productId)
    .reduce((sum, c) => sum + c.quantity, 0);

  const availableToAdd = Math.max(0, stockCap - existingTotalForProduct);
  if (availableToAdd <= 0) return cart;

  const addQty = Math.min(safeQty, availableToAdd);
  const idx = cart.findIndex(
    (c) =>
      c.productId === incoming.productId &&
      (c.size || '') === (incoming.size || '') &&
      (c.option || '') === (incoming.option || '')
  );

  if (idx >= 0) {
    const next = [...cart];
    next[idx] = { ...next[idx], quantity: next[idx].quantity + addQty };
    return next;
  }

  return [
    ...cart,
    {
      productId: incoming.productId,
      size: incoming.size || '',
      option: incoming.option || '',
      quantity: addQty,
    },
  ];
}

export function updateCartItemQuantity(
  cart: CartItem[],
  index: number,
  delta: number,
  maxStock?: number
): CartItem[] {
  if (index < 0 || index >= cart.length) return cart;
  const target = cart[index];
  const nextQty = target.quantity + delta;
  if (nextQty <= 0) {
    return cart.filter((_, i) => i !== index);
  }
  const stockCap = typeof maxStock === 'number' && maxStock >= 0 ? maxStock : Infinity;
  const otherProductQty = cart
    .filter((c, i) => i !== index && c.productId === target.productId)
    .reduce((sum, c) => sum + c.quantity, 0);
  const capped = Math.min(nextQty, Math.max(1, stockCap - otherProductQty));
  const next = [...cart];
  next[index] = { ...target, quantity: capped };
  return next;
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

export function getEnabledGatewayList(
  gateways: PaymentGatewaysConfig
): Array<{ id: PaymentGatewayId; label: string; subtitle: string }> {
  const list: Array<{ id: PaymentGatewayId; label: string; subtitle: string }> = [];
  if (gateways.stripe?.enabled) {
    list.push({
      id: 'stripe',
      label: gateways.stripe.label || 'Stripe Cards',
      subtitle: 'Visa, Mastercard, American Express',
    });
  }
  if (gateways.paypal?.enabled) {
    list.push({
      id: 'paypal',
      label: gateways.paypal.label || 'PayPal Express',
      subtitle: gateways.paypal.merchantEmail || 'Instant PayPal checkout',
    });
  }
  if (gateways.applePay?.enabled) {
    list.push({
      id: 'applePay',
      label: gateways.applePay.label || 'Apple Pay',
      subtitle: 'Touch ID / Face ID wallet authorization',
    });
  }
  if (gateways.googlePay?.enabled) {
    list.push({
      id: 'googlePay',
      label: gateways.googlePay.label || 'Google Pay',
      subtitle: 'One-tap Google Wallet checkout',
    });
  }
  if (gateways.sepaBank?.enabled) {
    list.push({
      id: 'sepaBank',
      label: gateways.sepaBank.label || 'SEPA Instant Transfer',
      subtitle: gateways.sepaBank.ibanMask || 'Direct European bank transfer',
    });
  }
  if (gateways.klarna?.enabled) {
    list.push({
      id: 'klarna',
      label: gateways.klarna.label || 'Klarna Pay Later',
      subtitle: 'Split into 3 interest-free installments',
    });
  }
  if (gateways.shopify?.enabled) {
    const cleanDomain = sanitizeShopifyDomain(gateways.shopify.storeDomain || '');
    list.push({
      id: 'shopify',
      label: gateways.shopify.label || 'Shopify Checkout',
      subtitle: cleanDomain ? `Hosted checkout · ${cleanDomain}` : 'Hosted Shopify Shop Pay & cards',
    });
  }
  return list;
}

export function sanitizeShopifyVariantId(raw?: string): string {
  const clean = String(raw || '').trim();
  const gidMatch = clean.match(/gid:\/\/shopify\/ProductVariant\/(\d{4,20})$/i);
  const digits = gidMatch ? gidMatch[1] : clean;
  return /^\d{4,20}$/.test(digits) ? digits : '';
}

export function buildShopifyCheckoutUrl(params: {
  storeDomain?: string;
  items: Array<{ productId: string; quantity: number; shopifyVariantId?: string }>;
  products?: StoreProduct[];
  defaultVariantId?: string;
  couponCode?: string;
  customerEmail?: string;
  orderId?: string;
  notePrefix?: string;
}): string | null {
  const domain = sanitizeShopifyDomain(params.storeDomain || '');
  if (!domain) return null;

  const fallbackVariant = sanitizeShopifyVariantId(params.defaultVariantId);
  const productMap = new Map((params.products || []).map((p) => [p.id, p]));
  const lineParts: string[] = [];

  for (const item of params.items || []) {
    const qty = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)));
    const prod = productMap.get(item.productId);
    const variantId =
      sanitizeShopifyVariantId(item.shopifyVariantId) ||
      sanitizeShopifyVariantId(prod?.shopifyVariantId) ||
      fallbackVariant;
    if (variantId) {
      lineParts.push(`${variantId}:${qty}`);
    }
  }

  const query = new URLSearchParams();
  if (params.couponCode && /^[A-Za-z0-9_-]{2,40}$/.test(params.couponCode.trim())) {
    query.set('discount', params.couponCode.trim().toUpperCase());
  }
  if (params.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(params.customerEmail.trim())) {
    query.set('checkout[email]', params.customerEmail.trim());
  }
  const noteParts = [params.notePrefix?.trim(), params.orderId ? `Order ${params.orderId}` : ''].filter(Boolean);
  if (noteParts.length > 0) {
    query.set('note', noteParts.join(' · ').slice(0, 120));
  }
  const qs = query.toString();
  const path = lineParts.length > 0 ? `/cart/${lineParts.join(',')}` : '/cart';
  return `https://${domain}${path}${qs ? `?${qs}` : ''}`;
}

export function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatCardExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateCardNumberLuhn(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateCardExpiry(raw: string, nowDate = new Date()): boolean {
  const match = raw.trim().match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const currentYear = nowDate.getFullYear();
  const currentMonth = nowDate.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export function validateCheckoutCustomer(info: CheckoutCustomerInfo): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!info.customerName.trim() || info.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(info.customerEmail.trim())) {
    errors.customerEmail = 'Please enter a valid receipt email address.';
  }
  if (!info.shippingAddress.trim() || info.shippingAddress.trim().length < 4) {
    errors.shippingAddress = 'Please enter a street address.';
  }
  if (!info.city.trim()) {
    errors.city = 'City is required.';
  }
  if (!info.postalCode.trim()) {
    errors.postalCode = 'Postal code is required.';
  }
  if (!info.country.trim()) {
    errors.country = 'Country is required.';
  }
  return errors;
}

export function validateCheckoutPayment(payment: CheckoutPaymentInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (payment.gatewayId === 'stripe') {
    if (!payment.cardholderName?.trim()) {
      errors.cardholderName = 'Cardholder name is required.';
    }
    if (!validateCardNumberLuhn(payment.cardNumber || '')) {
      errors.cardNumber = 'Enter a valid card number.';
    }
    if (!validateCardExpiry(payment.cardExpiry || '')) {
      errors.cardExpiry = 'Enter a valid future expiry (MM/YY).';
    }
    const cvcDigits = (payment.cardCvc || '').replace(/\D/g, '');
    if (cvcDigits.length < 3 || cvcDigits.length > 4) {
      errors.cardCvc = 'Enter a 3 or 4 digit CVC.';
    }
  } else if (payment.gatewayId === 'paypal') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((payment.paypalEmail || '').trim())) {
      errors.paypalEmail = 'Enter your PayPal account email.';
    }
  } else if (payment.gatewayId === 'sepaBank') {
    const cleanIban = (payment.sepaIban || '').replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,28}$/.test(cleanIban)) {
      errors.sepaIban = 'Enter a valid IBAN (e.g. DE89 3704 0044 0532 0130 00).';
    }
  }
  return errors;
}

export function detectCardBrand(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

export function maskPaymentDetail(payment: CheckoutPaymentInput): string {
  if (payment.gatewayId === 'stripe') {
    const digits = (payment.cardNumber || '').replace(/\D/g, '');
    const last4 = digits.slice(-4) || '0000';
    return `${detectCardBrand(digits)} •••• ${last4}`;
  }
  if (payment.gatewayId === 'paypal') {
    return `PayPal (${(payment.paypalEmail || '').trim()})`;
  }
  if (payment.gatewayId === 'sepaBank') {
    const clean = (payment.sepaIban || '').replace(/\s+/g, '').toUpperCase();
    return `SEPA ${clean.slice(0, 4)} •••• ${clean.slice(-4)}`;
  }
  if (payment.gatewayId === 'applePay') return 'Apple Pay Wallet';
  if (payment.gatewayId === 'googlePay') return 'Google Pay Wallet';
  if (payment.gatewayId === 'klarna') return 'Klarna Pay in 3';
  if (payment.gatewayId === 'shopify') return 'Shopify Checkout (Shop Pay / Cards)';
  return 'Verified Payment';
}
