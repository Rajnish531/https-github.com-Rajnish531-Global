import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Download,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ApplicationStatus, JobOpening } from '../../types';
import { exportRowsToCsv } from '../../utils/adminAuth';
import { downloadProtectedResume, SAVE_MESSAGES } from '../../utils/cmsApi';
import { isSafeResumeDataUrl, isSafeUrl } from '../../utils/sanitizeHtml';

const PROTECTED_RESUME_PREFIX = '/api/admin/cms/careers/applications/resume-file/';

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const DEPARTMENTS: JobOpening['department'][] = [
  'Engineering',
  'Product & Design',
  'Marketing & SEO',
  'Technical Support',
  'Sales & Growth',
];

const WORK_MODES: JobOpening['workMode'][] = ['Remote', 'Hybrid', 'On-site'];
const EMPLOYMENT_TYPES: JobOpening['employmentType'][] = [
  'Full-Time',
  'Part-Time',
  'Contract',
  'Internship',
];

const APP_STATUSES: ApplicationStatus[] = ['New', 'Shortlisted', 'Interview', 'Hired', 'Rejected'];

function statusBadgeClass(status: ApplicationStatus): string {
  switch (status) {
    case 'New':
      return 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary/20';
    case 'Shortlisted':
    case 'Interview':
      return 'bg-warning/10 text-warning border-warning/30';
    case 'Hired':
      return 'bg-success/10 text-success border-success/30';
    case 'Rejected':
      return 'bg-light-error-container/60 text-light-error border-light-error/30';
  }
}

interface RoleFormState {
  id?: string;
  title: string;
  department: JobOpening['department'];
  location: string;
  workMode: JobOpening['workMode'];
  employmentType: JobOpening['employmentType'];
  experience: string;
  summary: string;
  requirementsText: string;
  active: boolean;
}

const EMPTY_ROLE_FORM: RoleFormState = {
  title: '',
  department: 'Engineering',
  location: 'Remote (India / Global)',
  workMode: 'Remote',
  employmentType: 'Full-Time',
  experience: '1–3 Years',
  summary: '',
  requirementsText: '',
  active: true,
};

