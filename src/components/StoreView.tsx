import React, { useMemo, useState } from 'react';
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Tag,
  CreditCard,
  CheckCircle2,
  Check,
  ArrowRight,
  Package,
  Lock,
  Download,
  FileText,
  ShoppingBag,
  ExternalLink,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle, StoreCoupon, StoreOrder, StoreProduct } from '../types/cms';
import {
  addOrIncrementCartItem,
  calculateCartSummary,
  formatCurrency,
  updateCartItemQuantity,
  type CartItem,
} from '../utils/store';
import { slugify } from '../utils/blueprints';
import { triggerInvoicePdfDownload } from '../utils/invoicePdf';
import { PaymentSecretsCard } from './PaymentSecretsCard';
import { CheckoutModal } from './CheckoutModal';
import { AnimatedLottieIcon } from './AnimatedLottieIcon';

interface StoreViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

export const StoreView: React.FC<StoreViewProps> = ({ state, onStateChange }) => {
  const [tab, setTab] = useState<'storefront' | 'catalog' | 'coupons' | 'gateways' | 'orders'>('storefront');

  // Interactive Storefront Cart & Product Selection
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, { size: string; option: string; quantity: number }>
  >({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  // Catalog form
  const [prodTitle, setProdTitle] = useState('');
  const [prodPrice, setProdPrice] = useState(48);
  const [prodStock, setProdStock] = useState(25);
  const [prodSizes, setProdSizes] = useState('Standard, Collector');
  const [prodOptions, setProdOptions] = useState('Unsigned, Signed');
  const [prodDesc, setProdDesc] = useState('');
  const [prodIsDigital, setProdIsDigital] = useState(false);
  const [prodDigitalFileName, setProdDigitalFileName] = useState('');
  const [prodDigitalFileUrl, setProdDigitalFileUrl] = useState('');
  const [prodShopifyVariantId, setProdShopifyVariantId] = useState('');

  // Coupon form
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'percent' | 'fixed'>('percent');
  const [cpnVal, setCpnVal] = useState(10);
  const [cpnMin, setCpnMin] = useState(25);

  const [gwDraft, setGwDraft] = useState(() => ({
    ...state.paymentGateways,
    shopify: state.paymentGateways.shopify || {
      enabled: false,
      label: 'Shopify Checkout',
      storeDomain: 'verselio-studio.myshopify.com',
      checkoutMode: 'cart-permalink' as const,
      defaultVariantId: '',
      notePrefix: 'Verselio Store',
    },
  }));

  const summary = useMemo(
    () => calculateCartSummary(cart, state.products, state.coupons, couponInput),
    [cart, state.products, state.coupons, couponInput]
  );

  const getProductSelection = (product: StoreProduct) =>
    selectedOptions[product.id] || {
      size: product.sizes[0] || '',
      option: product.options[0] || '',
      quantity: 1,
    };

  const getInCartCount = (productId: string) =>
    cart.filter((c) => c.productId === productId).reduce((sum, c) => sum + c.quantity, 0);

  const addToCart = (product: StoreProduct) => {
    if (product.stock <= 0) return;
    const picked = getProductSelection(product);
    const inCart = getInCartCount(product.id);
    if (inCart >= product.stock) {
      setOrderNotice(`Maximum available stock (${product.stock}) for "${product.title}" is already in your cart.`);
      setTimeout(() => setOrderNotice(null), 3500);
      return;
    }

    setCart((prev) =>
      addOrIncrementCartItem(
        prev,
        {
          productId: product.id,
          size: picked.size,
          option: picked.option,
          quantity: picked.quantity,
        },
        product.stock
      )
    );
    setRecentlyAddedId(product.id);
    setTimeout(() => {
      setRecentlyAddedId((cur) => (cur === product.id ? null : cur));
    }, 1400);
  };

  const adjustCartQty = (idx: number, delta: number) => {
    const item = cart[idx];
    if (!item) return;
    const prod = state.products.find((p) => p.id === item.productId);
    setCart((prev) => updateCartItemQuantity(prev, idx, delta, prod?.stock));
  };

  const handleOrderComplete = (order: StoreOrder, nextState?: CmsStateBundle) => {
    if (nextState) {
      onStateChange(nextState);
    }
    setCart([]);
    setCouponInput('');
    setOrderNotice(
      `Payment confirmed — Order ${order.id} (${formatCurrency(order.total, order.currency)}) via ${order.gateway}.`
    );
    setTimeout(() => setOrderNotice(null), 6000);
  };

  const toggleOrderFulfilled = async (orderId: string) => {
    const updated = state.orders.map((o) =>
      o.id === orderId ? { ...o, status: o.status === 'fulfilled' ? ('paid' as const) : ('fulfilled' as const) } : o
    );
    const res = await api.saveCollection('orders', updated);
    onStateChange(res.state);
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
      stock: Math.max(0, Number(prodStock) || 0),
      isDigital: prodIsDigital,
      digitalFileName: prodIsDigital ? (prodDigitalFileName.trim() || `${slugify(prodTitle)}.pdf`) : undefined,
      digitalFileUrl: prodIsDigital && prodDigitalFileUrl.trim() ? prodDigitalFileUrl.trim() : undefined,
      shopifyVariantId: prodShopifyVariantId.trim() || undefined,
      active: true,
    };
    const res = await api.saveCollection('products', [item, ...state.products]);
    onStateChange(res.state);
    setProdTitle('');
    setProdDesc('');
    setProdIsDigital(false);
    setProdDigitalFileName('');
    setProdDigitalFileUrl('');
    setProdShopifyVariantId('');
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

  const activeCoupons = state.coupons.filter((c) => c.active);

  const storeHidden = Boolean(state.siteSettings.storeHidden);

  const toggleStoreVisibility = async () => {
    const nextHidden = !storeHidden;
    const res = await api.saveCollection('siteSettings', {
      ...state.siteSettings,
      storeHidden: nextHidden,
    });
    onStateChange(res.state);
    setOrderNotice(
      nextHidden
        ? 'Store hidden — store.html, store-data.json, and storefront scripts are excluded from CMS output.'
        : 'Store restored — store.html and storefront checkout are active in CMS output.'
    );
    setTimeout(() => setOrderNotice(null), 5000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/70 flex items-center justify-center shrink-0">
            <AnimatedLottieIcon name="store" size={34} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Store, Shopping Cart &amp; Checkout
              </h1>
              {storeHidden && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  <EyeOff className="w-3 h-3" />
                  Hidden from Site
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select editions and options, manage your shopping cart, apply coupons, and complete multi-gateway payments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => void toggleStoreVisibility()}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
              storeHidden
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {storeHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{storeHidden ? 'Show Store on Site' : 'Hide Store from Site'}</span>
          </button>

          {tab === 'storefront' && summary.itemCount > 0 && (
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm cursor-pointer shrink-0"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>
                Checkout ({summary.itemCount} · {formatCurrency(summary.total)})
              </span>
            </button>
          )}
        </div>
      </div>

      {storeHidden && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200"
        >
          <span className="inline-flex items-center gap-2">
            <EyeOff className="w-4 h-4 shrink-0" />
            <span>
              <strong>Store is currently hidden.</strong> It will not be rendered in your exported HTML5 site, navigation menus, sitemap, or search index, and public storefront checkout is locked.
            </span>
          </span>
        </div>
      )}

      {orderNotice && (
        <div
          role="status"
          className="flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{orderNotice}</span>
        </div>
      )}

      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full">
        {[
          { id: 'storefront', label: `Storefront & Cart (${summary.itemCount})` },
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
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
            {state.products.filter((p) => p.active).map((prod) => {
              const sel = getProductSelection(prod);
              const inCart = getInCartCount(prod.id);
              const remaining = Math.max(0, prod.stock - inCart);
              const isJustAdded = recentlyAddedId === prod.id;
              const outOfStock = prod.stock <= 0;

              return (
                <article
                  key={prod.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  {prod.image && (
                    <div className="relative">
                      <img
                        src={prod.image}
                        alt={prod.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-44 object-cover"
                      />
                      <span
                        className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium backdrop-blur-xs ${
                          outOfStock
                            ? 'bg-red-600/90 text-white'
                            : prod.stock <= 5
                              ? 'bg-amber-600/90 text-white'
                              : 'bg-slate-900/80 text-white'
                        }`}
                      >
                        {outOfStock ? 'Out of stock' : `${prod.stock} in stock`}
                      </span>
                    </div>
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                          {prod.title}
                        </h3>
                        <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                          {formatCurrency(prod.price, prod.currency)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                        {prod.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      {/* Selectable Size Chips */}
                      {prod.sizes.length > 0 && (
                        <div>
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                            Format / Size
                          </div>
                          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Select size for ${prod.title}`}>
                            {prod.sizes.map((s) => {
                              const active = sel.size === s;
                              return (
                                <button
                                  key={s}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() =>
                                    setSelectedOptions((prev) => ({
                                      ...prev,
                                      [prod.id]: { ...sel, size: s },
                                    }))
                                  }
                                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                                  }`}
                                >
                                  {s}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Selectable Option Chips */}
                      {prod.options.length > 0 && (
                        <div>
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                            Edition Option
                          </div>
                          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Select option for ${prod.title}`}>
                            {prod.options.map((o) => {
                              const active = sel.option === o;
                              return (
                                <button
                                  key={o}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() =>
                                    setSelectedOptions((prev) => ({
                                      ...prev,
                                      [prod.id]: { ...sel, option: o },
                                    }))
                                  }
                                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-blue-600 text-white border-blue-600'
                                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                                  }`}
                                >
                                  {o}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Quantity Stepper + Add to Cart Button */}
                      <div className="flex items-center gap-2 pt-1">
                        <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${prod.title}`}
                            disabled={outOfStock || sel.quantity <= 1}
                            onClick={() =>
                              setSelectedOptions((prev) => ({
                                ...prev,
                                [prod.id]: { ...sel, quantity: Math.max(1, sel.quantity - 1) },
                              }))
                            }
                            className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                            {sel.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${prod.title}`}
                            disabled={outOfStock || sel.quantity >= Math.max(1, remaining)}
                            onClick={() =>
                              setSelectedOptions((prev) => ({
                                ...prev,
                                [prod.id]: {
                                  ...sel,
                                  quantity: Math.min(Math.max(1, remaining), sel.quantity + 1),
                                },
                              }))
                            }
                            className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={outOfStock || remaining === 0}
                          onClick={() => addToCart(prod)}
                          aria-label={`Add ${prod.title} to cart`}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            isJustAdded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white'
                          }`}
                        >
                          {outOfStock ? (
                            <span>Out of Stock</span>
                          ) : remaining === 0 ? (
                            <span>Max in Cart</span>
                          ) : isJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Added to Cart</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>Add to Cart</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Sticky Shopping Cart & Payment Launch Panel */}
          <aside
            aria-label="Shopping Cart"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 xl:sticky xl:top-6 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-blue-600" />
                Shopping Cart
              </h2>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {summary.itemCount} item{summary.itemCount === 1 ? '' : 's'}
                </span>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-[11px] text-red-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {cart.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 px-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
                <ShoppingCart className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-700" />
                <div className="font-medium text-slate-700 dark:text-slate-300">Your cart is empty</div>
                <p>Select a size or option on any store item and click Add to Cart to start checkout.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {cart.map((c, idx) => {
                  const p = state.products.find((x) => x.id === c.productId);
                  if (!p) return null;
                  return (
                    <div key={`${c.productId}-${c.size}-${c.option}-${idx}`} className="py-3 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">{p.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {[c.size, c.option].filter(Boolean).join(' · ') || 'Standard'}
                          </div>
                        </div>
                        <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white shrink-0">
                          {formatCurrency(p.price * c.quantity, p.currency)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${p.title} in cart`}
                            onClick={() => adjustCartQty(idx, -1)}
                            className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 font-mono text-[11px] font-semibold tabular-nums">
                            {c.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${p.title} in cart`}
                            disabled={getInCartCount(p.id) >= p.stock}
                            onClick={() => adjustCartQty(idx, 1)}
                            className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          aria-label={`Remove ${p.title} from cart`}
                          onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                          className="inline-flex items-center gap-1 text-[11px] text-red-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Coupon Code */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <label htmlFor="cart-coupon" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Promo / Coupon Code
              </label>
              <div className="flex gap-1.5">
                <input
                  id="cart-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter code (e.g. VERSELIO15)"
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                {couponInput && (
                  <button
                    type="button"
                    onClick={() => setCouponInput('')}
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              {activeCoupons.length > 0 && !summary.appliedCoupon && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Available:</span>
                  {activeCoupons.slice(0, 3).map((cp) => (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => setCouponInput(cp.code)}
                      className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-[11px] font-mono text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      {cp.code}
                    </button>
                  ))}
                </div>
              )}
              {summary.couponError && (
                <p className="text-[11px] text-red-600">{summary.couponError}</p>
              )}
              {summary.appliedCoupon && (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  Applied {summary.appliedCoupon.code} (-{formatCurrency(summary.discount)})
                </p>
              )}
            </div>

            {/* Totals */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs font-mono tabular-nums">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{formatCurrency(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Shipping</span>
                <span className="text-emerald-600 dark:text-emerald-400">Free</span>
              </div>
              {summary.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Discount</span>
                  <span>-{formatCurrency(summary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <span>Total</span>
                <span>{formatCurrency(summary.total)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setCheckoutOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Proceed to Payment ({formatCurrency(summary.total)})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </aside>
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
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                value={prodPrice}
                onChange={(e) => setProdPrice(Number(e.target.value))}
                placeholder="Price USD"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                min={0}
                value={prodStock}
                onChange={(e) => setProdStock(Number(e.target.value))}
                placeholder="Stock"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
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
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={prodIsDigital}
                onChange={(e) => setProdIsDigital(e.target.checked)}
                className="accent-blue-600"
              />
              <span>Digital Product (instant download after payment)</span>
            </label>
            {prodIsDigital && (
              <div className="space-y-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <input
                  type="text"
                  value={prodDigitalFileName}
                  onChange={(e) => setProdDigitalFileName(e.target.value)}
                  placeholder="Download file name (e.g. Monograph-Edition.pdf)"
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  value={prodDigitalFileUrl}
                  onChange={(e) => setProdDigitalFileUrl(e.target.value)}
                  placeholder="Optional Media Library URL (/api/media/...)"
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            )}
            <input
              type="text"
              value={prodShopifyVariantId}
              onChange={(e) => setProdShopifyVariantId(e.target.value)}
              placeholder="Shopify Variant ID (optional, e.g. 44123456789012)"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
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
                  <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{p.title}</span>
                    {p.isDigital && (
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                        Digital
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">{formatCurrency(p.price, p.currency)}</span> · Stock {p.stock} · Sizes: {p.sizes.join(', ')}
                    {p.isDigital && p.digitalFileName ? ` · File: ${p.digitalFileName}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${p.title}`}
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
                  aria-label={`Delete coupon ${c.code}`}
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
                  ['shopify', 'Shopify Checkout (Shop Pay / Cards)'],
                  ['applePay', 'Apple Pay'],
                  ['googlePay', 'Google Pay'],
                  ['sepaBank', 'SEPA Instant Bank Transfer'],
                  ['klarna', 'Klarna Pay Later'],
                ] as const
              ).map(([key, title]) => {
                const enabled = Boolean(gwDraft[key]?.enabled);
                return (
                  <label
                    key={key}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">{title}</div>
                      <div className="text-xs text-slate-500">
                        {enabled ? 'Active at checkout' : 'Disabled'}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        setGwDraft((prev) => ({
                          ...prev,
                          [key]: { ...prev[key], enabled: e.target.checked },
                        }))
                      }
                    />
                  </label>
                );
              })}
            </div>

            {/* Shopify Checkout Configuration */}
            <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                  <ShoppingBag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Shopify Checkout Settings</span>
                </div>
                <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                  HTTPS Verified Domain · Cart Permalink &amp; Storefront API
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="shopify-store-domain" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Shopify Store Domain *
                  </label>
                  <input
                    id="shopify-store-domain"
                    type="text"
                    value={gwDraft.shopify?.storeDomain || ''}
                    onChange={(e) =>
                      setGwDraft((prev) => ({
                        ...prev,
                        shopify: {
                          ...(prev.shopify || { enabled: true, label: 'Shopify Checkout', storeDomain: '', checkoutMode: 'cart-permalink' }),
                          storeDomain: e.target.value,
                        },
                      }))
                    }
                    placeholder="your-brand.myshopify.com"
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="shopify-checkout-mode" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Checkout Mode
                  </label>
                  <select
                    id="shopify-checkout-mode"
                    value={gwDraft.shopify?.checkoutMode || 'cart-permalink'}
                    onChange={(e) =>
                      setGwDraft((prev) => ({
                        ...prev,
                        shopify: {
                          ...(prev.shopify || { enabled: true, label: 'Shopify Checkout', storeDomain: '', checkoutMode: 'cart-permalink' }),
                          checkoutMode: e.target.value as 'cart-permalink' | 'storefront-api',
                        },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="cart-permalink">Cart Permalink (Zero-API Static Friendly)</option>
                    <option value="storefront-api">Storefront API + Permalink Fallback</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="shopify-default-variant" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Fallback Variant ID (Optional)
                  </label>
                  <input
                    id="shopify-default-variant"
                    type="text"
                    value={gwDraft.shopify?.defaultVariantId || ''}
                    onChange={(e) =>
                      setGwDraft((prev) => ({
                        ...prev,
                        shopify: {
                          ...(prev.shopify || { enabled: true, label: 'Shopify Checkout', storeDomain: '', checkoutMode: 'cart-permalink' }),
                          defaultVariantId: e.target.value,
                        },
                      }))
                    }
                    placeholder="44123456789012"
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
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
          {state.orders.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No store orders yet. Complete a checkout in the Storefront or Public Store to see orders here.
            </div>
          ) : (
            state.orders.map((ord) => (
              <div key={ord.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                    <span className="font-mono">{ord.id}</span>
                    <span>· {ord.customerName} ({ord.customerEmail})</span>
                    {ord.source && (
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {ord.source === 'public-store' ? 'Public Store' : 'Admin Storefront'}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {ord.gateway}
                    {ord.paymentMethodDetail && ord.paymentMethodDetail !== ord.gateway
                      ? ` (${ord.paymentMethodDetail})`
                      : ''}
                    {ord.paymentReference ? ` · Ref ${ord.paymentReference}` : ''}
                    {' · '}
                    {ord.items.map((i) => `${i.title}${i.size ? ` [${i.size}]` : ''} ×${i.quantity}`).join(', ')}
                    {ord.couponCode ? ` · Coupon ${ord.couponCode}` : ''}
                  </div>
                  {ord.shippingAddress && (
                    <div className="text-[11px] text-slate-400">
                      Address: {ord.shippingAddress}
                      {ord.customerPhone ? ` · ${ord.customerPhone}` : ''}
                      {ord.customerCompany ? ` · ${ord.customerCompany}` : ''}
                    </div>
                  )}
                  {ord.shopifyCheckoutUrl && (
                    <div className="pt-1">
                      <a
                        href={ord.shopifyCheckoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 hover:underline"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>Open Shopify Checkout</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  )}
                  {ord.digitalDownloads && ord.digitalDownloads.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {ord.digitalDownloads.map((dl) => (
                        <a
                          key={dl.productId}
                          href={dl.downloadUrl}
                          download={dl.fileName}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline"
                        >
                          <Download className="w-3 h-3" /> {dl.fileName}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(ord.total, ord.currency)} · {ord.status}
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerInvoicePdfDownload(ord, state.siteSettings)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <FileText className="w-3 h-3" />
                    <span>Invoice PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleOrderFulfilled(ord.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <Package className="w-3 h-3" />
                    <span>{ord.status === 'fulfilled' ? 'Mark Paid' : 'Mark Fulfilled'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        cart={cart}
        couponCode={couponInput}
        state={state}
        onClose={() => setCheckoutOpen(false)}
        onOrderComplete={handleOrderComplete}
        onViewOrders={() => setTab('orders')}
      />
    </div>
  );
};
