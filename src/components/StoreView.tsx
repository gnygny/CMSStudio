import React, { useMemo, useState } from 'react';
import { ShoppingCart, Plus, Trash2, Tag, CreditCard, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle, StoreCoupon, StoreOrder, StoreProduct } from '../types/cms';
import { calculateCartSummary, formatCurrency, type CartItem } from '../utils/store';
import { slugify } from '../utils/blueprints';
import { PaymentSecretsCard } from './PaymentSecretsCard';

interface StoreViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

export const StoreView: React.FC<StoreViewProps> = ({ state, onStateChange }) => {
  const [tab, setTab] = useState<'storefront' | 'catalog' | 'coupons' | 'gateways' | 'orders'>('storefront');

  // Interactive Storefront Cart
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, { size: string; option: string }>>({});
  const [couponInput, setCouponInput] = useState('');
  const [checkoutGateway, setCheckoutGateway] = useState('Stripe Cards');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  // Catalog form
  const [prodTitle, setProdTitle] = useState('');
  const [prodPrice, setProdPrice] = useState(48);
  const [prodSizes, setProdSizes] = useState('Standard, Collector');
  const [prodOptions, setProdOptions] = useState('Unsigned, Signed');
  const [prodDesc, setProdDesc] = useState('');

  // Coupon form
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'percent' | 'fixed'>('percent');
  const [cpnVal, setCpnVal] = useState(10);
  const [cpnMin, setCpnMin] = useState(25);

  const [gwDraft, setGwDraft] = useState(state.paymentGateways);

  const summary = useMemo(
    () => calculateCartSummary(cart, state.products, state.coupons, couponInput),
    [cart, state.products, state.coupons, couponInput]
  );

  const addToCart = (product: StoreProduct) => {
    const picked = selectedOptions[product.id] || {
      size: product.sizes[0] || '',
      option: product.options[0] || '',
    };
    setCart((prev) => {
      const idx = prev.findIndex(
        (c) => c.productId === product.id && c.size === picked.size && c.option === picked.option
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { productId: product.id, size: picked.size, option: picked.option, quantity: 1 }];
    });
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || !customerName.trim() || !customerEmail.trim()) return;
    const order: StoreOrder = {
      id: `ord-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      items: cart.map((c) => {
        const p = state.products.find((x) => x.id === c.productId)!;
        return {
          productId: c.productId,
          title: p.title,
          size: c.size,
          option: c.option,
          quantity: c.quantity,
          unitPrice: p.price,
        };
      }),
      couponCode: summary.appliedCoupon?.code,
      discount: summary.discount,
      total: summary.total,
      currency: 'USD',
      gateway: checkoutGateway,
      status: 'paid',
    };
    const res = await api.saveCollection('orders', [order, ...state.orders]);
    onStateChange(res.state);
    setCart([]);
    setCouponInput('');
    setCustomerName('');
    setCustomerEmail('');
    setOrderNotice(`Order ${order.id} recorded via ${checkoutGateway} (${formatCurrency(order.total)}).`);
    setTimeout(() => setOrderNotice(null), 4000);
  };

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodTitle.trim()) return;
    const item: StoreProduct = {
      id: `prod-${Date.now()}`,
      title: prodTitle.trim(),
      slug: slugify(prodTitle),
      price: Number(prodPrice) || 0,
      currency: 'USD',
      image: state.media.find((m) => m.kind === 'image')?.url || '',
      description: prodDesc.trim(),
      sizes: prodSizes.split(',').map((s) => s.trim()).filter(Boolean),
      options: prodOptions.split(',').map((s) => s.trim()).filter(Boolean),
      stock: 25,
      active: true,
    };
    const res = await api.saveCollection('products', [item, ...state.products]);
    onStateChange(res.state);
    setProdTitle('');
    setProdDesc('');
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpnCode.trim()) return;
    const cpn: StoreCoupon = {
      id: `cpn-${Date.now()}`,
      code: cpnCode.trim().toUpperCase(),
      discountType: cpnType,
      value: Number(cpnVal) || 0,
      minSubtotal: Number(cpnMin) || 0,
      active: true,
    };
    const res = await api.saveCollection('coupons', [...state.coupons, cpn]);
    onStateChange(res.state);
    setCpnCode('');
  };

  const enabledGateways = [
    gwDraft.stripe.enabled && gwDraft.stripe.label,
    gwDraft.paypal.enabled && gwDraft.paypal.label,
    gwDraft.applePay.enabled && gwDraft.applePay.label,
    gwDraft.googlePay.enabled && gwDraft.googlePay.label,
    gwDraft.sepaBank.enabled && gwDraft.sepaBank.label,
    gwDraft.klarna.enabled && gwDraft.klarna.label,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Store, Shopping Cart &amp; Gateways
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Sell articles &amp; editions with sizes/options, coupons, and Stripe, PayPal, Apple Pay, Google Pay &amp; SEPA gateways
        </p>
      </div>

      {orderNotice && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{orderNotice}</span>
        </div>
      )}

      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
        {[
          { id: 'storefront', label: `Live Storefront & Cart (${summary.itemCount})` },
          { id: 'catalog', label: `Products (${state.products.length})` },
          { id: 'coupons', label: `Coupons (${state.coupons.length})` },
          { id: 'gateways', label: 'Payment Gateways' },
          { id: 'orders', label: `Orders (${state.orders.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* LIVE STOREFRONT & CART */}
      {tab === 'storefront' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5 h-fit">
            {state.products.filter((p) => p.active).map((prod) => {
              const sel = selectedOptions[prod.id] || {
                size: prod.sizes[0] || '',
                option: prod.options[0] || '',
              };
              return (
                <div
                  key={prod.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                >
                  {prod.image && (
                    <img
                      src={prod.image}
                      alt={prod.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-44 object-cover"
                    />
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                          {prod.title}
                        </h3>
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white shrink-0">
                          {formatCurrency(prod.price, prod.currency)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                        {prod.description}
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {prod.sizes.length > 0 && (
                        <select
                          aria-label={`Select size for ${prod.title}`}
                          value={sel.size}
                          onChange={(e) =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [prod.id]: { ...sel, size: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          {prod.sizes.map((s) => (
                            <option key={s} value={s}>
                              Format / Size: {s}
                            </option>
                          ))}
                        </select>
                      )}
                      {prod.options.length > 0 && (
                        <select
                          aria-label={`Select option for ${prod.title}`}
                          value={sel.option}
                          onChange={(e) =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [prod.id]: { ...sel, option: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          {prod.options.map((o) => (
                            <option key={o} value={o}>
                              Option: {o}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => addToCart(prod)}
                        className="w-full py-2 px-3 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Shopping Cart + Coupon + Checkout */}
          <form
            onSubmit={placeOrder}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-blue-600" />
                Shopping Cart
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {summary.itemCount} item{summary.itemCount === 1 ? '' : 's'}
              </span>
            </div>

            {cart.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                Your cart is empty. Add an edition to test coupons and gateways.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {cart.map((c, idx) => {
                  const p = state.products.find((x) => x.id === c.productId);
                  if (!p) return null;
                  return (
                    <div key={`${c.productId}-${idx}`} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-white truncate">{p.title}</div>
                        <div className="text-slate-500">
                          {c.size} {c.option ? `· ${c.option}` : ''} × {c.quantity}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono tabular-nums">{formatCurrency(p.price * c.quantity)}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${p.title} from cart`}
                          onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div>
              <label htmlFor="cart-coupon" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Coupon Code (Try VERSELIO15)
              </label>
              <input
                id="cart-coupon"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="VERSELIO15"
                className="w-full px-3 py-1.5 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              {summary.couponError && (
                <p className="text-[11px] text-red-600 mt-1">{summary.couponError}</p>
              )}
              {summary.appliedCoupon && (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
                  Applied {summary.appliedCoupon.code} (-{formatCurrency(summary.discount)})
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs font-mono tabular-nums">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{formatCurrency(summary.subtotal)}</span>
              </div>
              {summary.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Discount</span>
                  <span>-{formatCurrency(summary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-1">
                <span>Total</span>
                <span>{formatCurrency(summary.total)}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer full name"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                required={cart.length > 0}
              />
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Receipt email"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                required={cart.length > 0}
              />
              <select
                aria-label="Payment gateway"
                value={checkoutGateway}
                onChange={(e) => setCheckoutGateway(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {enabledGateways.map((g) => (
                  <option key={g} value={g}>
                    Pay via {g}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={cart.length === 0}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
              >
                Complete Checkout ({formatCurrency(summary.total)})
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CATALOG CRUD */}
      {tab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={createProduct}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Add Store Article
            </h2>
            <input
              type="text"
              value={prodTitle}
              onChange={(e) => setProdTitle(e.target.value)}
              placeholder="Product title"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <input
              type="number"
              min={1}
              value={prodPrice}
              onChange={(e) => setProdPrice(Number(e.target.value))}
              placeholder="Price USD"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={prodSizes}
              onChange={(e) => setProdSizes(e.target.value)}
              placeholder="Sizes (comma separated)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={prodOptions}
              onChange={(e) => setProdOptions(e.target.value)}
              placeholder="Options (comma separated)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <textarea
              rows={2}
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              placeholder="Product description"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {state.products.map((p) => (
              <div key={p.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{p.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">{formatCurrency(p.price, p.currency)}</span> · Stock {p.stock} · Sizes: {p.sizes.join(', ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await api.saveCollection('products', state.products.filter((x) => x.id !== p.id));
                    onStateChange(res.state);
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COUPONS */}
      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={createCoupon}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-blue-600" />
              Create Coupon
            </h2>
            <input
              type="text"
              value={cpnCode}
              onChange={(e) => setCpnCode(e.target.value)}
              placeholder="CODE (e.g. SPRING25)"
              className="w-full px-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={cpnType}
                onChange={(e) => setCpnType(e.target.value as 'percent' | 'fixed')}
                className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed ($)</option>
              </select>
              <input
                type="number"
                min={1}
                value={cpnVal}
                onChange={(e) => setCpnVal(Number(e.target.value))}
                className="px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <input
              type="number"
              min={0}
              value={cpnMin}
              onChange={(e) => setCpnMin(Number(e.target.value))}
              placeholder="Min subtotal ($)"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              Add Coupon
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {state.coupons.map((c) => (
              <div key={c.id} className="px-5 py-4 flex items-center justify-between">
                <div>
                  <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{c.code}</div>
                  <div className="text-xs text-slate-500">
                    {c.discountType === 'percent' ? `${c.value}% off` : `$${c.value} off`} · Min spend ${c.minSubtotal} · {c.active ? 'Active' : 'Disabled'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await api.saveCollection('coupons', state.coupons.filter((x) => x.id !== c.id));
                    onStateChange(res.state);
                  }}
                  className="p-1.5 text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAYMENT GATEWAYS */}
      {tab === 'gateways' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  Payment Gateways
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enable checkout methods and manage encrypted Stripe &amp; PayPal credentials below
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await api.saveCollection('paymentGateways', gwDraft);
                  onStateChange(res.state);
                  setOrderNotice('Payment gateway preferences saved.');
                  setTimeout(() => setOrderNotice(null), 2500);
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
              >
                Save Gateways
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(
                [
                  ['stripe', 'Stripe Cards (Visa / Mastercard / Amex)'],
                  ['paypal', 'PayPal Express & Post Paywall'],
                  ['applePay', 'Apple Pay'],
                  ['googlePay', 'Google Pay'],
                  ['sepaBank', 'SEPA Instant Bank Transfer'],
                  ['klarna', 'Klarna Pay Later'],
                ] as const
              ).map(([key, title]) => (
                <label
                  key={key}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">{title}</div>
                    <div className="text-xs text-slate-500">
                      {gwDraft[key].enabled ? 'Active at checkout' : 'Disabled'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={gwDraft[key].enabled}
                    onChange={(e) =>
                      setGwDraft((prev) => ({
                        ...prev,
                        [key]: { ...prev[key], enabled: e.target.checked },
                      }))
                    }
                  />
                </label>
              ))}
            </div>
          </div>

          <PaymentSecretsCard
            onSaved={(msg) => {
              setOrderNotice(msg);
              setTimeout(() => setOrderNotice(null), 3500);
            }}
          />
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {state.orders.map((ord) => (
            <div key={ord.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  <span className="font-mono">{ord.id}</span> · {ord.customerName} ({ord.customerEmail})
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {ord.gateway} · {ord.items.map((i) => `${i.title} ×${i.quantity}`).join(', ')}
                  {ord.couponCode ? ` · Coupon ${ord.couponCode}` : ''}
                </div>
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatCurrency(ord.total, ord.currency)} · {ord.status}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
