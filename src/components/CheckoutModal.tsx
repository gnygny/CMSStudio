import React, { useMemo, useState } from 'react';
import {
  X,
  Lock,
  CreditCard,
  Truck,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Loader2,
  Building2,
  Wallet,
  Sparkles,
  Download,
  FileText,
  ShoppingBag,
  ExternalLink,
} from 'lucide-react';
import { api } from '../api/client';
import { formatInvoiceNumber, triggerInvoicePdfDownload } from '../utils/invoicePdf';
import type { CmsStateBundle, StoreOrder } from '../types/cms';
import {
  calculateCartSummary,
  detectCardBrand,
  formatCardExpiry,
  formatCardNumber,
  formatCurrency,
  getEnabledGatewayList,
  maskPaymentDetail,
  validateCheckoutCustomer,
  validateCheckoutPayment,
  type CartItem,
  type CheckoutCustomerInfo,
  type CheckoutPaymentInput,
  type PaymentGatewayId,
} from '../utils/store';

interface CheckoutModalProps {
  open: boolean;
  cart: CartItem[];
  couponCode: string;
  state: CmsStateBundle;
  onClose: () => void;
  onOrderComplete: (order: StoreOrder, nextState?: CmsStateBundle) => void;
  onViewOrders: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  cart,
  couponCode,
  state,
  onClose,
  onOrderComplete,
  onViewOrders,
}) => {
  const enabledGateways = useMemo(
    () => getEnabledGatewayList(state.paymentGateways),
    [state.paymentGateways]
  );

  const summary = useMemo(
    () => calculateCartSummary(cart, state.products, state.coupons, couponCode),
    [cart, state.products, state.coupons, couponCode]
  );

  const [step, setStep] = useState<'shipping' | 'payment' | 'confirmation'>('shipping');
  const [customer, setCustomer] = useState<CheckoutCustomerInfo>({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    customerCompany: '',
    customerVat: '',
    shippingAddress: '',
    city: '',
    postalCode: '',
    country: 'United States',
    billingSameAsShipping: true,
    billingAddress: '',
  });
  const [customerErrors, setCustomerErrors] = useState<Record<string, string>>({});

  const [gatewayId, setGatewayId] = useState<PaymentGatewayId>(
    enabledGateways[0]?.id || 'stripe'
  );
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [paypalEmail, setPaypalEmail] = useState('');
  const [sepaIban, setSepaIban] = useState('');
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({});

  const [processing, setProcessing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<StoreOrder | null>(null);

  if (!open) return null;

  const activeGatewayId: PaymentGatewayId = enabledGateways.some((g) => g.id === gatewayId)
    ? gatewayId
    : enabledGateways[0]?.id || 'stripe';

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateCheckoutCustomer(customer);
    setCustomerErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!cardholderName.trim()) setCardholderName(customer.customerName.trim());
    if (!paypalEmail.trim()) setPaypalEmail(customer.customerEmail.trim());
    setSubmitError(null);
    setStep('payment');
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const paymentInput: CheckoutPaymentInput = {
      gatewayId: activeGatewayId,
      cardholderName,
      cardNumber,
      cardExpiry,
      cardCvc,
      paypalEmail,
      sepaIban,
    };
    const errs = validateCheckoutPayment(paymentInput);
    setPaymentErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setProcessing(true);
    setSubmitError(null);
    try {
      const formattedAddress = [
        customer.shippingAddress.trim(),
        customer.city.trim(),
        customer.postalCode.trim(),
        customer.country.trim(),
      ]
        .filter(Boolean)
        .join(', ');

      const tokenGrant = await api.requestCheckoutToken().catch(() => null);

      const res = await api.submitStoreCheckout({
        items: cart.map((c) => ({
          productId: c.productId,
          size: c.size,
          option: c.option,
          quantity: c.quantity,
        })),
        couponCode: summary.appliedCoupon?.code || undefined,
        customerName: customer.customerName.trim(),
        customerEmail: customer.customerEmail.trim(),
        customerPhone: customer.customerPhone?.trim() || undefined,
        customerCompany: customer.customerCompany?.trim() || undefined,
        customerVat: customer.customerVat?.trim() || undefined,
        shippingAddress: formattedAddress,
        billingAddress: customer.billingSameAsShipping === false && customer.billingAddress?.trim()
          ? customer.billingAddress.trim()
          : formattedAddress,
        gatewayId: activeGatewayId,
        paymentMethodDetail: maskPaymentDetail(paymentInput),
        source: 'admin-storefront',
        txToken: tokenGrant?.txToken,
        idempotencyKey: tokenGrant?.idempotencyKey,
      });

      setCompletedOrder(res.order);
      setStep('confirmation');
      onOrderComplete(res.order, res.state);
    } catch (err) {
      setSubmitError((err as Error).message || 'Payment could not be completed. Please retry.');
    } finally {
      setProcessing(false);
    }
  };

  const cardBrand = detectCardBrand(cardNumber);

  const renderGatewayIcon = (id: PaymentGatewayId) => {
    if (id === 'stripe') return <CreditCard className="w-4 h-4 shrink-0" />;
    if (id === 'shopify') return <ShoppingBag className="w-4 h-4 shrink-0" />;
    if (id === 'sepaBank') return <Building2 className="w-4 h-4 shrink-0" />;
    if (id === 'klarna') return <Sparkles className="w-4 h-4 shrink-0" />;
    return <Wallet className="w-4 h-4 shrink-0" />;
  };

  const resetAndClose = () => {
    setStep('shipping');
    setCompletedOrder(null);
    setSubmitError(null);
    setPaymentErrors({});
    setCustomerErrors({});
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Store Checkout and Payment"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto">
        {/* Header & Step Progress */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Secure Store Checkout
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Server-verified pricing · Zero tracking cookies · Encrypted order vault
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close checkout"
            onClick={resetAndClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs overflow-x-auto">
          {[
            { id: 'shipping', num: 1, label: 'Contact & Shipping' },
            { id: 'payment', num: 2, label: 'Payment Method' },
            { id: 'confirmation', num: 3, label: 'Order Receipt' },
          ].map((s, idx) => {
            const isActive = step === s.id;
            const isCompleted =
              (step === 'payment' && idx === 0) ||
              (step === 'confirmation' && idx < 2);
            return (
              <React.Fragment key={s.id}>
                <div
                  className={`flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : isCompleted
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isCompleted ? '✓' : s.num}
                  </span>
                  <span>{s.label}</span>
                </div>
                {idx < 2 && <div className="h-px w-6 sm:w-10 bg-slate-200 dark:bg-slate-800 shrink-0" />}
              </React.Fragment>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5">
          {/* Main Step Form */}
          <div className="lg:col-span-3 p-5 sm:p-6">
            {step === 'shipping' && (
              <form onSubmit={handleContinueToPayment} className="space-y-4" noValidate>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Truck className="w-4 h-4 text-blue-600" />
                  <span>Shipping &amp; Receipt Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="chk-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      id="chk-name"
                      type="text"
                      value={customer.customerName}
                      onChange={(e) => {
                        setCustomer((prev) => ({ ...prev, customerName: e.target.value }));
                        setCustomerErrors((prev) => ({ ...prev, customerName: '' }));
                      }}
                      placeholder="Claire Laurent"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    {customerErrors.customerName && (
                      <p className="text-[11px] text-red-600 mt-1">{customerErrors.customerName}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="chk-email" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Receipt Email *
                    </label>
                    <input
                      id="chk-email"
                      type="email"
                      value={customer.customerEmail}
                      onChange={(e) => {
                        setCustomer((prev) => ({ ...prev, customerEmail: e.target.value }));
                        setCustomerErrors((prev) => ({ ...prev, customerEmail: '' }));
                      }}
                      placeholder="claire@studio.example"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    {customerErrors.customerEmail && (
                      <p className="text-[11px] text-red-600 mt-1">{customerErrors.customerEmail}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="chk-phone" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      id="chk-phone"
                      type="tel"
                      value={customer.customerPhone || ''}
                      onChange={(e) => setCustomer((prev) => ({ ...prev, customerPhone: e.target.value }))}
                      placeholder="+33 1 42 68 55 00"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-company" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Company (Optional)
                    </label>
                    <input
                      id="chk-company"
                      type="text"
                      value={customer.customerCompany || ''}
                      onChange={(e) => setCustomer((prev) => ({ ...prev, customerCompany: e.target.value }))}
                      placeholder="Atelier Laurent SAS"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-vat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      VAT / Tax ID (Optional)
                    </label>
                    <input
                      id="chk-vat"
                      type="text"
                      value={customer.customerVat || ''}
                      onChange={(e) => setCustomer((prev) => ({ ...prev, customerVat: e.target.value }))}
                      placeholder="FR40123456789"
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="chk-address" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Street Address *
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    value={customer.shippingAddress}
                    onChange={(e) => {
                      setCustomer((prev) => ({ ...prev, shippingAddress: e.target.value }));
                      setCustomerErrors((prev) => ({ ...prev, shippingAddress: '' }));
                    }}
                    placeholder="42 Rue de Rivoli"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  {customerErrors.shippingAddress && (
                    <p className="text-[11px] text-red-600 mt-1">{customerErrors.shippingAddress}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="chk-city" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      City *
                    </label>
                    <input
                      id="chk-city"
                      type="text"
                      value={customer.city}
                      onChange={(e) => {
                        setCustomer((prev) => ({ ...prev, city: e.target.value }));
                        setCustomerErrors((prev) => ({ ...prev, city: '' }));
                      }}
                      placeholder="Paris"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    {customerErrors.city && (
                      <p className="text-[11px] text-red-600 mt-1">{customerErrors.city}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="chk-postal" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Postal Code *
                    </label>
                    <input
                      id="chk-postal"
                      type="text"
                      value={customer.postalCode}
                      onChange={(e) => {
                        setCustomer((prev) => ({ ...prev, postalCode: e.target.value }));
                        setCustomerErrors((prev) => ({ ...prev, postalCode: '' }));
                      }}
                      placeholder="75001"
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    {customerErrors.postalCode && (
                      <p className="text-[11px] text-red-600 mt-1">{customerErrors.postalCode}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="chk-country" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Country *
                    </label>
                    <input
                      id="chk-country"
                      type="text"
                      value={customer.country}
                      onChange={(e) => {
                        setCustomer((prev) => ({ ...prev, country: e.target.value }));
                        setCustomerErrors((prev) => ({ ...prev, country: '' }));
                      }}
                      placeholder="France"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    {customerErrors.country && (
                      <p className="text-[11px] text-red-600 mt-1">{customerErrors.country}</p>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Back to Cart
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                  >
                    <span>Continue to Payment</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {step === 'payment' && (
              <form onSubmit={handleSubmitPayment} className="space-y-4" noValidate>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <CreditCard className="w-4 h-4 text-blue-600" />
                    <span>Select Payment Method</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('shipping')}
                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    Edit Shipping
                  </button>
                </div>

                {enabledGateways.length === 0 ? (
                  <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                    No payment gateways are currently enabled. Enable at least one method in the Payment Gateways tab.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Payment method">
                    {enabledGateways.map((gw) => {
                      const selected = activeGatewayId === gw.id;
                      return (
                        <button
                          key={gw.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setGatewayId(gw.id);
                            setPaymentErrors({});
                            setSubmitError(null);
                          }}
                          className={`text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 cursor-pointer ${
                            selected
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-600'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <div className={`mt-0.5 ${selected ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`}>
                            {renderGatewayIcon(gw.id)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {gw.label}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {gw.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Gateway-specific payment fields */}
                {activeGatewayId === 'stripe' && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">Card Details</span>
                      <span className="font-mono text-[11px] text-slate-500">{cardBrand}</span>
                    </div>
                    <div>
                      <label htmlFor="pay-cardholder" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Name on Card *
                      </label>
                      <input
                        id="pay-cardholder"
                        type="text"
                        value={cardholderName}
                        onChange={(e) => {
                          setCardholderName(e.target.value);
                          setPaymentErrors((p) => ({ ...p, cardholderName: '' }));
                        }}
                        placeholder="Claire Laurent"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                      {paymentErrors.cardholderName && (
                        <p className="text-[11px] text-red-600 mt-1">{paymentErrors.cardholderName}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="pay-cardnumber" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Card Number *
                      </label>
                      <input
                        id="pay-cardnumber"
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        value={cardNumber}
                        onChange={(e) => {
                          setCardNumber(formatCardNumber(e.target.value));
                          setPaymentErrors((p) => ({ ...p, cardNumber: '' }));
                        }}
                        placeholder="4242 4242 4242 4242"
                        className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                      {paymentErrors.cardNumber && (
                        <p className="text-[11px] text-red-600 mt-1">{paymentErrors.cardNumber}</p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="pay-expiry" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Expiry (MM/YY) *
                        </label>
                        <input
                          id="pay-expiry"
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          value={cardExpiry}
                          onChange={(e) => {
                            setCardExpiry(formatCardExpiry(e.target.value));
                            setPaymentErrors((p) => ({ ...p, cardExpiry: '' }));
                          }}
                          placeholder="12/29"
                          className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                        {paymentErrors.cardExpiry && (
                          <p className="text-[11px] text-red-600 mt-1">{paymentErrors.cardExpiry}</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="pay-cvc" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          CVC *
                        </label>
                        <input
                          id="pay-cvc"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          autoComplete="cc-csc"
                          value={cardCvc}
                          onChange={(e) => {
                            setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4));
                            setPaymentErrors((p) => ({ ...p, cardCvc: '' }));
                          }}
                          placeholder="424"
                          className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                        {paymentErrors.cardCvc && (
                          <p className="text-[11px] text-red-600 mt-1">{paymentErrors.cardCvc}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeGatewayId === 'paypal' && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <label htmlFor="pay-paypal" className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                      PayPal Account Email *
                    </label>
                    <input
                      id="pay-paypal"
                      type="email"
                      value={paypalEmail}
                      onChange={(e) => {
                        setPaypalEmail(e.target.value);
                        setPaymentErrors((p) => ({ ...p, paypalEmail: '' }));
                      }}
                      placeholder="buyer@paypal.example"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                    {paymentErrors.paypalEmail && (
                      <p className="text-[11px] text-red-600">{paymentErrors.paypalEmail}</p>
                    )}
                    <p className="text-[11px] text-slate-500">
                      Merchant receiver: {state.paymentGateways.paypal.merchantEmail || 'Configured in Payment Gateways'}
                    </p>
                  </div>
                )}

                {activeGatewayId === 'sepaBank' && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <label htmlFor="pay-iban" className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                      Debtor IBAN for SEPA Instant Transfer *
                    </label>
                    <input
                      id="pay-iban"
                      type="text"
                      value={sepaIban}
                      onChange={(e) => {
                        setSepaIban(e.target.value.toUpperCase());
                        setPaymentErrors((p) => ({ ...p, sepaIban: '' }));
                      }}
                      placeholder="DE89 3704 0044 0532 0130 00"
                      className="w-full px-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                    {paymentErrors.sepaIban && (
                      <p className="text-[11px] text-red-600">{paymentErrors.sepaIban}</p>
                    )}
                  </div>
                )}

                {(activeGatewayId === 'applePay' || activeGatewayId === 'googlePay' || activeGatewayId === 'klarna') && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {activeGatewayId === 'applePay'
                        ? 'Apple Pay Express Authorization'
                        : activeGatewayId === 'googlePay'
                          ? 'Google Pay Express Authorization'
                          : 'Klarna 3 Interest-Free Installments'}
                    </div>
                    <p>
                      {activeGatewayId === 'klarna'
                        ? `3 payments of ${formatCurrency(summary.total / 3)} charged every 30 days. First installment due today.`
                        : `Authorize ${formatCurrency(summary.total)} instantly using your saved digital wallet for ${customer.customerEmail}.`}
                    </p>
                  </div>
                )}

                {activeGatewayId === 'shopify' && (
                  <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-900 dark:text-emerald-200 space-y-1.5">
                    <div className="font-semibold flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Shopify Checkout (Shop Pay, Cards &amp; Local Wallets)</span>
                    </div>
                    <p className="text-emerald-800 dark:text-emerald-300">
                      Your order will be recorded with a verified Shopify Checkout handoff link for{' '}
                      <span className="font-mono font-semibold">
                        {state.paymentGateways.shopify?.storeDomain || 'configured Shopify domain'}
                      </span>
                      , pre-filled with your email and coupon code.
                    </p>
                  </div>
                )}

                {submitError && (
                  <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                    {submitError}
                  </div>
                )}

                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Only the masked payment reference is saved in your vault; raw card numbers and CVCs are never stored.</span>
                </div>

                <div className="pt-1 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('shipping')}
                    disabled={processing}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={processing || enabledGateways.length === 0}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white cursor-pointer"
                  >
                    {processing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Authorizing Payment...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Pay {formatCurrency(summary.total)} Now</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {step === 'confirmation' && completedOrder && (
              <div className="space-y-5">
                <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-base font-bold text-emerald-900 dark:text-emerald-200">
                      Payment Confirmed
                    </h3>
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                      Order <span className="font-mono font-semibold">{completedOrder.id}</span> has been paid and saved to your encrypted order ledger.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">Payment Reference</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                      {completedOrder.paymentReference || completedOrder.id}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">Payment Method</div>
                    <div className="font-medium text-slate-900 dark:text-white mt-0.5">
                      {completedOrder.gateway}
                      {completedOrder.paymentMethodDetail && completedOrder.paymentMethodDetail !== completedOrder.gateway
                        ? ` · ${completedOrder.paymentMethodDetail}`
                        : ''}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">Customer &amp; Receipt</div>
                    <div className="font-medium text-slate-900 dark:text-white mt-0.5">
                      {completedOrder.customerName}
                    </div>
                    <div className="text-slate-500">{completedOrder.customerEmail}</div>
                  </div>
                  {completedOrder.shippingAddress && (
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-[11px] text-slate-500">Billing / Shipping Address</div>
                      <div className="text-slate-900 dark:text-white mt-0.5">
                        {completedOrder.shippingAddress}
                      </div>
                      {completedOrder.customerCompany && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {completedOrder.customerCompany}
                          {completedOrder.customerVat ? ` · VAT ${completedOrder.customerVat}` : ''}
                        </div>
                      )}
                    </div>
                  )}
                  {completedOrder.pqTransactionSeal && (
                    <div className="sm:col-span-2 p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/70 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div>
                          <div className="font-semibold text-[11px]">
                            Quantum-Resistant Transaction Seal ({completedOrder.pqTransactionSeal.algorithm})
                          </div>
                          <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                            Sig {completedOrder.pqTransactionSeal.signature.slice(0, 16)}… · Key {completedOrder.pqTransactionSeal.keyFingerprint.slice(0, 12)}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-600/15 text-emerald-800 dark:text-emerald-300">
                        {completedOrder.pqTransactionSeal.gatewaySecretSealed ? 'Gateway Key Ephemerally Verified' : 'HMAC Signed'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Verified Shopify Checkout Handoff */}
                {completedOrder.shopifyCheckoutUrl && (
                  <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                        <ShoppingBag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Shopify Checkout Session Ready</span>
                      </div>
                      <p className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-0.5 truncate max-w-md font-mono">
                        {completedOrder.shopifyCheckoutUrl}
                      </p>
                    </div>
                    <a
                      href={completedOrder.shopifyCheckoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0"
                    >
                      <span>Open Shopify Checkout</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {/* Instant Digital Product Downloads */}
                {completedOrder.digitalDownloads && completedOrder.digitalDownloads.length > 0 && (
                  <div className="p-4 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                        <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Your Digital Downloads Are Ready</span>
                      </div>
                      <span className="text-[11px] font-mono text-blue-700 dark:text-blue-300">
                        {completedOrder.digitalDownloads.length} item(s)
                      </span>
                    </div>
                    <div className="space-y-2">
                      {completedOrder.digitalDownloads.map((dl) => (
                        <div
                          key={dl.productId}
                          className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200/70 dark:border-blue-800/70 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {dl.title}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono truncate">
                              {dl.fileName}
                              {dl.summary ? ` · ${dl.summary}` : ''}
                            </div>
                          </div>
                          <a
                            href={dl.downloadUrl}
                            download={dl.fileName}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download Item</span>
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => triggerInvoicePdfDownload(completedOrder, state.siteSettings)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Download Invoice PDF ({formatInvoiceNumber(completedOrder)})</span>
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetAndClose();
                        onViewOrders();
                      }}
                      className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      View Order in Orders Tab
                    </button>
                    <button
                      type="button"
                      onClick={resetAndClose}
                      className="px-5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-2 bg-slate-50 dark:bg-slate-950/70 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500">
              Order Summary
            </h3>

            <div className="divide-y divide-slate-200/70 dark:divide-slate-800 max-h-60 overflow-y-auto pr-1">
              {(completedOrder ? completedOrder.items : cart.map((c) => {
                const p = state.products.find((x) => x.id === c.productId);
                return p
                  ? {
                      productId: c.productId,
                      title: p.title,
                      size: c.size,
                      option: c.option,
                      quantity: c.quantity,
                      unitPrice: p.price,
                    }
                  : null;
              }).filter(Boolean) as StoreOrder['items']).map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-white truncate">{item.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {[item.size, item.option].filter(Boolean).join(' · ') || 'Standard'} × {item.quantity}
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200 shrink-0">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs font-mono tabular-nums">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{formatCurrency(completedOrder?.subtotal ?? summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Shipping</span>
                <span className="text-emerald-600 dark:text-emerald-400">Free</span>
              </div>
              {(completedOrder ? completedOrder.discount : summary.discount) > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>
                    Coupon ({completedOrder?.couponCode || summary.appliedCoupon?.code})
                  </span>
                  <span>-{formatCurrency(completedOrder ? completedOrder.discount : summary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>Total</span>
                <span>{formatCurrency(completedOrder ? completedOrder.total : summary.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
