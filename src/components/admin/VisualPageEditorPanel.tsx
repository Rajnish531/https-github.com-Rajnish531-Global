import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Languages,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { PageContentOverride, PageRoute } from '../../types';
import { aiGenerateSeo, aiRewriteText, aiWriteContent, type RewriteMode } from '../../utils/aiClient';
import { slugify } from '../../utils/sanitizeHtml';
import { MediaManagerPanel } from '../MediaManagerPanel';

const EDITABLE_PAGES: { id: PageRoute; label: string; defaultTitle: string; defaultSubtitle: string }[] = [
  {
    id: 'home',
    label: 'Home Page',
    defaultTitle: 'Technology That Helps Your Business Grow.',
    defaultSubtitle:
      'Global Infosoft builds reliable websites, custom software, HRM & payroll suites, industry management systems, digital marketing campaigns, and responsive online technical support.',
  },
  {
    id: 'about',
    label: 'About Us',
    defaultTitle: 'Dependable Software Engineering for Everyday Business Growth',
    defaultSubtitle:
      'Global Infosoft partners with organizations to build practical websites, tailored management systems, HRM & payroll software, and responsive online technical support.',
  },
  {
    id: 'services',
    label: 'Our Services',
    defaultTitle: '15 Technology Services Under One Roof',
    defaultSubtitle:
      'From custom web platforms and ERP/CRM engineering to digital visibility and reliable online technical support.',
  },
  {
    id: 'products',
    label: 'Software Products',
    defaultTitle: '7 Practical Business Software Products',
    defaultSubtitle:
      'Proven, easy-to-learn software suites built to streamline HR & payroll, schools, hotels, warehouses, parking facilities, travel agencies, and restaurants.',
  },
  {
    id: 'industries',
    label: 'Industries We Serve',
    defaultTitle: 'Industry-Ready Software Across 9 Core Sectors',
    defaultSubtitle:
      'Explore how Global Infosoft adapts core software suites for your sector.',
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    defaultTitle: 'Selected Project Categories & Case Study Slots',
    defaultSubtitle:
      'Projects across websites, ecommerce, custom software, ERP/CRM, mobile apps, and business suite rollouts.',
  },
  {
    id: 'blog',
    label: 'Blog & Insights',
    defaultTitle: 'Practical Guides for Business Software, Payroll & IT',
    defaultSubtitle:
      'Clear operational advice on biometric attendance, custom ERP/CRM planning, SEO foundations, and proactive online technical support.',
  },
  {
    id: 'contact',
    label: 'Contact Us',
    defaultTitle: 'Speak With Our Software & Technical Team',
    defaultSubtitle:
      'Reach out via Email, WhatsApp, or an Online Video Call — or send your requirement below and we will respond promptly.',
  },
  {
    id: 'support',
    label: 'Online Support',
    defaultTitle: 'Online Technical Support That Keeps Your Team Moving',
    defaultSubtitle:
      'Responsive remote troubleshooting, biometric attendance assistance, routine updates, and ongoing maintenance for every Global Infosoft website and business system.',
  },
  {
    id: 'payments',
    label: 'Payments',
    defaultTitle: 'Software Licensing & Invoice Payments',
    defaultSubtitle:
      'Complete software license orders, technical support retainers, or project invoice payments using your preferred method.',
  },
  {
    id: 'careers',
    label: 'Careers',
    defaultTitle: 'Build Practical Software That Powers Growing Businesses',
    defaultSubtitle:
      'Join our engineering, design, technical support, SEO, and growth teams delivering reliable web platforms, HRM & payroll suites, and custom business software worldwide.',
  },
];

const ROUTE_TARGETS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'services', label: 'Services' },
  { id: 'products', label: 'Products' },
  { id: 'industries', label: 'Industries' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'blog', label: 'Blog' },
  { id: 'contact', label: 'Contact' },
  { id: 'support', label: 'Online Support' },
  { id: 'payments', label: 'Payments' },
  { id: 'careers', label: 'Careers' },
];

