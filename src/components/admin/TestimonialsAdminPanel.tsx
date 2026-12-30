import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Edit3,
  Eye,
  Lock,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CUSTOMER_TYPES,
  DISPLAY_PREFERENCES,
  TESTIMONIAL_STATUSES,
  VERIFICATION_STATUSES,
  formatPublicDisplayName,
  getPublicVerificationBadge,
  isBusinessCustomerType,
  normalizeCustomerTypeLabel,
} from '../../data/feedbackOptions';
import type {
  CustomerType,
  DisplayNamePreference,
  PublicTestimonialItem,
  TestimonialItem,
  TestimonialStatus,
  TestimonialVerificationStatus,
} from '../../types';
import { TestimonialCard } from '../TestimonialCard';

function statusBadgeClass(status: TestimonialStatus): string {
  switch (status) {
    case 'Approved':
      return 'bg-success/10 text-success border-success/30';
    case 'Pending Review':
      return 'bg-warning/10 text-warning border-warning/30';
    case 'Rejected':
      return 'bg-error/10 text-error border-error/30';
    case 'Archived':
      return 'bg-light-surface-container-high text-light-on-surface-variant border-light-outline-variant';
  }
}

export const TestimonialsAdminPanel: React.FC = () => {
  const {
    testimonials,
    feedbackSettings,
    hasPermission,
    updateFeedbackSettings,
    updateTestimonial,
    deleteTestimonial,
    navigate,
  } = useApp();

  const canModerate = hasPermission('content.edit');
  const canEditSettings = hasPermission('settings.manage');

  const [statusFilter, setStatusFilter] = useState<'All' | TestimonialStatus>('All');
  const [audienceFilter, setAudienceFilter] = useState<'all' | 'individual' | 'business'>('all');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);

  // Edit / Inspect modal
  const [editing, setEditing] = useState<TestimonialItem | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<TestimonialItem>>({});
  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<TestimonialItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showNotice = (kind: 'ok' | 'error', text: string) => {
    setNotice({ kind, text });
    if (kind === 'ok') {
      setTimeout(() => setNotice((prev) => (prev?.text === text ? null : prev)), 4000);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return testimonials.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (audienceFilter === 'individual' && isBusinessCustomerType(item.customerType)) {
        return false;
      }
      if (audienceFilter === 'business' && !isBusinessCustomerType(item.customerType)) {
        return false;
      }
      if (q) {
        const hay = [
          item.id,
          item.customerName,
          item.publicDisplayName,
          item.email,
          item.customerType,
          item.serviceCategory,
          item.serviceReceived,
          item.designation,
          item.companyName,
          item.country,
          item.city,
          item.message,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [testimonials, statusFilter, audienceFilter, search]);

  const counts = useMemo(() => {
    const pending = testimonials.filter((t) => t.status === 'Pending Review').length;
    const approved = testimonials.filter((t) => t.status === 'Approved').length;
    const individual = testimonials.filter((t) => !isBusinessCustomerType(t.customerType)).length;
    const business = testimonials.filter((t) => isBusinessCustomerType(t.customerType)).length;
    return { total: testimonials.length, pending, approved, individual, business };
  }, [testimonials]);

  const handleToggleAnonymous = async () => {
    if (!canEditSettings) return;
    setSettingsSaving(true);
    setNotice(null);
    try {
      await updateFeedbackSettings({ allowAnonymous: !feedbackSettings.allowAnonymous });
      showNotice('ok', 'Changes saved successfully.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to update feedback settings.');
    } finally {
      setSettingsSaving(false);
    }
  };

  const quickUpdate = async (
    item: TestimonialItem,
    patch: Partial<TestimonialItem>,
    okMsg = 'Changes saved successfully.'
  ) => {
    if (!canModerate) return;
    setBusyId(item.id);
    setNotice(null);
    try {
      await updateTestimonial(item.id, patch);
      showNotice('ok', okMsg);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to save review update.');
    } finally {
      setBusyId(null);
    }
  };

  const openEditModal = (item: TestimonialItem) => {
    setEditing(item);
    setEditDraft({
      status: item.status,
      verificationStatus: item.verificationStatus,
      displayPreference: item.displayPreference,
      publicDisplayName: item.publicDisplayName || '',
      customerType: item.customerType,
      designation: item.designation || '',
      companyName: item.companyName || '',
      country: item.country,
      city: item.city || '',
      rating: item.rating,
      message: item.message,
      publicationConsent: item.publicationConsent,
      featured: Boolean(item.featured),
      adminNotes: item.adminNotes || '',
    });
    setModalError(null);
  };

  const handleSaveModal = async () => {
    if (!editing || !canModerate) return;
    setModalSaving(true);
    setModalError(null);
    try {
      await updateTestimonial(editing.id, editDraft);
      setEditing(null);
      showNotice('ok', 'Changes saved successfully.');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setModalSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !canModerate) return;
    setDeleting(true);
    try {
      await deleteTestimonial(deleteTarget.id);
      setDeleteTarget(null);
      showNotice('ok', 'Review deleted successfully.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to delete review.');
    } finally {
      setDeleting(false);
    }
  };

  const modalPreviewItem: PublicTestimonialItem | null = editing
    ? (() => {
        const pref = (editDraft.displayPreference || editing.displayPreference) as DisplayNamePreference;
        const isAnon = pref === 'anonymous';
        const ver = (editDraft.verificationStatus ||
          editing.verificationStatus) as TestimonialVerificationStatus;
        const badge = getPublicVerificationBadge(pref, ver);
        const type = (editDraft.customerType || editing.customerType) as CustomerType;
        const desig = String(editDraft.designation ?? '').trim();
        const comp = String(editDraft.companyName ?? '').trim();
        return {
          id: editing.id,
          displayName: formatPublicDisplayName(
            editing.customerName,
            pref,
            String(editDraft.publicDisplayName ?? '').trim() || undefined
          ),
          isAnonymous: isAnon,
          customerType: type,
          roleLabel: !isAnon && desig ? desig : normalizeCustomerTypeLabel(type),
          designation: !isAnon && desig ? desig : undefined,
          companyName: !isAnon && comp ? comp : undefined,
          country: String(editDraft.country || editing.country),
          city: String(editDraft.city ?? '').trim() || undefined,
          profilePhotoUrl: !isAnon ? editing.profilePhotoUrl : undefined,
          serviceCategory: editing.serviceCategory,
          serviceReceived: editing.serviceReceived,
          rating: Number(editDraft.rating || editing.rating),
          message: String(editDraft.message || editing.message),
          verificationBadge: badge.show ? badge.label : undefined,
          submittedAt: editing.submittedAt,
        };
      })()
    : null;

  return (
    <div className="space-y-6">
      {/* Header + Settings Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline font-semibold text-2xl text-light-primary">
            Client Feedback &amp; Testimonials
          </h2>
          <p className="text-xs text-light-on-surface-variant mt-1">
            Review individual, personal, and business customer feedback. Emails stay private and
            company details remain optional throughout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-[6px] bg-white border border-light-outline-variant text-xs font-semibold text-light-primary cursor-pointer">
            <input
              type="checkbox"
              checked={feedbackSettings.allowAnonymous}
              disabled={!canEditSettings || settingsSaving}
              onChange={handleToggleAnonymous}
              className="accent-light-primary"
            />
            <span>Allow Anonymous Submissions</span>
          </label>
          <button
            type="button"
            onClick={() => navigate('feedback')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] border border-light-primary text-light-primary text-xs font-semibold hover:bg-light-primary hover:text-white transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Open Public Form
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-[8px] border text-xs flex items-center gap-2 ${
            notice.kind === 'ok'
              ? 'bg-success/10 border-success/30 text-success'
              : 'bg-error/10 border-error/30 text-error'
          }`}
        >
          {notice.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Reviews', value: counts.total },
          { label: 'Pending Review', value: counts.pending },
          { label: 'Approved Live', value: counts.approved },
          { label: 'Individual / Personal', value: counts.individual },
          { label: 'Business / Corporate', value: counts.business },
        ].map((card) => (
          <div
            key={card.label}
            className="p-3.5 rounded-[8px] bg-white border border-light-outline-variant"
          >
            <p className="text-[11px] text-light-on-surface-variant">{card.label}</p>
            <p className="font-headline font-bold text-xl text-light-primary mt-0.5">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-light-outline-variant rounded-[8px] p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...TESTIMONIAL_STATUSES] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold border cursor-pointer transition-colors ${
                statusFilter === s
                  ? 'bg-light-primary text-white border-light-primary'
                  : 'bg-light-surface border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by customer audience"
            value={audienceFilter}
            onChange={(e) => setAudienceFilter(e.target.value as 'all' | 'individual' | 'business')}
            className="px-2.5 py-1.5 rounded-[4px] border border-light-outline-variant bg-white text-xs font-semibold text-light-on-surface"
          >
            <option value="all">All Customer Types</option>
            <option value="individual">Individual &amp; Personal</option>
            <option value="business">Business &amp; Corporate</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-light-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, service, country..."
              className="pl-8 pr-3 py-1.5 rounded-[4px] border border-light-outline-variant bg-white text-xs w-56 focus:outline-none focus:border-light-primary"
            />
          </div>
        </div>
      </div>

      {/* Safeguarding Reminder */}
      <div className="p-3 rounded-[8px] bg-[#F3EBDD]/55 border border-light-secondary/35 text-[11px] text-light-on-surface flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-light-primary shrink-0 mt-0.5" />
        <span>
          <strong>Privacy &amp; Verification Safeguard:</strong> Reviews without Publication
          Consent cannot be approved publicly. Anonymous submissions never display as identified
          verified customers on the live site.
        </span>
      </div>

      {/* Review Table */}
      <div className="bg-white border border-light-outline-variant rounded-[10px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant">
                <th className="py-3 px-3.5">Customer Name</th>
                <th className="py-3 px-3.5">Customer Type</th>
                <th className="py-3 px-3.5">Service Received</th>
                <th className="py-3 px-3.5">Designation</th>
                <th className="py-3 px-3.5">Company Name</th>
                <th className="py-3 px-3.5">Country</th>
                <th className="py-3 px-3.5">Rating</th>
                <th className="py-3 px-3.5">Date</th>
                <th className="py-3 px-3.5">Verification</th>
                <th className="py-3 px-3.5">Consent</th>
                <th className="py-3 px-3.5">Status</th>
                <th className="py-3 px-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={12}
                    className="py-10 px-4 text-center text-sm text-light-on-surface-variant"
                  >
                    {testimonials.length === 0
                      ? 'No customer feedback submissions yet. Real submissions from #/feedback will appear here for verification and approval.'
                      : 'No reviews match the current filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isBusy = busyId === item.id;
                  const displayPreview = formatPublicDisplayName(
                    item.customerName,
                    item.displayPreference,
                    item.publicDisplayName
                  );
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-light-surface-container-low/40 align-top"
                    >
                      <td className="py-3 px-3.5">
                        <p className="font-semibold text-light-primary">{item.customerName}</p>
                        <p className="text-[11px] text-light-on-surface-variant inline-flex items-center gap-1 mt-0.5">
                          <Lock className="w-3 h-3 shrink-0" />
                          {item.email}
                        </p>
                        <p className="text-[10px] text-light-secondary font-semibold mt-0.5">
                          Public: {displayPreview}
                        </p>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        {normalizeCustomerTypeLabel(item.customerType)}
                      </td>
                      <td className="py-3 px-3.5">
                        <p className="font-medium text-light-on-surface">{item.serviceReceived}</p>
                        <p className="text-[10px] text-light-on-surface-variant">
                          {item.serviceCategory}
                        </p>
                      </td>
                      <td className="py-3 px-3.5 text-light-on-surface-variant">
                        {item.designation?.trim() ? item.designation : '—'}
                      </td>
                      <td className="py-3 px-3.5">
                        {item.companyName?.trim() ? (
                          <span className="font-medium text-light-on-surface">
                            {item.companyName}
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-[4px] bg-[#F3EBDD] text-light-primary text-[11px] font-semibold">
                            Individual Customer
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <p>{item.country}</p>
                        {item.city && (
                          <p className="text-[10px] text-light-on-surface-variant">{item.city}</p>
                        )}
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-light-primary">
                          <Star className="w-3.5 h-3.5 fill-light-secondary text-light-secondary" />
                          {item.rating}.0
                        </span>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap text-light-on-surface-variant">
                        {item.submittedAt}
                      </td>
                      <td className="py-3 px-3.5">
                        <select
                          aria-label={`Verification status for ${item.id}`}
                          disabled={!canModerate || isBusy}
                          value={item.verificationStatus}
                          onChange={(e) =>
                            quickUpdate(item, {
                              verificationStatus: e.target.value as TestimonialVerificationStatus,
                            })
                          }
                          className="px-2 py-1 rounded-[4px] border border-light-outline-variant bg-white text-[11px] focus:outline-none focus:border-light-primary"
                        >
                          {VERIFICATION_STATUSES.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-[4px] border text-[11px] font-semibold ${
                            item.publicationConsent
                              ? 'bg-success/10 text-success border-success/30'
                              : 'bg-error/10 text-error border-error/30'
                          }`}
                        >
                          {item.publicationConsent ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-[4px] border text-[11px] font-semibold ${statusBadgeClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {canModerate &&
                            item.status !== 'Approved' &&
                            item.publicationConsent && (
                              <button
                                type="button"
                                disabled={isBusy}
                                title="Approve & Publish"
                                onClick={() =>
                                  quickUpdate(item, { status: 'Approved' }, 'Review approved and published.')
                                }
                                className="p-1.5 rounded-[4px] text-success hover:bg-success/10 cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            )}
                          {canModerate && item.status !== 'Rejected' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              title="Reject"
                              onClick={() => quickUpdate(item, { status: 'Rejected' })}
                              className="p-1.5 rounded-[4px] text-error hover:bg-error/10 cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                          {canModerate && item.status !== 'Archived' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              title="Archive"
                              onClick={() => quickUpdate(item, { status: 'Archived' })}
                              className="p-1.5 rounded-[4px] text-light-on-surface-variant hover:bg-light-surface-container-high cursor-pointer disabled:opacity-50"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Inspect / Edit"
                            onClick={() => openEditModal(item)}
                            className="p-1.5 rounded-[4px] text-light-primary hover:bg-light-surface-container-low cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {canModerate && (
                            <button
                              type="button"
                              disabled={isBusy}
                              title="Delete"
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 rounded-[4px] text-error hover:bg-error/10 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect / Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Moderate Customer Feedback"
        >
          <div className="bg-white rounded-[12px] max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-light-outline-variant">
            <div className="flex items-center justify-between px-6 py-4 border-b border-light-outline-variant">
              <div>
                <h3 className="font-headline font-semibold text-lg text-light-primary">
                  Moderate Review — {editing.id}
                </h3>
                <p className="text-[11px] text-light-on-surface-variant">
                  Private Contact: {editing.customerName} &lt;{editing.email}&gt;
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-[4px] hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-[6px] bg-error/10 border border-error/30 text-xs text-error">
                    {modalError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-light-primary mb-1">
                      Moderation Status
                    </label>
                    <select
                      value={editDraft.status}
                      onChange={(e) =>
                        setEditDraft((d) => ({ ...d, status: e.target.value as TestimonialStatus }))
                      }
                      className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant text-xs"
                    >
                      {TESTIMONIAL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-light-primary mb-1">
                      Verification Status
                    </label>
                    <select
                      value={editDraft.verificationStatus}
                      onChange={(e) =>
                        setEditDraft((d) => ({
                          ...d,
                          verificationStatus: e.target.value as TestimonialVerificationStatus,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant text-xs"
                    >
                      {VERIFICATION_STATUSES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-light-primary mb-1">
                      Customer Type
                    </label>
                    <select
                      value={editDraft.customerType}
                      onChange={(e) =>
                        setEditDraft((d) => ({
                          ...d,
                          customerType: e.target.value as CustomerType,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant text-xs"
                    >
                      {CUSTOMER_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-light-primary mb-1">
                      Public Display Preference
                    </label>
                    <select
                      value={editDraft.displayPreference}
                      onChange={(e) =>
                        setEditDraft((d) => ({
                          ...d,
                          displayPreference: e.target.value as DisplayNamePreference,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant text-xs"
                    >
                      {DISPLAY_PREFERENCES.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-light-primary mb-1">
                      Designation (Optional)
                    </label>
                    <input
                      type="text"
                      value={editDraft.designation || ''}
                      onChange={(e) => setEditDraft((d) => ({ ...d, designation: e.target.value }))}
                      placeholder="Leave blank if not provided"
                      className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-light-primary mb-1">
                      Company Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={editDraft.companyName || ''}
                      onChange={(e) => setEditDraft((d) => ({ ...d, companyName: e.target.value }))}
                      placeholder="Displays 'Individual Customer' if blank"
                      className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-light-primary mb-1">
                    Review Message
                  </label>
                  <textarea
                    rows={4}
                    value={editDraft.message || ''}
                    onChange={(e) => setEditDraft((d) => ({ ...d, message: e.target.value }))}
                    className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-light-primary mb-1">
                    Internal Admin Notes (Always Private)
                  </label>
                  <textarea
                    rows={2}
                    value={editDraft.adminNotes || ''}
                    onChange={(e) => setEditDraft((d) => ({ ...d, adminNotes: e.target.value }))}
                    placeholder="e.g., Matched invoice #1042 or support ticket #SUP-2219"
                    className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editDraft.publicationConsent)}
                      onChange={(e) =>
                        setEditDraft((d) => ({ ...d, publicationConsent: e.target.checked }))
                      }
                      className="accent-light-primary"
                    />
                    Publication Consent Granted
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editDraft.featured)}
                      onChange={(e) => setEditDraft((d) => ({ ...d, featured: e.target.checked }))}
                      className="accent-light-primary"
                    />
                    Feature on Homepage
                  </label>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                  Exact Public Card Preview
                </p>
                {modalPreviewItem && <TestimonialCard item={modalPreviewItem} variant="compact" />}
                {editing.contextDetails && (
                  <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant text-[11px] space-y-1">
                    <p className="font-semibold text-light-primary">Submitted Service Context</p>
                    {editing.contextDetails.primaryValue && (
                      <p>
                        {editing.contextDetails.primaryLabel || 'Detail'}:{' '}
                        <strong>{editing.contextDetails.primaryValue}</strong>
                      </p>
                    )}
                    {editing.contextDetails.secondaryValue && (
                      <p>
                        {editing.contextDetails.secondaryLabel || 'Extra'}:{' '}
                        <strong>{editing.contextDetails.secondaryValue}</strong>
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-light-outline-variant flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-[4px] border border-light-outline-variant text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              {canModerate && (
                <button
                  type="button"
                  disabled={modalSaving}
                  onClick={handleSaveModal}
                  className="px-5 py-2 rounded-[4px] bg-light-primary text-white text-xs font-bold hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
                >
                  {modalSaving ? 'Saving...' : 'Save Review Changes'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-[10px] max-w-md w-full p-6 shadow-xl border border-light-outline-variant space-y-4">
            <h3 className="font-headline font-semibold text-base text-light-primary">
              Delete Customer Review?
            </h3>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              Permanently delete review <strong>{deleteTarget.id}</strong> by{' '}
              <strong>{deleteTarget.customerName}</strong>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-[4px] border border-light-outline-variant text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-[4px] bg-error text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
