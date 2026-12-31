import React, { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SELECTABLE_SERVICES } from '../data/siteData';
import type { ContactChannel } from '../types';
import {
  getMailtoHref,
  getTelHref,
  getVideoCallHref,
  getWhatsAppHref,
  isValidEmailAddress,
  isValidPhoneNumber,
} from '../utils/contactLinks';

export const ContactPage: React.FC = () => {
  const { settings, addEnquiry, pageOverrides } = useApp();
  const override = pageOverrides.contact;

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(SELECTABLE_SERVICES[0]);
  const [channel, setChannel] = useState<ContactChannel>('Email');
  const [details, setDetails] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refId, setRefId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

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
    const cleanMsg = details.trim();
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
    if (cleanMsg.length > 0 && cleanMsg.length < 10) {
      setError('Please share at least 10 characters about your project.');
      return;
    }
    if (!consent) {
      setError('Please agree to the Privacy Policy before submitting your enquiry.');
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
          service,
          channel,
          message:
            cleanMsg ||
            `Enquiry for ${service} via ${channel}${company.trim() ? ` (${company.trim()})` : ''}.`,
          sourcePage: 'contact',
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
            'Unable to save your enquiry right now. Please try again or reach us directly via email.'
        );
        return;
      }

      addEnquiry({
        contact: cleanName,
        company: company.trim() || undefined,
        email: cleanEmail,
        phone: cleanPhone,
        interest: service,
        channel,
        details: cleanMsg || undefined,
      });
      setRefId(payload.referenceId || null);
      setSubmitted(true);
      setName('');
      setCompany('');
      setEmail('');
      setPhone('');
      setDetails('');
      setConsent(false);
    } catch {
      setError(
        'Could not reach the server to save your enquiry. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = getWhatsAppHref(
    settings.whatsapp,
    `Hello Global Infosoft, I have an enquiry regarding ${service}.`
  );
  const videoCallHref = getVideoCallHref(settings.videoCallLink);
  const mailtoHref = getMailtoHref(settings.email, `Project Enquiry: ${service}`);
  const telHref = getTelHref(settings.phone);

  return (
    <div>
      {/* Header */}
      <section className="bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
            Contact Us
          </p>
          <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary mb-4">
            {override?.title || 'Speak With Our Software & Technical Team'}
          </h1>
          <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
            {override?.subtitle ||
              'Reach out via Email, WhatsApp, or an Online Video Call — or send your requirement below and we will respond promptly.'}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Enquiry Form */}
          <div className="lg:col-span-7">
            <div
              id="contact-enquiry-form"
              className="bg-white border border-light-outline-variant rounded-[8px] p-6 sm:p-8 shadow-xs scroll-mt-24"
            >
              <div className="mb-6">
                <h2 className="font-headline font-semibold text-2xl text-light-primary mb-1">
                  Project Enquiry Form
                </h2>
                <p className="text-sm text-light-on-surface-variant">
                  Submissions are saved directly into the Admin Panel Enquiries &amp; Leads queue.
                </p>
              </div>

              {submitted ? (
                <div className="py-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-light-primary">Enquiry Received</h3>
                  {refId && (
                    <p className="font-mono text-xs font-semibold text-light-secondary">
                      Reference ID: {refId}
                    </p>
                  )}
                  <p className="text-sm text-light-on-surface-variant max-w-md mx-auto">
                    We have recorded your enquiry for{' '}
                    <span className="font-semibold text-light-primary">{service}</span> with
                    preferred follow-up via{' '}
                    <span className="font-semibold text-light-primary">{channel}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                  >
                    Submit Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div aria-hidden="true" className="hidden">
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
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
                      <label htmlFor="contact-name" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        required
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-company" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Company Name
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        autoComplete="organization"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Optional"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        required
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-phone" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Phone / WhatsApp
                      </label>
                      <input
                        id="contact-phone"
                        required
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 ..."
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-service" className="block text-xs font-semibold text-light-primary mb-1.5">
                      Service or Product Interest
                    </label>
                    <select
                      id="contact-service"
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      className="w-full rounded-[4px] text-sm bg-white"
                    >
                      {SELECTABLE_SERVICES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-light-primary mb-2">
                      Preferred Response Channel
                    </span>
                    <div className="flex flex-wrap gap-4">
                      {(['Email', 'WhatsApp', 'Video Call'] as ContactChannel[]).map((ch) => (
                        <label key={ch} className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="contact-channel"
                            checked={channel === ch}
                            onChange={() => setChannel(ch)}
                          />
                          <span className="text-xs font-semibold text-light-on-surface">{ch}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-details" className="block text-xs font-semibold text-light-primary mb-1.5">
                      Requirement Summary
                    </label>
                    <textarea
                      id="contact-details"
                      rows={4}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Describe your timeline, team size, or software needs..."
                      className="w-full rounded-[4px] text-sm bg-white resize-none"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-light-on-surface-variant cursor-pointer">
                    <input
                      id="contact-consent"
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      required
                      className="mt-0.5 shrink-0"
                    />
                    <span>
                      I agree that Global Infosoft may use these details solely to respond to my
                      enquiry in accordance with the{' '}
                      <a href="#privacy" className="underline text-light-secondary hover:text-light-primary">
                        Privacy Policy
                      </a>
                      .
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-7 py-3 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors disabled:opacity-60"
                  >
                    {submitting ? 'Sending Enquiry...' : 'Send Project Enquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right Info Cards */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-light-primary text-white rounded-[8px] p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-dark-secondary">
                Direct Contact Options
              </h2>
              <div className="space-y-3.5 text-sm">
                <div className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">WhatsApp</div>
                    {whatsappHref ? (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-light-on-primary-container/90 underline underline-offset-2 hover:text-white transition-colors"
                      >
                        {settings.whatsapp}
                      </a>
                    ) : (
                      <div className="text-xs text-light-on-primary-container/85">
                        {settings.whatsapp}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Video className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Online Video Call</div>
                    {videoCallHref ? (
                      <a
                        href={videoCallHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-light-on-primary-container/90 underline underline-offset-2 hover:text-white transition-colors break-all"
                      >
                        {settings.videoCallLink}
                      </a>
                    ) : (
                      <div className="text-xs text-light-on-primary-container/85">
                        {settings.videoCallLink}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Email</div>
                    {mailtoHref ? (
                      <a
                        href={mailtoHref}
                        className="text-xs text-light-on-primary-container/90 underline underline-offset-2 hover:text-white transition-colors"
                      >
                        {settings.email}
                      </a>
                    ) : (
                      <div className="text-xs text-light-on-primary-container/85">
                        {settings.email}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-light-primary">
                Office &amp; Contact Details
              </h2>
              <div className="space-y-3.5">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-light-primary">Office Address</div>
                    <div className="text-xs text-light-on-surface-variant">{settings.address}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-light-primary">Phone</div>
                    {telHref ? (
                      <a
                        href={telHref}
                        className="text-xs text-light-secondary underline underline-offset-2 hover:text-light-primary transition-colors"
                      >
                        {settings.phone}
                      </a>
                    ) : (
                      <div className="text-xs text-light-on-surface-variant">{settings.phone}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CalendarClock className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-light-primary">Business Hours</div>
                    <div className="text-xs text-light-on-surface-variant">
                      {settings.supportHours}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Verified Registered Office Location */}
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-[8px] p-6 text-center space-y-2.5">
              <MapPin className="w-7 h-7 text-light-primary mx-auto" />
              <div className="text-sm font-bold text-light-primary">
                Registered Office — Jamshedpur, India
              </div>
              <p className="text-xs text-light-on-surface-variant leading-relaxed max-w-sm mx-auto">
                {settings.address}
              </p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-4 py-2 mt-1 rounded-[4px] bg-white border border-light-outline-variant text-xs font-bold text-light-primary hover:border-light-primary transition-colors"
              >
                Open in Google Maps →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Policy Sections for Footer Anchor Links */}
      <section className="py-14 bg-white border-t border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div id="privacy" className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-6 scroll-mt-24 space-y-2">
            <h2 className="text-base font-bold text-light-primary">Privacy Policy</h2>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              Global Infosoft Inc uses submitted enquiry, support ticket, and job application details
              solely to respond to your request and deliver agreed services. We do not sell or rent
              personal or business contact information to third parties. To request correction or
              removal of submitted records, email{' '}
              <a href="mailto:info@globalinfosofts.com" className="underline text-light-secondary">
                info@globalinfosofts.com
              </a>
              .
            </p>
          </div>
          <div id="terms" className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-6 scroll-mt-24 space-y-2">
            <h2 className="text-base font-bold text-light-primary">Terms, Payments &amp; Refund Policy</h2>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              All website, custom software, and support engagements follow a written proposal listing
              deliverables, revision rounds, delivery timelines, hosting/domain exclusions, applicable
              taxes (GST where required), and milestone billing (standard 40% kickoff, 40% staging
              approval, 20% launch). Advance deposits may be refunded only if work has not commenced;
              completed milestones and delivered remote support sessions are non-refundable.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