export const VisualPageEditorPanel: React.FC = () => {
  const {
    navigate,
    pageOverrides,
    updatePageOverride,
    resetPageOverride,
    homeSections,
    toggleHomeSection,
    moveHomeSection,
    resetHomeSections,
  } = useApp();

  const [selectedPage, setSelectedPage] = useState<PageRoute>('home');
  const [form, setForm] = useState<PageContentOverride>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [mediaOpen, setMediaOpen] = useState(false);

  const meta = EDITABLE_PAGES.find((p) => p.id === selectedPage) || EDITABLE_PAGES[0];

  useEffect(() => {
    setForm(pageOverrides[selectedPage] || {});
    setDirty(false);
    setAiError('');
    setSaveError('');
    setSaved(false);
  }, [selectedPage, pageOverrides]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const updateForm = (next: PageContentOverride) => {
    setForm(next);
    setDirty(true);
    setSaved(false);
    setSaveError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaveError('');
    setSaved(false);
    try {
      const savedOverride = await updatePageOverride(selectedPage, {
        ...form,
        slug: form.slug ? slugify(form.slug) : undefined,
      });
      setForm(savedOverride);
      setDirty(false);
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

  const handleAiGeneratePage = async () => {
    setAiBusy(true);
    setAiError('');
    try {
      const topic = `${meta.label} for Global Infosoft (${form.title || meta.defaultTitle})`;
      const res = await aiWriteContent({ topic, kind: 'page', language: 'English', tone: 'Executive' });
      updateForm({
        ...form,
        title: res.title || form.title,
        subtitle: res.excerpt || form.subtitle,
        primaryBtnLabel: res.ctaLabel || form.primaryBtnLabel,
        metaTitle: res.metaTitle || form.metaTitle,
        metaDescription: res.metaDescription || form.metaDescription,
        slug: res.slug || form.slug,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleAiRewriteSubtitle = async (mode: RewriteMode) => {
    const source = form.subtitle || meta.defaultSubtitle;
    setAiBusy(true);
    setAiError('');
    try {
      const updated = await aiRewriteText(source, mode);
      updateForm({ ...form, subtitle: updated });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI rewrite failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleAiAutoSeo = async () => {
    setAiBusy(true);
    setAiError('');
    try {
      const res = await aiGenerateSeo(
        form.title || meta.defaultTitle,
        form.subtitle || meta.defaultSubtitle
      );
      updateForm({
        ...form,
        metaTitle: res.metaTitle,
        metaDescription: res.metaDescription,
        slug: res.slug,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI SEO generation failed.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Selector Pills */}
      <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {EDITABLE_PAGES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPage(p.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-[4px] border transition-colors cursor-pointer ${
                selectedPage === p.id
                  ? 'bg-light-primary text-white border-light-primary'
                  : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:border-light-primary/40'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => navigate(selectedPage)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-light-secondary hover:text-light-primary cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Live {meta.label}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Visual Editor Form */}
        <form
          onSubmit={handleSave}
          className="xl:col-span-3 bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-light-primary">
                Live Visual Editor — {meta.label}
              </h2>
              <p className="text-xs text-light-on-surface-variant">
                Edit titles, text, buttons, images, and SEO tags — changes appear on the live site
                immediately.
              </p>
            </div>
            <button
              type="button"
              disabled={aiBusy}
              onClick={() => void handleAiGeneratePage()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-light-secondary-container text-light-primary text-xs font-bold hover:bg-light-secondary hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiBusy ? 'Generating...' : 'AI Write Copy'}
            </button>
          </div>

          {saveError && (
            <div
              role="alert"
              className="rounded-[6px] bg-light-error-container/50 border border-light-error/30 px-3.5 py-2 text-xs font-semibold text-light-error"
            >
              {saveError}
            </div>
          )}

          {aiError && (
            <div className="rounded-[6px] bg-light-error-container/50 border border-light-error/30 px-3.5 py-2 text-xs font-semibold text-light-error">
              {aiError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-light-primary mb-1.5">
              Page Headline (H1)
            </label>
            <input
              type="text"
              value={form.title ?? ''}
              onChange={(e) => updateForm({ ...form, title: e.target.value })}
              placeholder={meta.defaultTitle}
              className="w-full rounded-[4px] text-sm bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-light-primary">
                Subtitle / Intro Text
              </label>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => void handleAiRewriteSubtitle('professional')}
                  className="px-2 py-0.5 rounded-[4px] bg-light-surface-container-low border border-light-outline-variant text-[10px] font-bold text-light-primary hover:bg-light-secondary-container cursor-pointer"
                >
                  AI Polish
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => void handleAiRewriteSubtitle('to-hindi')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-light-surface-container-low border border-light-outline-variant text-[10px] font-bold text-light-primary hover:bg-light-secondary-container cursor-pointer"
                >
                  <Languages className="w-3 h-3 text-light-secondary" />
                  Hindi
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => void handleAiRewriteSubtitle('to-english')}
                  className="px-2 py-0.5 rounded-[4px] bg-light-surface-container-low border border-light-outline-variant text-[10px] font-bold text-light-primary hover:bg-light-secondary-container cursor-pointer"
                >
                  English
                </button>
              </div>
            </div>
            <textarea
              rows={3}
              value={form.subtitle ?? ''}
              onChange={(e) => updateForm({ ...form, subtitle: e.target.value })}
              placeholder={meta.defaultSubtitle}
              className="w-full rounded-[4px] text-sm bg-white resize-none"
            />
          </div>

          {/* Buttons & Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-light-primary mb-1.5">
                Primary Button Label
              </label>
              <input
                type="text"
                value={form.primaryBtnLabel ?? ''}
                onChange={(e) => updateForm({ ...form, primaryBtnLabel: e.target.value })}
                placeholder="Default label"
                className="w-full rounded-[4px] text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-light-primary mb-1.5">
                Primary Button Link
              </label>
              <select
                value={form.primaryBtnRoute || ''}
                onChange={(e) =>
                  updateForm({
                    ...form,
                    primaryBtnRoute: (e.target.value || undefined) as PageRoute | undefined,
                  })
                }
                className="w-full rounded-[4px] text-xs bg-white"
              >
                <option value="">Default (Instant Contact / Page Action)</option>
                {ROUTE_TARGETS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(selectedPage === 'home' || selectedPage === 'services') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Secondary Button Label
                </label>
                <input
                  type="text"
                  value={form.secondaryBtnLabel ?? ''}
                  onChange={(e) => updateForm({ ...form, secondaryBtnLabel: e.target.value })}
                  placeholder="Default secondary button"
                  className="w-full rounded-[4px] text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Secondary Button Link
                </label>
                <select
                  value={form.secondaryBtnRoute || ''}
                  onChange={(e) =>
                    updateForm({
                      ...form,
                      secondaryBtnRoute: (e.target.value || undefined) as PageRoute | undefined,
                    })
                  }
                  className="w-full rounded-[4px] text-xs bg-white"
                >
                  <option value="">Default Route</option>
                  {ROUTE_TARGETS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Hero Image Picker */}
          {(selectedPage === 'home' ||
            selectedPage === 'about' ||
            selectedPage === 'services' ||
            selectedPage === 'careers') && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-light-primary">Hero Image</label>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMediaOpen(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] border border-light-outline-variant text-xs font-bold text-light-primary hover:bg-light-surface-container-low cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-light-secondary" />
                  Choose / Upload Image
                </button>
                {form.heroImage && (
                  <button
                    type="button"
                    onClick={() => updateForm({ ...form, heroImage: undefined })}
                    className="text-xs font-semibold text-light-error cursor-pointer"
                  >
                    Use Default Image
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Per-Page Auto SEO */}
          <div className="pt-3 border-t border-light-outline-variant/60 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-light-secondary">
                Page SEO (Meta &amp; URL Slug)
              </span>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void handleAiAutoSeo()}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-light-secondary hover:text-light-primary cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Generate SEO
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-light-primary mb-1">
                  Meta Title
                </label>
                <input
                  type="text"
                  value={form.metaTitle ?? ''}
                  onChange={(e) => updateForm({ ...form, metaTitle: e.target.value })}
                  placeholder="Auto or custom title (max 60 chars)"
                  className="w-full rounded-[4px] text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-light-primary mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={form.slug ?? ''}
                  onChange={(e) => updateForm({ ...form, slug: e.target.value })}
                  placeholder={selectedPage}
                  className="w-full rounded-[4px] text-xs bg-white font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-light-primary mb-1">
                Meta Description
              </label>
              <textarea
                rows={2}
                value={form.metaDescription ?? ''}
                onChange={(e) => updateForm({ ...form, metaDescription: e.target.value })}
                placeholder="Search snippet description (125–158 chars)"
                className="w-full rounded-[4px] text-xs bg-white resize-none"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? 'Saving...' : 'Publish Changes Live'}
              </button>
              {saved && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                  <CheckCircle2 className="w-4 h-4" />
                  Changes saved successfully.
                </span>
              )}
              {dirty && !saved && !saving && (
                <span className="text-[11px] font-semibold text-warning">Unsaved changes</span>
              )}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                setSaveError('');
                try {
                  await resetPageOverride(selectedPage);
                  setForm({});
                  setDirty(false);
                  setSaved(true);
                  setTimeout(() => setSaved(false), 2500);
                } catch (err) {
                  setSaveError(
                    err instanceof Error ? err.message : 'Unable to save changes. Please try again.'
                  );
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant hover:text-light-error disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Default
            </button>
          </div>
        </form>

        {/* Right Column: Live Preview + Dynamic Section Control */}
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-5 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
              Live Hero Preview
            </div>
            <div className="rounded-[8px] border border-light-outline-variant/60 bg-light-surface p-4 space-y-3">
              {form.heroImage && (
                <img
                  src={form.heroImage}
                  alt=""
                  className="w-full aspect-[16/8] object-cover rounded-[6px]"
                />
              )}
              <div className="font-headline font-bold text-lg text-light-primary leading-snug">
                {form.title || meta.defaultTitle}
              </div>
              <p className="text-xs text-light-on-surface-variant leading-relaxed">
                {form.subtitle || meta.defaultSubtitle}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-3 py-1.5 rounded-[4px] bg-light-primary text-white text-[11px] font-bold">
                  {form.primaryBtnLabel || 'Get Instant Contact'}
                </span>
                {(selectedPage === 'home' || selectedPage === 'services') && (
                  <span className="px-3 py-1.5 rounded-[4px] border border-light-outline-variant bg-white text-light-primary text-[11px] font-semibold">
                    {form.secondaryBtnLabel || 'Explore More'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Dynamic Home Section Control */}
          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-light-primary">
                  Dynamic Home Section Control
                </h3>
                <p className="text-[11px] text-light-on-surface-variant">
                  Show/hide sections or move them up/down on the Home page.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await resetHomeSections();
                    setSaved(true);
                    setTimeout(() => setSaved(false), 2500);
                  } catch (err) {
                    setSaveError(err instanceof Error ? err.message : 'Unable to save changes. Please try again.');
                  }
                }}
                className="text-[11px] font-bold text-light-secondary hover:text-light-primary cursor-pointer"
              >
                Reset
              </button>
            </div>
            <div className="divide-y divide-light-outline-variant/40 border border-light-outline-variant/60 rounded-[6px] overflow-hidden">
              {homeSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className={`px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                    sec.visible ? 'bg-white' : 'bg-light-surface-container-low opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[10px] text-light-outline w-4">
                      {idx + 1}.
                    </span>
                    <span className="font-semibold text-light-primary truncate">{sec.label}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        void moveHomeSection(sec.id, 'up').catch((err) =>
                          setSaveError(err instanceof Error ? err.message : 'Unable to save changes. Please try again.')
                        );
                      }}
                      aria-label={`Move ${sec.label} up`}
                      className="p-1 text-light-on-surface-variant hover:text-light-primary disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === homeSections.length - 1}
                      onClick={() => {
                        void moveHomeSection(sec.id, 'down').catch((err) =>
                          setSaveError(err instanceof Error ? err.message : 'Unable to save changes. Please try again.')
                        );
                      }}
                      aria-label={`Move ${sec.label} down`}
                      className="p-1 text-light-on-surface-variant hover:text-light-primary disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void toggleHomeSection(sec.id).catch((err) =>
                          setSaveError(err instanceof Error ? err.message : 'Unable to save changes. Please try again.')
                        );
                      }}
                      aria-label={sec.visible ? `Hide ${sec.label}` : `Show ${sec.label}`}
                      className={`p-1 rounded-[4px] cursor-pointer ${
                        sec.visible
                          ? 'text-success hover:bg-success/10'
                          : 'text-light-on-surface-variant hover:bg-light-surface'
                      }`}
                    >
                      {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Media Picker Modal */}
      {mediaOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-primary/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMediaOpen(false);
          }}
        >
          <div className="bg-light-surface rounded-[10px] border border-light-outline-variant w-full max-w-4xl max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-light-primary">
                Pick Hero Image for {meta.label}
              </h3>
              <button type="button" onClick={() => setMediaOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-light-on-surface-variant" />
              </button>
            </div>
            <MediaManagerPanel
              compact
              onSelect={(asset) => {
                updateForm({ ...form, heroImage: asset.url });
                setMediaOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
