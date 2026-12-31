import React, { useEffect, useMemo, useState } from 'react';
import {
  Building,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  Lock,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';

type Purpose = 'product' | 'support' | 'invoice';
type PayMethod = 'card' | 'upi' | 'netbanking' | 'transfer';

const PRODUCT_LIST = [
  'HRM & Payroll Management Software',
  'School Management Software',
  'Hotel Management Software',
  'Warehouse Management Software',
  'Parking Management Software',
  'Travel Management Software',
  'Restaurant Management Software',
];

const SUPPORT_LIST = ['On-Demand Support', 'Monthly Care Plan', 'Dedicated Retainer'];

export const PaymentsPage: React.FC = () => {
  const { addPaymentRecord, settings, pageOverrides, paymentGateway } = useApp();
  const override = pageOverrides.payments;

  const availableMethods = useMemo(() => {
    const all: { id: PayMethod; label: string; icon: React.FC<{ className?: string }> }[] = [
      { id: 'card', label: 'Card', icon: CreditCard },
      { id: 'upi', label: 'UPI / QR', icon: QrCode },
      { id: 'netbanking', label: 'Net Banking', icon: Landmark },
      { id: 'transfer', label: 'Bank Transfer', icon: Building },
    ];
    const filtered = all.filter((m) => paymentGateway.enabledMethods[m.id]);
    return filtered.length > 0 ? filtered : all;
  }, [paymentGateway.enabledMethods]);

  const [purpose, setPurpose] = useState<Purpose>('product');
  const [selectedProduct, setSelectedProduct] = useState(PRODUCT_LIST[0]);
  const [selectedSupport, setSelectedSupport] = useState(SUPPORT_LIST[1]);
  const [invoiceRef, setInvoiceRef] = useState('');
  const [tier, setTier] = useState('Business Suite Plan');
  const [method, setMethod] = useState<PayMethod>(availableMethods[0].id);

  useEffect(() => {
    if (!availableMethods.some((m) => m.id === method)) {
      setMethod(availableMethods[0].id);
    }
  }, [availableMethods, method]);

  // Method-specific preview fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);
  const [bankName, setBankName] = useState('HDFC Bank');
  const [utrRef, setUtrRef] = useState('');

  // Billing details
  const [billingName, setBillingName] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [billingGst, setBillingGst] = useState('');

  // Promo code
  const [promo, setPromo] = useState('');
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  // Completed receipt
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [gatewayLiveConfigured, setGatewayLiveConfigured] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetch('/api/payments/status')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          status: {
            cashfreeConfigured?: boolean;
            payuConfigured?: boolean;
            paypalConfigured?: boolean;
          } | null
        ) => {
          if (!active || !status) return;
          const provider = paymentGateway.provider;
          const configured =
            (provider === 'cashfree' && Boolean(status.cashfreeConfigured)) ||
            (provider === 'payu' && Boolean(status.payuConfigured)) ||
            (provider === 'paypal' && Boolean(status.paypalConfigured));
          setGatewayLiveConfigured(configured);
        }
      )
      .catch(() => {
        if (active) setGatewayLiveConfigured(false);
      });
    return () => {
      active = false;
    };
  }, [paymentGateway.provider]);

  const selectedItemLabel =
    purpose === 'product'
      ? selectedProduct
      : purpose === 'support'
        ? selectedSupport
        : invoiceRef.trim() || 'Invoice Reference Pending';

  const summaryAmount =
    purpose === 'product'
      ? tier === 'Single Branch Plan'
        ? '₹15,000 – ₹35,000 (excl. GST)'
        : '₹45,000 – ₹1,20,000 (excl. GST)'
      : purpose === 'support'
        ? 'As per selected plan (excl. GST)'
        : 'Per approved invoice';

  const handleVerifyUpi = () => {
    if (!upiId.includes('@')) {
      setUpiVerified(false);
      return;
    }
    setUpiVerified(true);
  };

  const handleApplyPromo = () => {
    if (!promo.trim()) return;
    setPromoMessage(`Code "${promo.trim().toUpperCase()}" noted for invoice verification.`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const record = await addPaymentRecord({
        purpose,
        item: selectedItemLabel,
        tier: purpose === 'product' ? tier : purpose === 'support' ? 'Support Plan' : 'Invoice Payment',
        method,
        billingName: billingName.trim(),
        billingEmail: billingEmail.trim(),
        amount: summaryAmount,
        status: 'Pending',
        reference: utrRef.trim() || undefined,
        currency: paymentGateway.currency,
        gateway: paymentGateway.provider,
      });
      setReceiptId(record.id);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to record payment entry. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <section className="bg-white border-b border-light-outline-variant/50 py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Payment Gateway
            </p>
            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary mb-3">
              {override?.title || 'Software Licensing & Invoice Payments'}
            </h1>
            <p className="text-sm sm:text-base text-light-on-surface-variant">
              {override?.subtitle ||
                'Complete software license orders, technical support retainers, or project invoice payments using your preferred method.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            <span className="inline-flex items-center gap-1.5 px-3 py-2 bg-light-surface-container-low border border-light-outline-variant text-light-primary text-xs font-bold rounded-[4px] uppercase">
              {paymentGateway.provider} • {paymentGateway.currency}
            </span>
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-[4px] border ${
                paymentGateway.mode === 'live' && gatewayLiveConfigured
                  ? 'bg-success/10 border-success/20 text-success'
                  : 'bg-warning/10 border-warning/30 text-warning'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                {paymentGateway.mode === 'live' && gatewayLiveConfigured
                  ? 'Gateway Keys Configured'
                  : 'Preview / Sandbox Mode'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Checkout Layout */}
      <section className="py-12 lg:py-16 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {receiptId ? (
            <div className="relative overflow-hidden max-w-2xl mx-auto bg-white border border-light-outline-variant rounded-[8px] p-8 sm:p-10 text-center space-y-5 shadow-xs">
              <BrandWatermark variant="light" position="center" className="opacity-[0.06]" />
              <div className="relative z-10 space-y-5">
                <div className="flex items-center justify-center gap-2.5">
                  <img
                    src={IMAGES.logo}
                    alt="Global Infosoft"
                    className="w-8 h-8 object-contain"
                  />
                  <span className="font-headline font-bold text-lg text-light-primary">
                    Global Infosoft
                  </span>
                </div>
                <div className="w-14 h-14 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
                    Checkout Preview Recorded
                  </p>
                  <h2 className="font-headline font-semibold text-2xl sm:text-3xl text-light-primary">
                    Receipt Generated
                  </h2>
                </div>
              <div className="inline-block px-4 py-2 bg-light-secondary-container text-light-on-secondary-container font-mono font-bold text-sm rounded-[4px]">
                Reference: {receiptId}
              </div>
              <div className="text-left bg-light-surface border border-light-outline-variant/60 rounded-[6px] p-5 text-xs space-y-2 max-w-md mx-auto">
                <div className="flex justify-between gap-4">
                  <span className="text-light-on-surface-variant">Item</span>
                  <span className="font-semibold text-light-primary text-right">
                    {selectedItemLabel}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-light-on-surface-variant">Payment Method</span>
                  <span className="font-semibold text-light-primary uppercase">{method}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-light-on-surface-variant">Billing Email</span>
                  <span className="font-semibold text-light-primary">{billingEmail}</span>
                </div>
                <div className="flex justify-between gap-4 pt-2 border-t border-light-outline-variant/50">
                  <span className="text-light-on-surface-variant font-semibold">Amount</span>
                  <span className="font-mono font-bold text-light-primary tabular-nums">
                    {summaryAmount}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptId(null)}
                className="px-6 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
              >
                Start Another Payment
              </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left 3 Steps */}
              <div className="lg:col-span-8 space-y-6">
                {/* Step 1 */}
                <div className="bg-white border border-light-outline-variant rounded-[8px] p-6 sm:p-7 space-y-5">
                  <div className="flex items-center gap-3 pb-3 border-b border-light-outline-variant/50">
                    <span className="w-7 h-7 rounded-[4px] bg-light-primary text-white text-xs font-bold flex items-center justify-center">
                      1
                    </span>
                    <h2 className="text-lg font-bold text-light-primary">
                      Select Payment Purpose
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        { id: 'product', label: 'Software License' },
                        { id: 'support', label: 'Tech Support Plan' },
                        { id: 'invoice', label: 'Project Invoice' },
                      ] as { id: Purpose; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPurpose(opt.id)}
                        className={`px-4 py-3 rounded-[4px] text-xs font-bold border text-left transition-colors ${
                          purpose === opt.id
                            ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                            : 'bg-white border-light-outline-variant text-light-on-surface-variant hover:border-light-primary/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {purpose === 'product' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-light-primary mb-1.5">
                          Software Product
                        </label>
                        <select
                          value={selectedProduct}
                          onChange={(e) => setSelectedProduct(e.target.value)}
                          className="w-full rounded-[4px] text-sm bg-white"
                        >
                          {PRODUCT_LIST.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-light-primary mb-1.5">
                          License Tier
                        </label>
                        <select
                          value={tier}
                          onChange={(e) => setTier(e.target.value)}
                          className="w-full rounded-[4px] text-sm bg-white"
                        >
                          <option>Single Branch Plan</option>
                          <option>Business Suite Plan</option>
                          <option>Custom Deployment</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {purpose === 'support' && (
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Technical Support Plan
                      </label>
                      <select
                        value={selectedSupport}
                        onChange={(e) => setSelectedSupport(e.target.value)}
                        className="w-full rounded-[4px] text-sm bg-white"
                      >
                        {SUPPORT_LIST.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {purpose === 'invoice' && (
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Invoice Number / Reference
                      </label>
                      <input
                        required
                        type="text"
                        value={invoiceRef}
                        onChange={(e) => setInvoiceRef(e.target.value)}
                        placeholder="e.g. INV-2026-0412"
                        className="w-full rounded-[4px] text-sm bg-white font-mono"
                      />
                    </div>
                  )}
                </div>

                {/* Step 2 */}
                <div className="bg-white border border-light-outline-variant rounded-[8px] p-6 sm:p-7 space-y-5">
                  <div className="flex items-center gap-3 pb-3 border-b border-light-outline-variant/50">
                    <span className="w-7 h-7 rounded-[4px] bg-light-primary text-white text-xs font-bold flex items-center justify-center">
                      2
                    </span>
                    <h2 className="text-lg font-bold text-light-primary">Payment Method</h2>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {availableMethods.map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMethod(m.id)}
                          className={`px-3 py-3 rounded-[4px] border text-xs font-bold flex flex-col items-center gap-1.5 transition-colors ${
                            method === m.id
                              ? 'bg-light-primary text-white border-light-primary'
                              : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:border-light-primary/40'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {method === 'card' && (
                    <div className="space-y-4 pt-1">
                      <div>
                        <label className="block text-xs font-semibold text-light-primary mb-1.5">
                          Card Number (Preview Only)
                        </label>
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="0000 0000 0000 0000"
                          className="w-full rounded-[4px] text-sm font-mono bg-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-light-primary mb-1.5">
                            Expiry (MM/YY)
                          </label>
                          <input
                            type="text"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            placeholder="MM/YY"
                            className="w-full rounded-[4px] text-sm font-mono bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-light-primary mb-1.5">
                            CVV
                          </label>
                          <input
                            type="password"
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            placeholder="•••"
                            className="w-full rounded-[4px] text-sm font-mono bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {method === 'upi' && (
                    <div className="space-y-3 pt-1">
                      {paymentGateway.upiId && (
                        <div className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-[6px] p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span className="text-light-on-surface-variant">Pay to Business UPI ID:</span>
                          <span className="font-mono font-bold text-light-primary">
                            {paymentGateway.upiId}
                          </span>
                        </div>
                      )}
                      <label className="block text-xs font-semibold text-light-primary">
                        Your UPI ID
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => {
                            setUpiId(e.target.value);
                            setUpiVerified(false);
                          }}
                          placeholder="name@bank"
                          className="flex-1 rounded-[4px] text-sm font-mono bg-white"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyUpi}
                          className="px-4 py-2 bg-light-secondary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary transition-colors"
                        >
                          Verify
                        </button>
                      </div>
                      {upiVerified && (
                        <p className="text-xs font-semibold text-success">
                          UPI handle format verified for checkout preview.
                        </p>
                      )}
                    </div>
                  )}

                  {method === 'netbanking' && (
                    <div className="pt-1">
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Select Bank
                      </label>
                      <select
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full rounded-[4px] text-sm bg-white"
                      >
                        <option>HDFC Bank</option>
                        <option>ICICI Bank</option>
                        <option>State Bank of India</option>
                        <option>Axis Bank</option>
                        <option>Kotak Mahindra Bank</option>
                      </select>
                    </div>
                  )}

                  {method === 'transfer' && (
                    <div className="space-y-4 pt-1">
                      <div className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-[6px] p-4 text-xs space-y-1.5 font-mono">
                        <div>
                          <span className="text-light-on-surface-variant">Beneficiary:</span>{' '}
                          <span className="font-semibold text-light-primary">
                            {paymentGateway.merchantName || 'Global Infosoft'}
                          </span>
                        </div>
                        {paymentGateway.bankName && (
                          <div>
                            <span className="text-light-on-surface-variant">Bank:</span>{' '}
                            <span className="font-semibold text-light-primary">
                              {paymentGateway.bankName}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="text-light-on-surface-variant">Account No:</span>{' '}
                          <span className="font-semibold text-light-primary">
                            {paymentGateway.bankAccountNumber || 'Configure in Admin > Payments'}
                          </span>
                        </div>
                        <div>
                          <span className="text-light-on-surface-variant">IFSC / SWIFT:</span>{' '}
                          <span className="font-semibold text-light-primary">
                            {paymentGateway.bankIfscSwift || 'Configure in Admin > Payments'}
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-light-primary mb-1.5">
                          NEFT / RTGS / UTR Reference
                        </label>
                        <input
                          type="text"
                          value={utrRef}
                          onChange={(e) => setUtrRef(e.target.value)}
                          placeholder="Enter transfer reference number"
                          className="w-full rounded-[4px] text-sm font-mono bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 3 */}
                <div className="bg-white border border-light-outline-variant rounded-[8px] p-6 sm:p-7 space-y-4">
                  <div className="flex items-center gap-3 pb-3 border-b border-light-outline-variant/50">
                    <span className="w-7 h-7 rounded-[4px] bg-light-primary text-white text-xs font-bold flex items-center justify-center">
                      3
                    </span>
                    <h2 className="text-lg font-bold text-light-primary">
                      Billing &amp; Receipt Details
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="pay-billing-name" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Billing Name / Company
                      </label>
                      <input
                        id="pay-billing-name"
                        required
                        type="text"
                        autoComplete="name"
                        value={billingName}
                        onChange={(e) => setBillingName(e.target.value)}
                        placeholder="Company or full name"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="pay-billing-email" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Receipt Email
                      </label>
                      <input
                        id="pay-billing-email"
                        required
                        type="email"
                        autoComplete="email"
                        value={billingEmail}
                        onChange={(e) => setBillingEmail(e.target.value)}
                        placeholder="accounts@company.com"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="pay-billing-gst" className="block text-xs font-semibold text-light-primary mb-1.5">
                      GST / Tax ID (Optional)
                    </label>
                    <input
                      id="pay-billing-gst"
                      type="text"
                      value={billingGst}
                      onChange={(e) => setBillingGst(e.target.value)}
                      placeholder="Optional tax identifier"
                      className="w-full rounded-[4px] text-sm font-mono bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Right Sticky Summary */}
              <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                <div className="bg-white border border-light-outline-variant rounded-[8px] p-6 space-y-5 shadow-xs">
                  <h2 className="text-base font-bold text-light-primary pb-3 border-b border-light-outline-variant/50">
                    Order Summary
                  </h2>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between gap-3">
                      <span className="text-light-on-surface-variant">Purpose</span>
                      <span className="font-semibold text-light-primary capitalize">
                        {purpose}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-light-on-surface-variant">Selected Item</span>
                      <span className="font-semibold text-light-primary text-right">
                        {selectedItemLabel}
                      </span>
                    </div>
                    {purpose === 'product' && (
                      <div className="flex justify-between gap-3">
                        <span className="text-light-on-surface-variant">Plan Tier</span>
                        <span className="font-semibold text-light-primary">{tier}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <span className="text-light-on-surface-variant">Gateway</span>
                      <span className="font-semibold text-light-primary uppercase">
                        {paymentGateway.provider}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-light-on-surface-variant">Method</span>
                      <span className="font-semibold text-light-primary uppercase">{method}</span>
                    </div>
                    <div className="flex justify-between gap-3 pt-3 border-t border-light-outline-variant/50">
                      <span className="text-sm font-bold text-light-primary">Payable Total</span>
                      <span className="font-mono text-sm font-bold text-light-secondary tabular-nums">
                        {summaryAmount}
                      </span>
                    </div>
                  </div>

                  {/* Promo Code */}
                  <div className="space-y-2 pt-2 border-t border-light-outline-variant/40">
                    <div className="flex gap-2">
                      <input
                        id="pay-promo"
                        aria-label="Promo or quote code"
                        type="text"
                        value={promo}
                        onChange={(e) => setPromo(e.target.value)}
                        placeholder="Promo / Quote code"
                        className="flex-1 rounded-[4px] text-xs font-mono bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="px-3.5 py-2 border border-light-outline-variant text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                    {promoMessage && (
                      <p className="text-[11px] text-light-secondary font-medium">{promoMessage}</p>
                    )}
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-[6px] bg-light-error-container/50 border border-light-error/30 px-3 py-2 text-xs font-semibold text-light-error"
                    >
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 bg-light-primary text-white text-sm font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Saving Receipt...' : 'Confirm & Generate Receipt'}
                  </button>
                  <p className="text-[11px] text-light-on-surface-variant text-center leading-relaxed">
                    Preview checkout interface — no real card charge is performed.
                  </p>
                </div>

                <div className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-[8px] p-5 flex items-start gap-3">
                  <FileText className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold text-light-primary mb-1">
                      Instant Digital Receipt
                    </h3>
                    <p className="text-[11px] text-light-on-surface-variant leading-relaxed">
                      Every submission generates a unique TXN reference logged inside the portal.
                    </p>
                  </div>
                </div>

                <div className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-[8px] p-5 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold text-light-primary mb-1">Billing Assistance</h3>
                    <p className="text-[11px] text-light-on-surface-variant leading-relaxed">
                      Need a proforma invoice? Contact {settings.email} or {settings.whatsapp}.
                    </p>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
