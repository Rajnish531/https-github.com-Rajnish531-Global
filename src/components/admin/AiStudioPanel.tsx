import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FilePlus2,
  Image as ImageIcon,
  Languages,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/siteData';
import type { PageRoute } from '../../types';
import {
  aiGenerateAltText,
  aiRewriteText,
  aiWriteContent,
  type AiWriteResult,
  type RewriteMode,
} from '../../utils/aiClient';
import { sanitizeHtml } from '../../utils/sanitizeHtml';

interface AiStudioPanelProps {
  onOpenMediaManager: () => void;
  onOpenBlogSection: () => void;
}

export const AiStudioPanel: React.FC<AiStudioPanelProps> = ({
  onOpenMediaManager,
  onOpenBlogSection,
}) => {
  const { addBlogArticle, updatePageOverride } = useApp();

  // Writer state
  const [writerKind, setWriterKind] = useState<'blog' | 'product' | 'page'>('blog');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState<'English' | 'Hindi' | 'Hinglish'>('English');
  const [tone, setTone] = useState('Professional');
  const [targetPage, setTargetPage] = useState<PageRoute>('home');
  const [writerBusy, setWriterBusy] = useState(false);
  const [writerResult, setWriterResult] = useState<AiWriteResult | null>(null);
  const [writerMsg, setWriterMsg] = useState('');
  const [writerErr, setWriterErr] = useState('');

  // Rewrite & Translate state
  const [rewriteInput, setRewriteInput] = useState('');
  const [rewriteOutput, setRewriteOutput] = useState('');
  const [rewriteBusy, setRewriteBusy] = useState(false);
  const [rewriteErr, setRewriteErr] = useState('');
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  // Alt-text helper state
  const [altPrompt, setAltPrompt] = useState('');
  const [altResult, setAltResult] = useState('');
  const [altBusy, setAltBusy] = useState(false);
  const [altErr, setAltErr] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setWriterBusy(true);
    setWriterErr('');
    setWriterMsg('');
    try {
      const res = await aiWriteContent({ topic: topic.trim(), kind: writerKind, language, tone });
      setWriterResult(res);
    } catch (err) {
      setWriterErr(err instanceof Error ? err.message : 'AI writer failed.');
    } finally {
      setWriterBusy(false);
    }
  };

  const saveWriterToBlog = async (status: 'Draft' | 'Published') => {
    if (!writerResult) return;
    setWriterErr('');
    setWriterMsg('');
    try {
      await addBlogArticle({
        topic: 'software',
        date: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        categoryLabel: writerResult.categoryLabel || 'Insights',
        title: writerResult.title,
        excerpt: writerResult.excerpt,
        contentHtml: sanitizeHtml(writerResult.contentHtml),
        status,
        slug: writerResult.slug,
        metaTitle: writerResult.metaTitle,
        metaDescription: writerResult.metaDescription,
        image: IMAGES.blogTechnology,
        imageAlt: writerResult.title,
        ctaLabel: writerResult.ctaLabel || 'Read Full Article →',
        targetRoute: 'blog',
      });
      setWriterMsg(
        status === 'Draft'
          ? 'Saved to Portfolio & Blog as a Draft.'
          : 'Published directly to your live Blog page!'
      );
      setTimeout(() => setWriterMsg(''), 3500);
    } catch (err) {
      setWriterErr(err instanceof Error ? err.message : 'Unable to save changes. Please try again.');
    }
  };

  const applyWriterToPage = async () => {
    if (!writerResult) return;
    setWriterErr('');
    setWriterMsg('');
    try {
      await updatePageOverride(targetPage, {
        title: writerResult.title,
        subtitle: writerResult.excerpt,
        primaryBtnLabel: writerResult.ctaLabel || 'Get Instant Contact',
        metaTitle: writerResult.metaTitle,
        metaDescription: writerResult.metaDescription,
        slug: writerResult.slug,
      });
      setWriterMsg(`Applied live to the ${targetPage.toUpperCase()} page!`);
      setTimeout(() => setWriterMsg(''), 3500);
    } catch (err) {
      setWriterErr(err instanceof Error ? err.message : 'Unable to save changes. Please try again.');
    }
  };

  const handleRewrite = async (mode: RewriteMode) => {
    if (!rewriteInput.trim()) return;
    setRewriteBusy(true);
    setRewriteErr('');
    try {
      const res = await aiRewriteText(rewriteInput.trim(), mode);
      setRewriteOutput(res);
    } catch (err) {
      setRewriteErr(err instanceof Error ? err.message : 'Rewrite failed.');
    } finally {
      setRewriteBusy(false);
    }
  };

  const handleAltGen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!altPrompt.trim()) return;
    setAltBusy(true);
    setAltErr('');
    try {
      const res = await aiGenerateAltText(altPrompt.trim());
      setAltResult(res);
    } catch (err) {
      setAltErr(err instanceof Error ? err.message : 'Alt-text generation failed.');
    } finally {
      setAltBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. AI Blog, Product & Page Content Writer */}
      <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              AI Content &amp; Blog Writer
            </div>
            <h2 className="text-lg font-bold text-light-primary">
              Generate Complete Blogs, Product Copy &amp; Page Sections
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenBlogSection}
            className="text-xs font-bold text-light-secondary hover:text-light-primary cursor-pointer"
          >
            Open Blog Manager →
          </button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-light-primary mb-1">
                Content Type
              </label>
              <select
                value={writerKind}
                onChange={(e) => setWriterKind(e.target.value as 'blog' | 'product' | 'page')}
                className="w-full rounded-[4px] text-xs bg-white"
              >
                <option value="blog">Full Blog Article + SEO</option>
                <option value="product">Product / Service Description</option>
                <option value="page">Website Page Hero Copy</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-light-primary mb-1">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'English' | 'Hindi' | 'Hinglish')}
                className="w-full rounded-[4px] text-xs bg-white"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-light-primary mb-1">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full rounded-[4px] text-xs bg-white"
              >
                <option>Professional</option>
                <option>Executive</option>
                <option>Friendly</option>
                <option>Technical</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter a topic, e.g. Benefits of Biometric HRM Payroll for Multi-Branch Offices"
              className="flex-1 rounded-[4px] text-sm bg-white"
            />
            <button
              type="submit"
              disabled={writerBusy}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <Wand2 className="w-4 h-4" />
              {writerBusy ? 'Writing...' : 'Generate with AI'}
            </button>
          </div>
        </form>

        {writerErr && (
          <div className="rounded-[6px] bg-light-error-container/50 border border-light-error/30 px-4 py-2.5 text-xs font-semibold text-light-error">
            {writerErr}
          </div>
        )}
        {writerMsg && (
          <div className="inline-flex items-center gap-1.5 rounded-[6px] bg-success/10 border border-success/30 px-4 py-2 text-xs font-semibold text-success">
            <CheckCircle2 className="w-4 h-4" />
            {writerMsg}
          </div>
        )}

        {writerResult && (
          <div className="rounded-[8px] border border-light-outline-variant bg-light-surface p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-light-secondary">
                  {writerResult.categoryLabel} • /{writerResult.slug}
                </span>
                <h3 className="text-lg font-bold text-light-primary mt-0.5">
                  {writerResult.title}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {writerKind === 'page' ? (
                  <>
                    <select
                      value={targetPage}
                      onChange={(e) => setTargetPage(e.target.value as PageRoute)}
                      className="rounded-[4px] text-xs bg-white py-1.5 px-2"
                    >
                      <option value="home">Home</option>
                      <option value="about">About</option>
                      <option value="services">Services</option>
                      <option value="products">Products</option>
                      <option value="industries">Industries</option>
                      <option value="portfolio">Portfolio</option>
                      <option value="blog">Blog</option>
                      <option value="contact">Contact</option>
                    </select>
                    <button
                      type="button"
                      onClick={applyWriterToPage}
                      className="px-3 py-1.5 bg-light-primary text-white text-xs font-bold rounded-[4px] cursor-pointer"
                    >
                      Apply to Live Page
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => saveWriterToBlog('Draft')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-light-outline-variant bg-white text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-surface-container-low cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      Save as Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => saveWriterToBlog('Published')}
                      className="px-3 py-1.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container cursor-pointer"
                    >
                      Publish to Blog
                    </button>
                  </>
                )}
              </div>
            </div>
            <p className="text-xs text-light-on-surface-variant">{writerResult.excerpt}</p>
            <div
              className="max-h-64 overflow-y-auto bg-white border border-light-outline-variant/60 rounded-[6px] p-4 text-xs text-light-on-surface leading-relaxed [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-light-primary [&_h2]:mt-3 [&_h2]:mb-1 [&_h3]:font-semibold [&_h3]:mt-2 [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(writerResult.contentHtml) }}
            />
            <div className="text-[11px] text-light-on-surface-variant">
              <strong>SEO Meta:</strong> {writerResult.metaTitle} — {writerResult.metaDescription}
            </div>
          </div>
        )}
      </div>

      {/* 2. Grammar, Rewrite & Hindi/English Translator */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-4">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-light-secondary">
            <Languages className="w-3.5 h-3.5" />
            AI Grammar, Rewrite &amp; Translator
          </div>
          <h3 className="text-base font-bold text-light-primary">
            Polish Text or Translate Hindi ↔ English in One Click
          </h3>
          <textarea
            rows={5}
            value={rewriteInput}
            onChange={(e) => setRewriteInput(e.target.value)}
            placeholder="Paste any draft text in English or Hindi..."
            className="w-full rounded-[4px] text-sm bg-white resize-none"
          />
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'professional', label: 'Make Professional' },
                { id: 'grammar', label: 'Fix Grammar' },
                { id: 'shorten', label: 'Shorten' },
                { id: 'expand', label: 'Expand' },
                { id: 'to-hindi', label: 'Translate → Hindi' },
                { id: 'to-english', label: 'Translate → English' },
              ] as { id: RewriteMode; label: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={rewriteBusy || !rewriteInput.trim()}
                onClick={() => void handleRewrite(btn.id)}
                className="px-3 py-1.5 rounded-[4px] border border-light-outline-variant bg-light-surface text-xs font-bold text-light-primary hover:bg-light-secondary-container disabled:opacity-50 transition-colors cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
          {rewriteErr && (
            <div className="text-xs font-semibold text-light-error">{rewriteErr}</div>
          )}
          {rewriteOutput && (
            <div className="space-y-2 pt-2 border-t border-light-outline-variant/50">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-light-secondary">Result</span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(rewriteOutput);
                    setCopiedRewrite(true);
                    setTimeout(() => setCopiedRewrite(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-light-primary hover:text-light-secondary cursor-pointer"
                >
                  {copiedRewrite ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedRewrite ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="rounded-[6px] bg-light-surface border border-light-outline-variant/60 p-3 text-sm text-light-on-surface whitespace-pre-wrap">
                {rewriteOutput}
              </div>
            </div>
          )}
        </div>

        {/* 3. AI Alt-Text & Media Manager Card */}
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-4">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-light-secondary">
            <ImageIcon className="w-3.5 h-3.5" />
            AI Image Alt-Text &amp; Visual Assets
          </div>
          <h3 className="text-base font-bold text-light-primary">
            Generate SEO Alt-Text &amp; Manage Uploaded Images
          </h3>
          <form onSubmit={handleAltGen} className="space-y-3">
            <input
              type="text"
              value={altPrompt}
              onChange={(e) => setAltPrompt(e.target.value)}
              placeholder="Describe the image (e.g. team discussing ERP dashboard)..."
              className="w-full rounded-[4px] text-sm bg-white"
            />
            <button
              type="submit"
              disabled={altBusy || !altPrompt.trim()}
              className="px-4 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-50 cursor-pointer"
            >
              {altBusy ? 'Generating...' : 'Generate SEO Alt-Text'}
            </button>
          </form>
          {altErr && <div className="text-xs font-semibold text-light-error">{altErr}</div>}
          {altResult && (
            <div className="rounded-[6px] bg-light-surface border border-light-outline-variant/60 p-3 text-xs font-medium text-light-primary">
              {altResult}
            </div>
          )}

          <div className="pt-3 border-t border-light-outline-variant/50 space-y-3">
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              Direct AI image generation requires a billing-enabled API key in{' '}
              <strong>Settings &gt; Secrets</strong>. In the meantime, you can upload unlimited
              custom photos, auto-optimize file sizes, replace old visuals, and run one-click AI
              alt-text inside the <strong>Media &amp; Images</strong> tab.
            </p>
            <button
              type="button"
              onClick={onOpenMediaManager}
              className="inline-flex items-center gap-2 px-4 py-2 border border-light-outline-variant rounded-[4px] text-xs font-bold text-light-primary hover:bg-light-surface-container-low cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 text-light-secondary" />
              Open Media &amp; Image Manager
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
