import React, { useState } from 'react';
import { IMAGES } from '../data/siteData';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  loading?: 'eager' | 'lazy';
  watermark?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackClassName = '',
  loading = 'lazy',
  watermark = true,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-light-surface-container-low via-light-secondary-container/40 to-light-surface-container text-light-on-surface-variant p-4 text-center overflow-hidden ${fallbackClassName}`}
      >
        <img
          src={IMAGES.logo}
          alt="Global Infosoft"
          className="w-12 h-12 object-contain mb-2 opacity-85"
          draggable={false}
        />
        <span className="text-[11px] font-medium leading-snug line-clamp-2 max-w-[200px]">
          {alt}
        </span>
      </div>
    );
  }

  if (!watermark) {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
      {/* Subtle diagonal brand watermark emblem */}
      <img
        src={IMAGES.logo}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none select-none absolute -bottom-5 -right-5 w-20 h-20 object-contain opacity-[0.14]"
      />
      {/* Crisp corner brand watermark badge */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-2 right-2 flex items-center gap-1.5 rounded-[4px] bg-white/80 backdrop-blur-[2px] border border-white/70 px-1.5 py-0.5 shadow-xs"
      >
        <img
          src={IMAGES.logo}
          alt=""
          className="w-3.5 h-3.5 object-contain shrink-0"
          draggable={false}
        />
        <span className="text-[9px] font-headline font-bold tracking-tight text-light-primary/85 leading-none">
          Global Infosoft
        </span>
      </div>
    </div>
  );
};
