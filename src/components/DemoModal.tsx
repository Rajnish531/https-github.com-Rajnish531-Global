import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import type { ContactChannel } from '../types';
import { isValidEmailAddress, isValidPhoneNumber } from '../utils/contactLinks';

const INTEREST_OPTIONS = [
  'HRM & Payroll Management Software',
  'Website Development',
  'Ecommerce Development',
  'Custom Software Development',
  'CRM Development',
  'ERP Development',
  'Mobile App Development',
  'Digital Marketing & SEO',
  'Online Technical Support',
  'School Management Software',
  'Hotel Management Software',
  'Warehouse Management Software',
  'Parking Management Software',
  'Travel Management Software',
  'Restaurant Management Software',
];

function isPlaceholder(val?: string): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  return !trimmed || (trimmed.startsWith('[') && trimmed.endsWith(']'));
}

export const DemoModal: React.FC = () => {
  const {
    demoModalOpen,
    demoModalDefaultInterest,
    closeDemoModal,
    addEnquiry,
    settings,
    navigate,
  } = useApp();

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [interest, setInterest] = useState(demoModalDefaultInterest);
  const [channel, setChannel] = useState<ContactChannel>('WhatsApp');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refId, setRefId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (demoModalOpen) {
      setInterest(demoModalDefaultInterest);
      setSubmitted(false);
      setError(null);
      setRefId(null);
    }
  }, [demoModalOpen, demoModalDefaultInterest]);

  useEffect(() => {
    if (!demoModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDemoModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [demoModalOpen, closeDemoModal]);

  if (!demoModalOpen) return null;

  const hasWhatsapp = !isPlaceholder(settings.whatsapp);
  const hasPhone = !isPlaceholder(settings.phone);
  const hasEmail = !isPlaceholder(settings.email);
  const hasVideoLink =
    !isPlaceholder(settings.videoCallLink) &&
    /^https?:\/\//i.test(settings.videoCallLink.trim());

  const whatsappDigits = settings.whatsapp.replace(/[^\d]/g, '');
  const phoneDigits = settings.phone.replace(/[^\d+]/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    if (honeypot.trim()) {
      setError('Submission rejected.');
      return;
    }
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanNotes = notes.trim();
    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmailAddress(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidPhoneNumber(cleanPhone)) {
      setError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (cleanNotes.length > 0 && cleanNotes.length < 10) {
      setError('Please share at least 10 characters about your requirement.');
      return;
    }
    if (!consent) {
      setError('Please agree to the Privacy Policy before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          company: company.trim() || undefined,
          contact: cleanEmail,
          email: cleanEmail,
          phone: cleanPhone,
          service: interest,
          channel,
          message:
            cleanNotes ||
            `Instant contact request for ${interest} via ${channel}${company.trim() ? ` (${company.trim()})` : ''}.`,
          sourcePage: 'instant-contact-modal',
          website: honeypot,
        }),
      });
      const payload = (await resp.json().catch(() => ({}))) as {
        referenceId?: string;
        error?: string;
      };
      if (!resp.ok) {
        setError(
          payload.error ||
            'Unable to send your request right now. Please try again or use a direct contact channel above.'
        );
        return;
      }

      addEnquiry({
        contact: cleanName,
        company: company.trim() || undefined,
        email: cleanEmail,
        phone: cleanPhone,
        interest,
        channel,
        details: cleanNotes || undefined,
      });
      setRefId(payload.referenceId || null);
      setSubmitted(true);
      setName('');
      setCompany('');
      setEmail('');
      setPhone('');
      setNotes('');
      setConsent(false);
    } catch {
      setError('Could not reach the server to save your request. Please try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickChannel = (ch: ContactChannel) => {
    setChannel(ch);
    const input = document.getElementById('instant-contact-name');
    input?.focus();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-primary/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="instant-contact-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDemoModal();
      }}
    >
      <div className="bg-white rounded-[8px] border border-light-outline-variant shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-light-outline-variant/60">
          <div className="flex items-center gap-3">
            <img
              src={IMAGES.logo}
              alt="Global Infosoft"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                Fast Direct Response
              </p>
              <h2
                id="instant-contact-modal-title"
                className="text-xl font-bold text-light-primary"
              >
                Get Instant Contact
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDemoModal}
            aria-label="Close modal"
            className="w-9 h-9 rounded-[4px] flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Direct Instant Contact Channels */}
          {!submitted && (
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant">
                Connect Instantly Via
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {hasWhatsapp && whatsappDigits ? (
                  <a
                    href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                      `Hello Global Infosoft, I would like instant contact regarding ${interest}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-[6px] border border-success/30 bg-success/5 text-success hover:bg-success/10 transition-colors text-xs font-bold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleQuickChannel('WhatsApp')}
                    className={`flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-[6px] border transition-colors text-xs font-bold cursor-pointer ${
                      channel === 'WhatsApp'
                        ? 'border-success/50 bg-success/10 text-success'
                        : 'border-light-outline-variant bg-light-surface text-light-primary hover:border-success/40'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </button>
                )}

                {hasPhone && phoneDigits ? (
                  <a
                    href={`tel:${phoneDigits}`}
                    className="flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-[6px] border border-light-secondary/30 bg-light-secondary-container/40 text-light-primary hover:bg-light-secondary-container transition-colors text-xs font-bold"
                  >
                    <Phone className="w-4 h-4 text-light-secondary" />
                    <span>Call Now</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleQuickChannel('WhatsApp')}
                    className="flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-[6px] border border-light-outline-variant bg-light-surface text-light-primary hover:border-light-secondary/50 transition-colors text-xs font-bold cursor-pointer"
                  >
                    <Phone className="w-4 h-4 text-light-secondary" />
                    <span>Call Back</span>
                  </button>
                )}

                {hasVideoLink ? (
                  <a
                    href={settings.videoCallLink.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-[6px] border border-light-outline-variant bg-light-surface text-light-primary hover:border-light-secondary transition-colors text-xs font-bold"
                  >
                    <Video className="w-4 h-4 text-light-secondary" />
                    <span>Video Call</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleQuickChannel('Video Call')}
                    className={`flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-[6px] border transition-colors text-xs font-bold cursor-pointer ${
                      channel === 'Video Call'
                        ? 'border-light-secondary bg-light-secondary-container/60 text-light-primary'
                        : 'border-light-outline-variant bg-light-surface text-light-primary hover:border-light-secondary/50'
                    }`}
                  >
                    <Video className="w-4 h-4 text-light-secondary" />
                    <span>Video Call</span>
                  </button>
                )}

                {hasEmail ? (
                  <a
                    href={`mailto:${settings.email.trim()}?subject=${encodeURIComponent(
                      `Instant Contact: ${interest}`
                    )}`}
                    className="flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-[6px] border border-light-outline-variant bg-light-surface text-light-primary hover:border-light-secondary transition-colors text-xs font-bold"
                  >
                    <Mail className="w-4 h-4 text-light-secondary" />
                    <span>Email Us</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleQuickChannel('Email')}
                    className={`flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-[6px] border transition-colors text-xs font-bold cursor-pointer ${
                      channel === 'Email'
                        ? 'border-light-secondary bg-light-secondary-container/60 text-light-primary'
                        : 'border-light-outline-variant bg-light-surface text-light-primary hover:border-light-secondary/50'
                    }`}
                  >
                    <Mail className="w-4 h-4 text-light-secondary" />
                    <span>Email Us</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3 pt-1">
                <span className="h-px flex-1 bg-light-outline-variant/60" />
                <span className="text-[11px] font-medium text-light-on-surface-variant">
                  or leave your details for a quick reply
                </span>
                <span className="h-px flex-1 bg-light-outline-variant/60" />
              </div>
            </div>
          )}

          {submitted ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-light-primary">
                Instant Contact Request Sent
              </h3>
              {refId && (
                <p className="font-mono text-xs font-semibold text-light-secondary">
                  Reference ID: {refId}
                </p>
              )}
              <p className="text-sm text-light-on-surface-variant max-w-sm mx-auto leading-relaxed">
                Your enquiry for{' '}
                <span className="font-semibold text-light-primary">{interest}</span> via{' '}
                <span className="font-semibold text-light-primary">{channel}</span> has been saved
                so our team can respond quickly.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    closeDemoModal();
                    navigate('contact');
                  }}
                  className="px-5 py-2.5 border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors cursor-pointer"
                >
                  Open Contact Page
                </button>
                <button
                  type="button"
                  onClick={closeDemoModal}
                  className="px-6 py-2.5 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div aria-hidden="true" className="hidden">
                <label htmlFor="instant-contact-website">Website</label>
                <input
                  id="instant-contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>
              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-[4px] bg-light-error-container text-light-on-error-container text-xs font-semibold"
                >
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="instant-contact-name"
                    className="block text-xs font-semibold text-light-primary mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="instant-contact-name"
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:border-light-secondary focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="instant-contact-company"
                    className="block text-xs font-semibold text-light-primary mb-1.5"
                  >
                    Company Name
                  </label>
                  <input
                    id="instant-contact-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:border-light-secondary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="instant-contact-email"
                    className="block text-xs font-semibold text-light-primary mb-1.5"
                  >
                    Work Email
                  </label>
                  <input
                    id="instant-contact-email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:border-light-secondary focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="instant-contact-phone"
                    className="block text-xs font-semibold text-light-primary mb-1.5"
                  >
                    Phone / WhatsApp
                  </label>
                  <input
                    id="instant-contact-phone"
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 / +1 / +44 / +971 ..."
                    className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:border-light-secondary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="instant-contact-interest"
                  className="block text-xs font-semibold text-light-primary mb-1.5"
                >
                  Product or Service Interest
                </label>
                <select
                  id="instant-contact-interest"
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:border-light-secondary focus:outline-none"
                >
                  {INTEREST_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-light-primary mb-2">
                  Preferred Instant Response Channel
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['WhatsApp', 'Video Call', 'Email'] as ContactChannel[]).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannel(ch)}
                      className={`px-3 py-2 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                        channel === ch
                          ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                          : 'bg-white border-light-outline-variant text-light-on-surface-variant hover:border-light-primary/40'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="instant-contact-notes"
                  className="block text-xs font-semibold text-light-primary mb-1.5"
                >
                  How Can We Help?
                </label>
                <textarea
                  id="instant-contact-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share your requirement, country, or preferred time to reach you..."
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:border-light-secondary focus:outline-none resize-none"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-light-on-surface-variant cursor-pointer">
                <input
                  id="instant-contact-consent"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  required
                  className="mt-0.5 shrink-0"
                />
                <span>
                  I agree that Global Infosoft may use these details solely to respond to my
                  request under our{' '}
                  <button
                    type="button"
                    onClick={() => {
                      closeDemoModal();
                      navigate('contact', 'privacy');
                    }}
                    className="underline text-light-secondary hover:text-light-primary cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                  .
                </span>
              </label>

              <div className="pt-1 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeDemoModal}
                  className="px-4 py-2.5 text-sm font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Get Instant Contact'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
