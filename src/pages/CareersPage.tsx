import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  Globe2,
  GraduationCap,
  Laptop,
  MapPin,
  Send,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import type { JobApplication, JobOpening } from '../types';
import { isSafeResumeDataUrl, isSafeUrl } from '../utils/sanitizeHtml';

const MAX_RESUME_BYTES = 2 * 1024 * 1024;
const ALLOWED_RESUME_EXTS = ['.pdf', '.doc', '.docx', '.txt'];
const ALLOWED_RESUME_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getNormalizedResumeMime(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_RESUME_EXTS.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) return null;
  if (file.type && ALLOWED_RESUME_MIMES.has(file.type)) return file.type;
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  if (lowerName.endsWith('.doc')) return 'application/msword';
  if (lowerName.endsWith('.docx'))
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (lowerName.endsWith('.txt')) return 'text/plain';
  return null;
}

const DEPARTMENTS: Array<'All' | JobOpening['department']> = [
  'All',
  'Engineering',
  'Product & Design',
  'Marketing & SEO',
  'Technical Support',
  'Sales & Growth',
];

const WORK_MODES: Array<'All' | JobOpening['workMode']> = ['All', 'Remote', 'Hybrid', 'On-site'];

const BENEFITS = [
  {
    icon: Globe2,
    title: 'Global Client Projects',
    description:
      'Build real software and websites for growing organizations across India, USA, Canada, UK, and UAE.',
  },
  {
    icon: Laptop,
    title: 'Flexible Remote & Hybrid',
    description:
      'Outcome-focused collaboration across remote and hybrid setups so you can do your deepest work.',
  },
  {
    icon: GraduationCap,
    title: 'Ownership & Growth',
    description:
      'Ship meaningful features across HRM, ERP, ecommerce, and web apps without heavy layers of bureaucracy.',
  },
  {
    icon: Users,
    title: 'Direct Leadership Access',
    description:
      'Work closely with founders, senior engineers, and clients for fast feedback and steady career progress.',
  },
];