export const CareersAdminPanel: React.FC = () => {
  const {
    jobOpenings,
    addJobOpening,
    updateJobOpening,
    deleteJobOpening,
    jobApplications,
    updateApplicationStatus,
    deleteJobApplication,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<'openings' | 'applications'>('openings');
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleForm, setRoleForm] = useState<RoleFormState>(EMPTY_ROLE_FORM);
  const [roleError, setRoleError] = useState('');
  const [savingRole, setSavingRole] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const flashNotice = (kind: 'success' | 'error', text: string) => {
    setNotice({ kind, text });
    if (kind === 'success') {
      window.setTimeout(() => {
        setNotice((cur) => (cur?.text === text ? null : cur));
      }, 3500);
    }
  };

  const activeRolesCount = useMemo(
    () => jobOpenings.filter((j) => j.active).length,
    [jobOpenings]
  );

  const newAppsCount = useMemo(
    () => jobApplications.filter((a) => a.status === 'New').length,
    [jobApplications]
  );

  const filteredApplications = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return jobApplications.filter((app) => {
      if (appStatusFilter !== 'all' && app.status !== appStatusFilter) return false;
      if (!q) return true;
      return (
        app.id.toLowerCase().includes(q) ||
        app.applicantName.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        app.jobTitle.toLowerCase().includes(q) ||
        app.location.toLowerCase().includes(q)
      );
    });
  }, [jobApplications, appSearch, appStatusFilter]);

  const openAddRole = () => {
    setRoleForm(EMPTY_ROLE_FORM);
    setRoleError('');
    setRoleModalOpen(true);
  };

  const openEditRole = (job: JobOpening) => {
    setRoleForm({
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      workMode: job.workMode,
      employmentType: job.employmentType,
      experience: job.experience,
      summary: job.summary,
      requirementsText: job.requirements.join('\n'),
      active: job.active,
    });
    setRoleError('');
    setRoleModalOpen(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRole) return;
    setRoleError('');
    const title = roleForm.title.trim();
    const location = roleForm.location.trim();
    const experience = roleForm.experience.trim();
    const summary = roleForm.summary.trim();

    if (!title || !location || !experience || !summary) {
      setRoleError('Please fill in job title, location, experience, and summary.');
      return;
    }

    const requirements = roleForm.requirementsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      title,
      department: roleForm.department,
      location,
      workMode: roleForm.workMode,
      employmentType: roleForm.employmentType,
      experience,
      summary,
      requirements,
      active: roleForm.active,
    };

    setSavingRole(true);
    try {
      if (roleForm.id) {
        await updateJobOpening(roleForm.id, payload);
      } else {
        await addJobOpening(payload);
      }
      setRoleModalOpen(false);
      setRoleForm(EMPTY_ROLE_FORM);
      flashNotice('success', SAVE_MESSAGES.success);
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : SAVE_MESSAGES.error);
    } finally {
      setSavingRole(false);
    }
  };

  const exportApplicationsCsv = () => {
    exportRowsToCsv(
      'global-infosoft-job-applications.csv',
      [
        'App ID',
        'Applicant',
        'Email',
        'Phone',
        'Location',
        'Role',
        'Portfolio URL',
        'Resume File',
        'Cover Note',
        'Status',
        'Submitted Date',
      ],
      filteredApplications.map((a) => [
        a.id,
        a.applicantName,
        a.email,
        a.phone,
        a.location,
        a.jobTitle,
        a.portfolioUrl || '',
        a.resumeName || '',
        a.coverNote,
        a.status,
        a.submittedAt,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-[6px] border text-xs font-semibold ${
            notice.kind === 'error'
              ? 'bg-light-error-container/50 border-light-error/30 text-light-error'
              : 'bg-success/10 border-success/30 text-success'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
          <div className="text-[11px] font-semibold text-light-on-surface-variant">Open Roles</div>
          <div className="font-headline font-bold text-2xl text-light-primary tabular-nums mt-1">
            {activeRolesCount} / {jobOpenings.length}
          </div>
        </div>
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
          <div className="text-[11px] font-semibold text-light-on-surface-variant">
            Total Applications
          </div>
          <div className="font-headline font-bold text-2xl text-light-secondary tabular-nums mt-1">
            {jobApplications.length}
          </div>
        </div>
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
          <div className="text-[11px] font-semibold text-light-on-surface-variant">
            New Unreviewed
          </div>
          <div className="font-headline font-bold text-2xl text-warning tabular-nums mt-1">
            {newAppsCount}
          </div>
        </div>
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-light-on-surface-variant">Live Page</div>
            <button
              type="button"
              onClick={() => navigate('careers')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-light-secondary hover:text-light-primary mt-1 cursor-pointer"
            >
              Open Careers
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-[6px] border border-light-outline-variant bg-white p-1 gap-1">
          <button
            type="button"
            onClick={() => {
              setTab('openings');
              setConfirmDeleteId(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-[4px] text-xs font-bold transition-colors cursor-pointer ${
              tab === 'openings'
                ? 'bg-light-primary text-white'
                : 'text-light-on-surface-variant hover:text-light-primary'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Job Openings ({jobOpenings.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('applications');
              setConfirmDeleteId(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-[4px] text-xs font-bold transition-colors cursor-pointer ${
              tab === 'applications'
                ? 'bg-light-primary text-white'
                : 'text-light-on-surface-variant hover:text-light-primary'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Job Applications ({jobApplications.length})
          </button>
        </div>

        {tab === 'openings' ? (
          <button
            type="button"
            onClick={openAddRole}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Role
          </button>
        ) : (
          <button
            type="button"
            onClick={exportApplicationsCsv}
            disabled={filteredApplications.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-light-outline-variant bg-white text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-surface-container-low disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        )}
      </div>

      {/* JOB OPENINGS TAB */}
      {tab === 'openings' && (
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant/50">
            <h2 className="text-sm font-bold text-light-primary">
              Published &amp; Closed Job Roles
            </h2>
            <p className="text-xs text-light-on-surface-variant mt-0.5">
              Toggle any role between Open and Closed to control visibility on the public Careers
              page.
            </p>
          </div>
          <div className="divide-y divide-light-outline-variant/40">
            {jobOpenings.map((job) => (
              <div
                key={job.id}
                className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-light-primary">{job.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wider ${
                        job.active ? 'bg-success/10 text-success' : 'bg-light-surface text-light-outline'
                      }`}
                    >
                      {job.active ? 'Open' : 'Closed'}
                    </span>
                  </div>
                  <div className="text-xs text-light-on-surface-variant flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{job.department}</span>
                    <span>•</span>
                    <span>{job.workMode}</span>
                    <span>•</span>
                    <span>{job.employmentType}</span>
                    <span>•</span>
                    <span>{job.location}</span>
                    <span>•</span>
                    <span>{job.experience}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === job.id}
                    onClick={async () => {
                      setBusyId(job.id);
                      try {
                        await updateJobOpening(job.id, { active: !job.active });
                        flashNotice('success', SAVE_MESSAGES.success);
                      } catch (err) {
                        flashNotice('error', err instanceof Error ? err.message : SAVE_MESSAGES.error);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-[4px] border text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer ${
                      job.active
                        ? 'border-warning/30 text-warning hover:bg-warning/10'
                        : 'border-success/30 text-success hover:bg-success/10'
                    }`}
                  >
                    {job.active ? 'Set Closed' : 'Reopen Role'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditRole(job)}
                    aria-label={`Edit ${job.title}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] border border-light-outline-variant text-xs font-semibold text-light-primary hover:bg-light-surface-container-low cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  {confirmDeleteId === job.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === job.id}
                        onClick={async () => {
                          setBusyId(job.id);
                          try {
                            await deleteJobOpening(job.id);
                            setConfirmDeleteId(null);
                            flashNotice('success', SAVE_MESSAGES.success);
                          } catch (err) {
                            flashNotice('error', err instanceof Error ? err.message : SAVE_MESSAGES.error);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-[4px] bg-light-error text-white text-[11px] font-bold disabled:opacity-50 cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-[4px] border border-light-outline-variant text-[11px] font-semibold text-light-primary cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(job.id)}
                      aria-label={`Delete ${job.title}`}
                      className="p-1.5 rounded-[4px] border border-light-outline-variant text-light-error hover:bg-light-error-container/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {jobOpenings.length === 0 && (
              <div className="px-6 py-10 text-center text-xs text-light-on-surface-variant">
                No job openings yet. Click &ldquo;Add Role&rdquo; to publish a new position.
              </div>
            )}
          </div>
        </div>
      )}

      {/* JOB APPLICATIONS TAB */}
      {tab === 'applications' && (
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-light-primary">
              Candidate Applications ({filteredApplications.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                  placeholder="Search applicant or role..."
                  className="w-full rounded-[4px] text-xs bg-white !pl-8 py-2"
                />
              </div>
              <select
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value as 'all' | ApplicationStatus)}
                aria-label="Filter applications by status"
                className="rounded-[4px] border border-light-outline-variant bg-white text-xs font-semibold px-2.5 py-2"
              >
                <option value="all">All Statuses</option>
                {APP_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                <tr>
                  <th className="py-3 px-5 font-semibold">App ID</th>
                  <th className="py-3 px-5 font-semibold">Applicant</th>
                  <th className="py-3 px-5 font-semibold">Role</th>
                  <th className="py-3 px-5 font-semibold">Resume &amp; Portfolio</th>
                  <th className="py-3 px-5 font-semibold">Status</th>
                  <th className="py-3 px-5 font-semibold">Date</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {filteredApplications.map((app) => {
                  const safePortfolio =
                    app.portfolioUrl && isSafeUrl(app.portfolioUrl, false)
                      ? app.portfolioUrl
                      : null;
                  const isProtectedResume = Boolean(
                    app.resumeName &&
                      app.resumeDataUrl &&
                      app.resumeDataUrl.startsWith(PROTECTED_RESUME_PREFIX)
                  );
                  const safeResume =
                    app.resumeName &&
                    (isProtectedResume || isSafeResumeDataUrl(app.resumeDataUrl))
                      ? {
                          name: app.resumeName,
                          url: app.resumeDataUrl!,
                          size: app.resumeSize,
                          protected: isProtectedResume,
                        }
                      : null;
                  return (
                    <tr key={app.id}>
                      <td className="py-3.5 px-5 font-mono font-bold text-light-primary whitespace-nowrap">
                        {app.id}
                      </td>
                      <td className="py-3.5 px-5 min-w-[180px]">
                        <div className="font-bold text-light-primary">{app.applicantName}</div>
                        <div className="text-[11px] text-light-on-surface-variant">{app.email}</div>
                        <div className="text-[11px] text-light-on-surface-variant">
                          {app.phone} • {app.location}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-light-primary min-w-[160px]">
                        {app.jobTitle}
                      </td>
                      <td className="py-3.5 px-5 max-w-[260px]">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          {safeResume &&
                            (safeResume.protected ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await downloadProtectedResume(safeResume.url, safeResume.name);
                                  } catch (err) {
                                    flashNotice(
                                      'error',
                                      err instanceof Error
                                        ? err.message
                                        : 'Unable to download resume file.'
                                    );
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-light-secondary-container text-[11px] font-bold text-light-primary hover:bg-light-secondary hover:text-white transition-colors cursor-pointer"
                                title={`Download ${safeResume.name}${safeResume.size ? ` (${formatFileSize(safeResume.size)})` : ''}`}
                              >
                                <FileText className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-[140px]">{safeResume.name}</span>
                                <Download className="w-3 h-3 shrink-0" />
                              </button>
                            ) : (
                              <a
                                href={safeResume.url}
                                download={safeResume.name}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-light-secondary-container text-[11px] font-bold text-light-primary hover:bg-light-secondary hover:text-white transition-colors"
                                title={`Download ${safeResume.name}${safeResume.size ? ` (${formatFileSize(safeResume.size)})` : ''}`}
                              >
                                <FileText className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-[140px]">{safeResume.name}</span>
                                <Download className="w-3 h-3 shrink-0" />
                              </a>
                            ))}
                          {safePortfolio && (
                            <a
                              href={safePortfolio}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-light-secondary hover:underline"
                            >
                              Portfolio
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <p className="text-[11px] text-light-on-surface-variant line-clamp-2">
                          {app.coverNote}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <select
                          aria-label={`Application status for ${app.applicantName}`}
                          disabled={busyId === app.id}
                          value={app.status}
                          onChange={async (e) => {
                            setBusyId(app.id);
                            try {
                              await updateApplicationStatus(
                                app.id,
                                e.target.value as ApplicationStatus
                              );
                              flashNotice('success', SAVE_MESSAGES.success);
                            } catch (err) {
                              flashNotice(
                                'error',
                                err instanceof Error ? err.message : SAVE_MESSAGES.error
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className={`text-[11px] font-semibold rounded-[4px] border px-2 py-1 disabled:opacity-50 ${statusBadgeClass(app.status)}`}
                        >
                          {APP_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-light-on-surface-variant whitespace-nowrap tabular-nums">
                        {app.submittedAt}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {confirmDeleteId === app.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyId === app.id}
                              onClick={async () => {
                                setBusyId(app.id);
                                try {
                                  await deleteJobApplication(app.id);
                                  setConfirmDeleteId(null);
                                  flashNotice('success', SAVE_MESSAGES.success);
                                } catch (err) {
                                  flashNotice(
                                    'error',
                                    err instanceof Error ? err.message : SAVE_MESSAGES.error
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-2 py-1 rounded-[4px] bg-light-error text-white text-[10px] font-bold disabled:opacity-50 cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-[4px] border border-light-outline-variant text-[10px] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(app.id)}
                            aria-label={`Delete application ${app.id}`}
                            className="p-1.5 rounded-[4px] border border-light-outline-variant text-light-error hover:bg-light-error-container/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredApplications.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-light-on-surface-variant"
                    >
                      No job applications submitted yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT ROLE MODAL */}
      {roleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-primary/65 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRoleModalOpen(false);
          }}
        >
          <div className="bg-white border border-light-outline-variant rounded-[8px] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-light-outline-variant/60 flex items-center justify-between">
              <h3 className="font-headline font-semibold text-base text-light-primary">
                {roleForm.id ? 'Edit Job Opening' : 'Add New Job Opening'}
              </h3>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                aria-label="Close role dialog"
                className="p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="p-6 space-y-4">
              {roleError && (
                <div className="rounded-[6px] bg-light-error-container/50 border border-light-error/30 px-3.5 py-2 text-xs font-semibold text-light-error">
                  {roleError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Role Title *
                </label>
                <input
                  type="text"
                  required
                  value={roleForm.title}
                  onChange={(e) => setRoleForm({ ...roleForm, title: e.target.value })}
                  placeholder="e.g. Senior React Developer"
                  className="w-full rounded-[4px] text-sm bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Department
                  </label>
                  <select
                    value={roleForm.department}
                    onChange={(e) =>
                      setRoleForm({
                        ...roleForm,
                        department: e.target.value as JobOpening['department'],
                      })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Experience Required *
                  </label>
                  <input
                    type="text"
                    required
                    value={roleForm.experience}
                    onChange={(e) => setRoleForm({ ...roleForm, experience: e.target.value })}
                    placeholder="e.g. 2–4 Years"
                    className="w-full rounded-[4px] text-xs bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Work Mode
                  </label>
                  <select
                    value={roleForm.workMode}
                    onChange={(e) =>
                      setRoleForm({
                        ...roleForm,
                        workMode: e.target.value as JobOpening['workMode'],
                      })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  >
                    {WORK_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Employment Type
                  </label>
                  <select
                    value={roleForm.employmentType}
                    onChange={(e) =>
                      setRoleForm({
                        ...roleForm,
                        employmentType: e.target.value as JobOpening['employmentType'],
                      })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  >
                    {EMPLOYMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={roleForm.location}
                    onChange={(e) => setRoleForm({ ...roleForm, location: e.target.value })}
                    placeholder="Remote (Global)"
                    className="w-full rounded-[4px] text-xs bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Role Summary *
                </label>
                <textarea
                  rows={3}
                  required
                  value={roleForm.summary}
                  onChange={(e) => setRoleForm({ ...roleForm, summary: e.target.value })}
                  placeholder="Describe what this person will build or own..."
                  className="w-full rounded-[4px] text-sm bg-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Key Requirements (one per line)
                </label>
                <textarea
                  rows={3}
                  value={roleForm.requirementsText}
                  onChange={(e) =>
                    setRoleForm({ ...roleForm, requirementsText: e.target.value })
                  }
                  placeholder={'Strong TypeScript and React skills\nExperience with REST APIs'}
                  className="w-full rounded-[4px] text-xs bg-white resize-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-light-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={roleForm.active}
                  onChange={(e) => setRoleForm({ ...roleForm, active: e.target.checked })}
                  className="rounded-[4px]"
                />
                Show publicly as Open on Careers page
              </label>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(false)}
                  className="px-4 py-2 border border-light-outline-variant text-xs font-semibold text-light-primary rounded-[4px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRole}
                  className="px-5 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
                >
                  {savingRole ? 'Saving...' : roleForm.id ? 'Save Changes' : 'Publish Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
