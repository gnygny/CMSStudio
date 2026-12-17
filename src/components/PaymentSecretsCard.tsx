import React, { useEffect, useState } from 'react';
import { Lock, Eye, EyeOff, Save, Trash2, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { api, type PaymentSecretsStatus } from '../api/client';

interface PaymentSecretsCardProps {
  onSaved?: (msg: string) => void;
}

export const PaymentSecretsCard: React.FC<PaymentSecretsCardProps> = ({ onSaved }) => {
  const [status, setStatus] = useState<PaymentSecretsStatus | null>(null);
  const [stripeInput, setStripeInput] = useState('');
  const [paypalInput, setPaypalInput] = useState('');
  const [shopifyInput, setShopifyInput] = useState('');
  const [showStripe, setShowStripe] = useState(false);
  const [showPaypal, setShowPaypal] = useState(false);
  const [showShopify, setShowShopify] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    api
      .getPaymentSecretsStatus()
      .then(setStatus)
      .catch(() => {
        // Non-admin groups without manage_settings will not load secrets status
      });
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    onSaved?.(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!stripeInput.trim() && !paypalInput.trim() && !shopifyInput.trim()) {
      setError('Enter a Stripe secret key, PayPal client secret, or Shopify Storefront token to update.');
      return;
    }
    setSaving(true);
    try {
      const updated = await api.savePaymentSecrets({
        ...(stripeInput.trim() ? { stripeSecretKey: stripeInput.trim() } : {}),
        ...(paypalInput.trim() ? { paypalClientSecret: paypalInput.trim() } : {}),
        ...(shopifyInput.trim() ? { shopifyStorefrontToken: shopifyInput.trim() } : {}),
      });
      setStatus(updated);
      setStripeInput('');
      setPaypalInput('');
      setShopifyInput('');
      setShowStripe(false);
      setShowPaypal(false);
      setShowShopify(false);
      flash('Payment gateway secrets encrypted with ML-KEM-768 + AES-256-GCM and hidden in server vault.');
    } catch (err) {
      setError((err as Error).message || 'Could not save payment secrets.');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async (which: 'stripe' | 'paypal' | 'shopify') => {
    setError(null);
    setSaving(true);
    try {
      const updated = await api.savePaymentSecrets(
        which === 'stripe'
          ? { clearStripe: true }
          : which === 'paypal'
          ? { clearPaypal: true }
          : { clearShopify: true }
      );
      setStatus(updated);
      flash(
        which === 'stripe'
          ? 'Removed stored Stripe secret key from vault.'
          : which === 'paypal'
          ? 'Removed stored PayPal client secret from vault.'
          : 'Removed stored Shopify Storefront token from vault.'
      );
    } catch (err) {
      setError((err as Error).message || 'Could not clear secret.');
    } finally {
      setSaving(false);
    }
  };

  const sourceLabel = (src?: 'vault' | 'env' | 'none') => {
    if (src === 'vault') return 'Encrypted Vault';
    if (src === 'env') return 'Environment Secret';
    return 'Not Configured';
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-600" />
            Payment Gateway Secret Keys (Quantum-Resistant Vault)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hidden by default and sealed individually with FIPS 203 ML-KEM-768 + AES-256-GCM upon save. Keys are decrypted ephemerally only during an active payment transaction.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-mono text-emerald-800 dark:text-emerald-300 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{status?.pqAlgorithm || 'ML-KEM-768+AES-256-GCM'}</span>
          {status?.keyFingerprint && (
            <span className="opacity-75">· {status.keyFingerprint.slice(0, 12)}</span>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Stripe Secret Key */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="stripe-secret-key"
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Stripe Secret Key
            </label>
            <span
              className={`text-[11px] font-mono ${
                status?.stripeConfigured
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-400'
              }`}
            >
              {status?.stripeConfigured
                ? `•••••••• ${status.stripeHint || ''} · ${sourceLabel(status.stripeSource)}`
                : 'Not Configured'}
            </span>
          </div>
          <div className="relative flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                id="stripe-secret-key"
                type={showStripe ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={stripeInput}
                onChange={(e) => setStripeInput(e.target.value)}
                placeholder={
                  status?.stripeConfigured
                    ? 'Enter new sk_live_... or sk_test_... to replace'
                    : 'sk_live_... or sk_test_...'
                }
                className="w-full px-3 py-2 pr-9 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                aria-label={showStripe ? 'Hide Stripe secret key' : 'Show Stripe secret key'}
                onClick={() => setShowStripe((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                {showStripe ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {status?.stripeSource === 'vault' && (
              <button
                type="button"
                disabled={saving}
                aria-label="Clear stored Stripe secret key"
                onClick={() => handleClear('stripe')}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* PayPal Client Secret */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="paypal-client-secret"
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              PayPal Client Secret
            </label>
            <span
              className={`text-[11px] font-mono ${
                status?.paypalConfigured
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-400'
              }`}
            >
              {status?.paypalConfigured
                ? `•••••••• ${status.paypalHint || ''} · ${sourceLabel(status.paypalSource)}`
                : 'Not Configured'}
            </span>
          </div>
          <div className="relative flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                id="paypal-client-secret"
                type={showPaypal ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={paypalInput}
                onChange={(e) => setPaypalInput(e.target.value)}
                placeholder={
                  status?.paypalConfigured
                    ? 'Enter new PayPal client secret to replace'
                    : 'Enter PayPal REST client secret'
                }
                className="w-full px-3 py-2 pr-9 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                aria-label={showPaypal ? 'Hide PayPal client secret' : 'Show PayPal client secret'}
                onClick={() => setShowPaypal((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPaypal ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {status?.paypalSource === 'vault' && (
              <button
                type="button"
                disabled={saving}
                aria-label="Clear stored PayPal client secret"
                onClick={() => handleClear('paypal')}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Shopify Storefront Access Token */}
        <div className="space-y-1.5 md:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="shopify-storefront-token"
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Shopify Storefront API Token (Optional)
            </label>
            <span
              className={`text-[11px] font-mono ${
                status?.shopifyConfigured
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-400'
              }`}
            >
              {status?.shopifyConfigured
                ? `•••••••• ${status.shopifyHint || ''} · ${sourceLabel(status.shopifySource)}`
                : 'Not Configured (Cart Permalink works without token)'}
            </span>
          </div>
          <div className="relative flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                id="shopify-storefront-token"
                type={showShopify ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={shopifyInput}
                onChange={(e) => setShopifyInput(e.target.value)}
                placeholder={
                  status?.shopifyConfigured
                    ? 'Enter new Shopify Storefront token to replace'
                    : 'shpat_... or Storefront private access token'
                }
                className="w-full px-3 py-2 pr-9 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                aria-label={showShopify ? 'Hide Shopify token' : 'Show Shopify token'}
                onClick={() => setShowShopify((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                {showShopify ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {status?.shopifySource === 'vault' && (
              <button
                type="button"
                disabled={saving}
                aria-label="Clear stored Shopify token"
                onClick={() => handleClear('shopify')}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {status?.updatedAt
            ? `Last updated ${new Date(status.updatedAt).toLocaleString()}`
            : 'Supports both in-app encrypted vault keys and server environment variables.'}
        </span>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Encrypting...' : 'Save Payment Secrets'}</span>
        </button>
      </div>
    </form>
  );
};
