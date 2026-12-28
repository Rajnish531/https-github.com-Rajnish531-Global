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
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addEnquiry({
      contact: name.trim(),
      company: company.trim() || undefined,
      email: email.trim(),
      phone: phone.trim(),
      interest: service,
      channel,
      details: details.trim() || undefined,
    });
    setSubmitted(true);
    setName('');
    setCompany('');
    setEmail('');
    setPhone('');
    setDetails('');
  };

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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Full Name
                      </label>
                      <input
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Company Name
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Optional"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Email Address
                      </label>
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Phone / WhatsApp
                      </label>
                      <input
                        required
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 ..."
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Service or Product Interest
                    </label>
                    <select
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
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Requirement Summary
                    </label>
                    <textarea
                      rows={4}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Describe your timeline, team size, or software needs..."
                      className="w-full rounded-[4px] text-sm bg-white resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-7 py-3 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors"
                  >
                    Send Project Enquiry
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
                    <div className="text-xs text-light-on-primary-container/85">
                      {settings.whatsapp}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Video className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Online Video Call</div>
                    <div className="text-xs text-light-on-primary-container/85">
                      {settings.videoCallLink}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Email</div>
                    <div className="text-xs text-light-on-primary-container/85">
                      {settings.email}
                    </div>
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
                    <div className="text-xs text-light-on-surface-variant">{settings.phone}</div>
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

            {/* Map Placeholder Card */}
            <div className="bg-light-surface-container-low border border-dashed border-light-outline rounded-[8px] p-8 text-center">
              <MapPin className="w-7 h-7 text-light-secondary mx-auto mb-2" />
              <div className="text-sm font-bold text-light-primary mb-1">
                Google Maps Embed Placeholder
              </div>
              <p className="text-xs text-light-on-surface-variant max-w-xs mx-auto">
                Embed your verified Global Infosoft office pin here once finalized.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Policy Sections for Footer Anchor Links */}
      <section className="py-14 bg-white border-t border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div id="privacy" className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-6 scroll-mt-24">
            <h2 className="text-base font-bold text-light-primary mb-2">Privacy Policy</h2>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              [Privacy Policy Placeholder] Global Infosoft uses submitted enquiry details solely to
              respond to software, service, and technical support requests and does not sell client
              information to third parties.
            </p>
          </div>
          <div id="terms" className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-6 scroll-mt-24">
            <h2 className="text-base font-bold text-light-primary mb-2">Terms of Service</h2>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              [Terms of Service Placeholder] Software licensing, custom development milestones, and
              online technical support retainers are governed by the signed project proposal or
              service agreement.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