export const CareersPage: React.FC = () => {
  const { jobOpenings, addJobApplication, pageOverrides, navigate, settings } = useApp();
  const override = pageOverrides.careers;

  const [selectedDept, setSelectedDept] = useState<'All' | JobOpening['department']>('All');
  const [selectedMode, setSelectedMode] = useState<'All' | JobOpening['workMode']>('All');

  const [applyTarget, setApplyTarget] = useState<{ jobId: string; jobTitle: string } | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [resumeFile, setResumeFile] = useState<{
    name: string;
    type: string;
    size: number;
    dataUrl: string;
  } | null>(null);
  const [resumeDragging, setResumeDragging] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const resumeInputRef = useRef<HTMLInputElement | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState<Pick<
    JobApplication,
    'id' | 'jobTitle' | 'applicantName' | 'resumeName' | 'status' | 'submittedAt'
  > | null>(null);

  useEffect(() => {
    if (!applyTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setApplyTarget(null);
        setFormError('');
        setResumeError('');
        setSubmittedApp(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyTarget]);

  const activeJobs = useMemo(() => jobOpenings.filter((j) => j.active), [jobOpenings]);

  const filteredJobs = useMemo(() => {
    return activeJobs.filter((job) => {
      if (selectedDept !== 'All' && job.department !== selectedDept) return false;
      if (selectedMode !== 'All' && job.workMode !== selectedMode) return false;
      return true;
    });
  }, [activeJobs, selectedDept, selectedMode]);

  const openCountByDept = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of activeJobs) {
      counts.set(job.department, (counts.get(job.department) || 0) + 1);
    }
    return counts;
  }, [activeJobs]);

  const openApplyModal = (jobId: string, jobTitle: string) => {
    setApplyTarget({ jobId, jobTitle });
    setFormError('');
    setResumeError('');
    setSubmittedApp(null);
  };

  const closeApplyModal = () => {
    setApplyTarget(null);
    setFormError('');
    setResumeError('');
    setSubmittedApp(null);
  };

  const clearResumeFile = () => {
    setResumeFile(null);
    setResumeError('');
    if (resumeInputRef.current) {
      resumeInputRef.current.value = '';
    }
  };

  const processResumeFile = (file?: File | null) => {
    if (!file) return;
    setResumeError('');
    const mime = getNormalizedResumeMime(file);
    if (!mime) {
      setResumeError('Unsupported file format. Please upload PDF, DOC, DOCX, or TXT.');
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      setResumeError('Resume file must be 2 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const normalizedDataUrl = result.replace(/^data:[^;]*;base64,/, `data:${mime};base64,`);
      if (!isSafeResumeDataUrl(normalizedDataUrl)) {
        setResumeError('Could not validate the selected file. Please try another resume.');
        return;
      }
      setResumeFile({
        name: file.name,
        type: mime,
        size: file.size,
        dataUrl: normalizedDataUrl,
      });
    };
    reader.onerror = () => {
      setResumeError('Could not read the file. Please select it again.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget || submitting) return;
    setFormError('');

    const cleanName = applicantName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanLocation = location.trim();
    const cleanPortfolio = portfolioUrl.trim();
    const cleanCover = coverNote.trim();

    if (!cleanName || !cleanEmail || !cleanEmail.includes('@') || !cleanPhone || !cleanLocation) {
      setFormError('Please fill in your full name, valid email, phone number, and location.');
      return;
    }

    if (cleanPortfolio && !isSafeUrl(cleanPortfolio, false)) {
      setFormError('Please enter a valid http:// or https:// portfolio or LinkedIn link.');
      return;
    }

    if (cleanCover.length < 15) {
      setFormError('Please add a brief cover note (at least 15 characters) about your experience.');
      return;
    }

    if (!consent) {
      setFormError('Please agree to the Privacy Policy before submitting your application.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await addJobApplication({
        jobId: applyTarget.jobId,
        jobTitle: applyTarget.jobTitle,
        applicantName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        location: cleanLocation,
        portfolioUrl: cleanPortfolio || undefined,
        resumeName: resumeFile?.name,
        resumeType: resumeFile?.type,
        resumeSize: resumeFile?.size,
        resumeDataUrl: resumeFile?.dataUrl,
        coverNote: cleanCover,
      });

      setSubmittedApp({
        id: saved.id,
        jobTitle: saved.jobTitle,
        applicantName: cleanName,
        resumeName: resumeFile?.name,
        status: saved.status,
        submittedAt: saved.submittedAt,
      });
      setApplicantName('');
      setEmail('');
      setPhone('');
      setLocation('');
      setPortfolioUrl('');
      clearResumeFile();
      setCoverNote('');
      setConsent(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to submit your application right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToOpenings = () => {
    document.getElementById('open-positions')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <BrandWatermark variant="light" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary">
                Careers at Global Infosoft
              </p>
              <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary leading-tight">
                {override?.title || 'Build Practical Software That Powers Growing Businesses'}
              </h1>
              <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed max-w-2xl">
                {override?.subtitle ||
                  'Join our engineering, design, technical support, SEO, and growth teams delivering reliable web platforms, HRM & payroll suites, and custom business software worldwide.'}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    override?.primaryBtnRoute
                      ? navigate(override.primaryBtnRoute)
                      : scrollToOpenings()
                  }
                  className="inline-flex items-center gap-2 px-6 py-3 bg-light-primary text-white text-sm font-bold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer"
                >
                  {override?.primaryBtnLabel || 'View Open Positions'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openApplyModal('general', 'General Application')}
                  className="px-6 py-3 border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors cursor-pointer"
                >
                  Send General Application
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[8px] overflow-hidden border border-light-outline-variant/70 aspect-[4/3] bg-light-surface-container-low shadow-sm">
                <SafeImage
                  src={override?.heroImage || IMAGES.careersHero}
                  alt="Hiring manager conducting a software developer job interview with resume"
                  loading="eager"
                />
              </div>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-5">
              <div className="font-headline font-bold text-2xl text-light-primary tabular-nums">
                {activeJobs.length}
              </div>
              <div className="text-xs font-semibold text-light-on-surface-variant mt-0.5">
                Open Roles Right Now
              </div>
            </div>
            <div className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-5">
              <div className="font-headline font-bold text-2xl text-light-secondary tabular-nums">
                {openCountByDept.size || 1}
              </div>
              <div className="text-xs font-semibold text-light-on-surface-variant mt-0.5">
                Hiring Departments
              </div>
            </div>
            <div className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-5">
              <div className="font-headline font-bold text-2xl text-light-primary">
                Remote / Hybrid
              </div>
              <div className="text-xs font-semibold text-light-on-surface-variant mt-0.5">
                Flexible Work Options
              </div>
            </div>
            <div className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-5">
              <div className="font-headline font-bold text-2xl text-light-primary">
                5+ Countries
              </div>
              <div className="text-xs font-semibold text-light-on-surface-variant mt-0.5">
                Global Client Footprint
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Work With Us */}
      <section className="py-16 bg-light-surface border-b border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Life at Global Infosoft
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
              Why Work With Our Team
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.title}
                  className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-[6px] bg-light-secondary-container text-light-primary flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-light-primary">{benefit.title}</h3>
                  <p className="text-xs text-light-on-surface-variant leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Open Positions */}
      <section id="open-positions" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Open Positions
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
                Current Opportunities ({filteredJobs.length})
              </h2>
              <p className="text-sm text-light-on-surface-variant mt-1">
                Filter by department or work mode to find the role that fits you best.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="work-mode-filter" className="text-xs font-semibold text-light-primary">
                Work Mode:
              </label>
              <select
                id="work-mode-filter"
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value as 'All' | JobOpening['workMode'])}
                className="rounded-[4px] border border-light-outline-variant bg-white text-xs font-semibold text-light-primary px-3 py-2"
              >
                {WORK_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode === 'All' ? 'All Work Modes' : mode}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Department Filter Row */}
          <div className="flex flex-wrap gap-2">
            {DEPARTMENTS.map((dept) => {
              const isSelected = selectedDept === dept;
              const count = dept === 'All' ? activeJobs.length : openCountByDept.get(dept) || 0;
              return (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-[4px] border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-light-primary text-white border-light-primary'
                      : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:border-light-primary/40 hover:text-light-primary'
                  }`}
                >
                  {dept} <span className="opacity-70 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Job Cards */}
          {filteredJobs.length === 0 ? (
            <div className="bg-light-surface border border-light-outline-variant/70 rounded-[8px] p-10 text-center space-y-3">
              <Briefcase className="w-8 h-8 text-light-outline mx-auto" />
              <h3 className="text-base font-bold text-light-primary">
                No matching roles right now
              </h3>
              <p className="text-xs text-light-on-surface-variant max-w-md mx-auto">
                Try clearing your filters or send a general application so our team can reach out
                when a matching role opens.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDept('All');
                    setSelectedMode('All');
                  }}
                  className="px-4 py-2 border border-light-outline-variant bg-white text-xs font-semibold text-light-primary rounded-[4px] hover:bg-light-surface-container-low cursor-pointer"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => openApplyModal('general', 'General Application')}
                  className="px-4 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container cursor-pointer"
                >
                  Send General Application
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5">
              {filteredJobs.map((job) => (
                <article
                  key={job.id}
                  className="bg-light-surface/60 border border-light-outline-variant/70 rounded-[8px] p-6 sm:p-7 hover:border-light-secondary transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    <div className="space-y-4 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span className="px-2.5 py-1 rounded-[4px] bg-light-secondary-container text-light-primary uppercase tracking-wider">
                          {job.department}
                        </span>
                        <span className="px-2.5 py-1 rounded-[4px] bg-white border border-light-outline-variant text-light-on-surface-variant">
                          {job.workMode}
                        </span>
                        <span className="px-2.5 py-1 rounded-[4px] bg-white border border-light-outline-variant text-light-on-surface-variant">
                          {job.employmentType}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-headline font-semibold text-xl text-light-primary">
                          {job.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2 text-xs text-light-on-surface-variant">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-light-secondary" />
                            {job.location}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-light-secondary" />
                            {job.experience}
                          </span>
                          <span className="font-mono text-[11px] text-light-outline">
                            Posted {job.postedAt}
                          </span>
                        </div>
                      </div>

                      <p className="text-sm text-light-on-surface-variant leading-relaxed max-w-3xl">
                        {job.summary}
                      </p>

                      {job.requirements.length > 0 && (
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-light-on-surface">
                          {job.requirements.map((req) => (
                            <li key={req} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" />
                              <span>{req}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="shrink-0 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-2 lg:pt-0">
                      <button
                        type="button"
                        onClick={() => openApplyModal(job.id, job.title)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Apply Now
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* General Application CTA Band */}
      <section className="relative overflow-hidden py-16 bg-light-primary text-white">
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-2">
              Open Talent Network
            </p>
            <h2 className="font-headline font-semibold text-3xl text-white mb-2">
              Don&apos;t See Your Role Listed?
            </h2>
            <p className="text-sm text-light-on-primary-container/85">
              We are always happy to meet capable engineers, UI designers, support specialists, and
              SEO strategists. Send your profile directly or write to {settings.email}.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => openApplyModal('general', 'General Application')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-light-primary text-sm font-bold rounded-[4px] hover:bg-light-secondary-container transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Send General Application
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="px-6 py-3 border border-white/30 text-white text-sm font-semibold rounded-[4px] hover:bg-white/10 transition-colors cursor-pointer"
            >
              Contact HR Team
            </button>
          </div>
        </div>
      </section>

      {/* Application Modal */}
      {applyTarget && (
        <div
          className="fixed inset-0 z-50 bg-light-primary/70 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeApplyModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="career-apply-title"
            className="bg-white border border-light-outline-variant rounded-[8px] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="px-6 py-5 border-b border-light-outline-variant/60 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                  Job Application
                </p>
                <h2
                  id="career-apply-title"
                  className="font-headline font-semibold text-lg text-light-primary mt-0.5"
                >
                  {applyTarget.jobTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeApplyModal}
                aria-label="Close application modal"
                className="p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submittedApp ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-headline font-semibold text-xl text-light-primary">
                  Application Received
                </h3>
                <p className="text-sm text-light-on-surface-variant max-w-md mx-auto">
                  Thank you, <span className="font-semibold text-light-primary">{submittedApp.applicantName}</span>. Your application for{' '}
                  <span className="font-semibold text-light-primary">{submittedApp.jobTitle}</span> has been logged with reference ID:
                </p>
                <div className="inline-block px-4 py-2 rounded-[4px] bg-light-surface border border-light-outline-variant font-mono font-bold text-base text-light-primary">
                  {submittedApp.id}
                </div>
                {submittedApp.resumeName && (
                  <p className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-light-primary bg-light-secondary-container/60 px-3 py-1.5 rounded-[4px] mx-auto">
                    <FileText className="w-3.5 h-3.5 text-light-secondary" />
                    Resume attached: {submittedApp.resumeName}
                  </p>
                )}
                <p className="text-xs text-light-on-surface-variant">
                  Our hiring team reviews every profile and responds via email or phone.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="px-6 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container cursor-pointer"
                  >
                    Back to Careers
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitApplication} className="p-6 space-y-4">
                {formError && (
                  <div className="rounded-[6px] bg-light-error-container/50 border border-light-error/30 px-3.5 py-2.5 text-xs font-semibold text-light-error">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="career-name" className="block text-xs font-semibold text-light-primary mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="career-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-[4px] text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="career-email" className="block text-xs font-semibold text-light-primary mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="career-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-[4px] text-sm bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="career-phone" className="block text-xs font-semibold text-light-primary mb-1.5">
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="career-phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full rounded-[4px] text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="career-location" className="block text-xs font-semibold text-light-primary mb-1.5">
                      City &amp; Country *
                    </label>
                    <input
                      id="career-location"
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Delhi, India"
                      className="w-full rounded-[4px] text-sm bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="career-resume-upload" className="block text-xs font-semibold text-light-primary mb-1.5">
                    Upload Resume / CV (PDF, DOC, DOCX, TXT • Max 2 MB)
                  </label>
                  <input
                    ref={resumeInputRef}
                    id="career-resume-upload"
                    type="file"
                    accept=".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    className="sr-only"
                    onChange={(e) => processResumeFile(e.target.files?.[0])}
                  />
                  {resumeFile ? (
                    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[4px] border border-light-secondary/40 bg-light-secondary-container/35">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-5 h-5 text-light-secondary shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-light-primary truncate">
                            {resumeFile.name}
                          </div>
                          <div className="text-[11px] text-light-on-surface-variant">
                            {formatFileSize(resumeFile.size)} • Ready to submit
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearResumeFile}
                        className="px-2.5 py-1 text-[11px] font-bold text-light-error hover:bg-light-error-container/50 rounded-[4px] cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => resumeInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          resumeInputRef.current?.click();
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setResumeDragging(true);
                      }}
                      onDragLeave={() => setResumeDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setResumeDragging(false);
                        processResumeFile(e.dataTransfer.files?.[0]);
                      }}
                      className={`border border-dashed rounded-[4px] px-4 py-5 text-center transition-colors cursor-pointer ${
                        resumeDragging
                          ? 'border-light-secondary bg-light-secondary-container/30'
                          : 'border-light-outline-variant bg-light-surface/60 hover:border-light-secondary'
                      }`}
                    >
                      <Upload className="w-5 h-5 text-light-secondary mx-auto mb-1.5" />
                      <div className="text-xs font-semibold text-light-primary">
                        Click to upload resume or drag &amp; drop here
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant mt-0.5">
                        Supports PDF, DOC, DOCX, or TXT up to 2 MB
                      </div>
                    </div>
                  )}
                  {resumeError && (
                    <p className="mt-1.5 text-[11px] font-semibold text-light-error">
                      {resumeError}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="career-portfolio" className="block text-xs font-semibold text-light-primary mb-1.5">
                    LinkedIn / Portfolio URL (Optional)
                  </label>
                  <input
                    id="career-portfolio"
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/your-profile"
                    className="w-full rounded-[4px] text-sm bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="career-cover-note" className="block text-xs font-semibold text-light-primary mb-1.5">
                    Brief Cover Note / Experience *
                  </label>
                  <textarea
                    id="career-cover-note"
                    rows={4}
                    required
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Share your relevant experience, key skills, and availability..."
                    className="w-full rounded-[4px] text-sm bg-white resize-none"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-light-on-surface-variant cursor-pointer">
                  <input
                    id="career-consent"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    required
                    className="mt-0.5 shrink-0"
                  />
                  <span>
                    I agree that Global Infosoft may process my application and resume strictly for
                    hiring review under the{' '}
                    <button
                      type="button"
                      onClick={() => {
                        closeApplyModal();
                        navigate('contact', 'privacy');
                      }}
                      className="underline text-light-secondary hover:text-light-primary cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="px-4 py-2.5 border border-light-outline-variant text-xs font-semibold text-light-primary rounded-[4px] hover:bg-light-surface-container-low cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
