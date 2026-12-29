import React, { useEffect, useState } from 'react';
import {
  Building,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Landmark,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { PaymentGatewayConfig, PaymentGatewayProvider } from '../../types';

interface GatewayServerStatus {
  cashfreeConfigured: boolean;
  payuConfigured: boolean;
  paypalConfigured: boolean;
}

const PROVIDERS: { id: PaymentGatewayProvider; label: string; desc: string }[] = [
  { id: 'cashfree', label: 'Cashfree', desc: 'India UPI, Cards & Net Banking' },
  { id: 'payu', label: 'PayU', desc: 'India & Global Cards, UPI, EMI' },
  { id: 'paypal', label: 'PayPal', desc: 'International Express Checkout' },
  { id: 'manual', label: 'Direct / Manual', desc: 'UPI Handle & Bank Transfer' },
];

export const PaymentGatewayPanel: React.FC = () => {
  const { paymentGateway, updatePaymentGateway, navigate } = useApp();
  const [form, setForm] = useState<PaymentGatewayConfig>(paymentGateway);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [methodWarning, setMethodWarning] = useState('');
  const [serverStatus, setServerStatus] = useState<GatewayServerStatus | null>(null);

  useEffect(() => {
    setForm(paymentGateway);
  }, [paymentGateway]);

  useEffect(() => {
    let active = true;
    fetch('/api/payments/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GatewayServerStatus | null) => {
        if (active && data) setServerStatus(data);
      })
      .catch(() => {
        // Ignore if backend status check is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleMethod = (key: keyof PaymentGatewayConfig['enabledMethods']) => {
    const next = { ...form.enabledMethods, [key]: !form.enabledMethods[key] };
    if (!Object.values(next).some(Boolean)) {
      setMethodWarning('Keep at least one payment method enabled.');
      return;
    }
    setMethodWarning('');
    setForm({ ...form, enabledMethods: next });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaved(false);
    setSaveError('');
    try {
      const updated = await updatePaymentGateway({
        ...form,
        merchantName: form.merchantName.trim() || 'Global Infosoft',
        publicKeyId: form.publicKeyId.trim(),
        upiId: form.upiId.trim(),
        bankName: form.bankName.trim(),
        bankAccountNumber: form.bankAccountNumber.trim(),
        bankIfscSwift: form.bankIfscSwift.trim(),
        autoInvoicePrefix: form.autoInvoicePrefix.trim() || 'TXN-2026',
      });
      setForm(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save changes. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const activeProviderReady =
    form.provider === 'manual'
      ? true
      : form.provider === 'cashfree'
        ? Boolean(serverStatus?.cashfreeConfigured)
        : form.provider === 'payu'
          ? Boolean(serverStatus?.payuConfigured)
          : Boolean(serverStatus?.paypalConfigured);

  return (
    <form
      onSubmit={handleSave}
      className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-light-primary">
              Payment Gateway Integration
            </h2>
            <span
              className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase border ${
                form.mode === 'live'
                  ? 'bg-success/10 text-success border-success/30'
                  : 'bg-warning/10 text-warning border-warning/30'
              }`}
            >
              {form.mode === 'live' ? 'Live Mode' : 'Test Mode'}
            </span>
          </div>
          <p className="text-[11px] text-light-on-surface-variant mt-0.5">
            Configure checkout provider, accepted payment methods, UPI handle, and bank transfer
            details synced live to the Payments page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('payments')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-light-secondary hover:text-light-primary"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Checkout Page
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Provider Selector */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-light-primary">
            Active Payment Gateway Provider
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PROVIDERS.map((p) => {
              const selected = form.provider === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setForm({ ...form, provider: p.id })}
                  className={`p-3.5 rounded-[6px] border text-left transition-colors ${
                    selected
                      ? 'bg-light-primary text-white border-light-primary'
                      : 'bg-white text-light-primary border-light-outline-variant hover:border-light-primary/40'
                  }`}
                >
                  <div className="text-xs font-bold">{p.label}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      selected ? 'text-white/80' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {p.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Security Note for Secret Keys */}
        <div className="p-3.5 rounded-[6px] border border-light-outline-variant/60 bg-light-surface-container-low/60 flex items-start gap-2.5 text-xs">
          <ShieldCheck className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" />
          <div className="space-y-1 text-light-on-surface-variant">
            <div className="font-semibold text-light-primary">
              {activeProviderReady
                ? `${form.provider.toUpperCase()} ready on server`
                : `${form.provider.toUpperCase()} server secret keys not detected yet`}
            </div>
            <p className="text-[11px] leading-relaxed">
              For security, never paste private secret keys here. Add gateway secrets (
              <span className="font-mono">CASHFREE_APP_ID</span> /{' '}
              <span className="font-mono">CASHFREE_SECRET_KEY</span>,{' '}
              <span className="font-mono">PAYU_MERCHANT_KEY</span> /{' '}
              <span className="font-mono">PAYU_MERCHANT_SALT</span>, or{' '}
              <span className="font-mono">PAYPAL_CLIENT_ID</span> /{' '}
              <span className="font-mono">PAYPAL_CLIENT_SECRET</span>) in{' '}
              <strong className="text-light-primary">Settings &gt; Secrets</strong>.
            </p>
          </div>
        </div>

        {/* Core Gateway Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Environment Mode
            </label>
            <select
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value as 'test' | 'live' })}
              className="w-full rounded-[4px] text-xs bg-white"
            >
              <option value="test">Test / Sandbox</option>
              <option value="live">Live Production</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Default Currency
            </label>
            <select
              value={form.currency}
              onChange={(e) =>
                setForm({
                  ...form,
                  currency: e.target.value as PaymentGatewayConfig['currency'],
                })
              }
              className="w-full rounded-[4px] text-xs bg-white"
            >
              <option value="INR">INR (₹) — India</option>
              <option value="USD">USD ($) — USA / Global</option>
              <option value="GBP">GBP (£) — United Kingdom</option>
              <option value="CAD">CAD ($) — Canada</option>
              <option value="AED">AED — UAE</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Merchant / Payee Name
            </label>
            <input
              type="text"
              value={form.merchantName}
              onChange={(e) => setForm({ ...form, merchantName: e.target.value })}
              placeholder="Global Infosoft"
              className="w-full rounded-[4px] text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Receipt ID Prefix
            </label>
            <input
              type="text"
              value={form.autoInvoicePrefix}
              onChange={(e) => setForm({ ...form, autoInvoicePrefix: e.target.value })}
              placeholder="TXN-2026"
              className="w-full rounded-[4px] text-xs font-mono bg-white"
            />
          </div>
        </div>

        {/* Public Key & UPI */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Public Key / Client ID (Optional, Non-Secret)
            </label>
            <input
              type="text"
              value={form.publicKeyId}
              onChange={(e) => setForm({ ...form, publicKeyId: e.target.value })}
              placeholder="e.g. Cashfree App ID or PayU Merchant Key"
              className="w-full rounded-[4px] text-xs font-mono bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Business UPI ID (Displayed on UPI Checkout)
            </label>
            <input
              type="text"
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              placeholder="e.g. globalinfosoft@okhdfcbank"
              className="w-full rounded-[4px] text-xs font-mono bg-white"
            />
          </div>
        </div>

        {/* Direct Bank Transfer Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Bank Name
            </label>
            <input
              type="text"
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              placeholder="e.g. HDFC Bank"
              className="w-full rounded-[4px] text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Account Number
            </label>
            <input
              type="text"
              value={form.bankAccountNumber}
              onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value })}
              placeholder="Shown on Bank Transfer option"
              className="w-full rounded-[4px] text-xs font-mono bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              IFSC / SWIFT Code
            </label>
            <input
              type="text"
              value={form.bankIfscSwift}
              onChange={(e) => setForm({ ...form, bankIfscSwift: e.target.value })}
              placeholder="e.g. HDFC0001234"
              className="w-full rounded-[4px] text-xs font-mono bg-white"
            />
          </div>
        </div>

        {/* Enabled Payment Methods */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-light-primary">
            Enabled Checkout Methods
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                { key: 'card', label: 'Card', icon: CreditCard },
                { key: 'upi', label: 'UPI / QR', icon: QrCode },
                { key: 'netbanking', label: 'Net Banking', icon: Landmark },
                { key: 'transfer', label: 'Bank Transfer', icon: Building },
              ] as const
            ).map(({ key, label, icon: Icon }) => {
              const active = form.enabledMethods[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleMethod(key)}
                  aria-pressed={active}
                  className={`px-3 py-2.5 rounded-[4px] border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                    active
                      ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary/40'
                      : 'bg-white text-light-on-surface-variant border-light-outline-variant opacity-60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          {methodWarning && (
            <p className="text-[11px] font-semibold text-light-error">{methodWarning}</p>
          )}
        </div>

        <div className="pt-2 border-t border-light-outline-variant/50 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving...' : 'Save Gateway Settings'}
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
              <CheckCircle2 className="w-4 h-4" />
              Changes saved successfully.
            </span>
          )}
          {saveError && (
            <span role="alert" className="text-xs font-semibold text-light-error">
              {saveError}
            </span>
          )}
        </div>
      </div>
    </form>
  );
};
