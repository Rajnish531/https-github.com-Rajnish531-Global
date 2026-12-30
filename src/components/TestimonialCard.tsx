import React from 'react';
import { BadgeCheck, Building2, MapPin, Quote, ShieldCheck, Star, User } from 'lucide-react';
import type { PublicTestimonialItem } from '../types';
import { isBusinessCustomerType } from '../data/feedbackOptions';
import { SafeImage } from './SafeImage';

interface TestimonialCardProps {
  item: PublicTestimonialItem;
  variant?: 'default' | 'compact';
}

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GI';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Renders either an Individual / Personal Customer testimonial or a Business / Corporate
 * testimonial with equal visual stature. Never renders empty company or designation fields.
 */
export const TestimonialCard: React.FC<TestimonialCardProps> = ({
  item,
  variant = 'default',
}) => {
  const isBusiness = !item.isAnonymous && isBusinessCustomerType(item.customerType);
  const locationText = [item.city, item.country].filter(Boolean).join(', ');
  const showCompany = Boolean(!item.isAnonymous && item.companyName?.trim());
  const showDesignationOrType = Boolean(item.roleLabel?.trim());

  return (
    <article
      className={`group flex flex-col justify-between bg-light-surface border border-light-outline-variant rounded-[12px] ${
        variant === 'compact' ? 'p-5' : 'p-6 sm:p-7'
      } shadow-xs hover:shadow-md hover:border-light-secondary/45 transition-all h-full`}
    >
      <div>
        {/* Top Row: Stars + Verified Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div
            className="inline-flex items-center gap-0.5"
            aria-label={`${item.rating} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= item.rating
                    ? 'fill-light-secondary text-light-secondary'
                    : 'fill-transparent text-light-outline-variant'
                }`}
              />
            ))}
          </div>

          {item.verificationBadge && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] text-[11px] font-semibold border ${
                item.isAnonymous
                  ? 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant'
                  : 'bg-success/10 text-success border-success/25'
              }`}
            >
              {item.isAnonymous ? (
                <ShieldCheck className="w-3 h-3" />
              ) : (
                <BadgeCheck className="w-3 h-3" />
              )}
              {item.verificationBadge}
            </span>
          )}
        </div>

        {/* Review Quote */}
        <div className="relative mb-5">
          <Quote
            className="w-5 h-5 text-light-secondary/35 mb-2"
            aria-hidden="true"
          />
          <p
            className={`text-light-on-surface leading-relaxed whitespace-pre-line ${
              variant === 'compact' ? 'text-sm' : 'text-[15px]'
            }`}
          >
            &ldquo;{item.message}&rdquo;
          </p>
        </div>

        {/* Service Context Tag */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-light-surface-container-low border border-light-outline-variant/70 text-[11px] font-semibold text-light-primary">
            {item.serviceReceived}
          </span>
          {item.contextSummary && (
            <span className="text-[11px] text-light-on-surface-variant">
              {item.contextSummary}
            </span>
          )}
        </div>
      </div>

      {/* Footer: Customer Identity (flexibly adapted for individual vs business) */}
      <div className="pt-4 border-t border-light-outline-variant/70 flex items-start gap-3.5">
        {item.profilePhotoUrl && !item.isAnonymous ? (
          <div className="w-11 h-11 rounded-full overflow-hidden border border-light-secondary/40 shrink-0 bg-light-surface-container-low">
            <SafeImage
              src={item.profilePhotoUrl}
              alt={item.displayName}
              watermark={false}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div
            className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center font-headline font-bold text-sm border ${
              isBusiness
                ? 'bg-light-primary text-white border-light-primary'
                : 'bg-[#F3EBDD] text-light-primary border-light-secondary/40'
            }`}
            aria-hidden="true"
          >
            {item.isAnonymous ? (
              <User className="w-5 h-5 text-light-primary" />
            ) : (
              getInitials(item.displayName)
            )}
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="font-headline font-semibold text-[15px] text-light-primary truncate">
              {item.displayName}
            </h3>
          </div>

          {showDesignationOrType && (
            <p className="text-xs font-medium text-light-on-surface-variant">
              {item.roleLabel}
            </p>
          )}

          {showCompany && (
            <p className="inline-flex items-center gap-1 text-xs font-semibold text-light-primary/85">
              <Building2 className="w-3 h-3 text-light-secondary shrink-0" />
              <span className="truncate">{item.companyName}</span>
            </p>
          )}

          {locationText && (
            <p className="inline-flex items-center gap-1 text-[11px] text-light-on-surface-variant/90 pt-0.5">
              <MapPin className="w-3 h-3 text-light-secondary shrink-0" />
              <span>{locationText}</span>
            </p>
          )}
        </div>
      </div>
    </article>
  );
};
