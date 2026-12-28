import React from 'react';
import { IMAGES } from '../data/siteData';

interface BrandWatermarkProps {
  variant?: 'light' | 'dark';
  position?: 'right' | 'center' | 'bottom-right' | 'corner' | 'card';
  className?: string;
}

export const BrandWatermark: React.FC<BrandWatermarkProps> = ({
  variant = 'light',
  position = 'right',
  className = '',
}) => {
  const positionClasses =
    position === 'center'
      ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 sm:w-80 sm:h-80'
      : position === 'bottom-right'
        ? '-bottom-16 -right-16 w-72 h-72 sm:w-96 sm:h-96'
        : position === 'corner'
          ? 'bottom-4 right-4 w-24 h-24 sm:w-32 sm:h-32'
          : position === 'card'
            ? '-bottom-5 -right-5 w-24 h-24 sm:w-28 sm:h-28'
            : 'top-1/2 -right-20 -translate-y-1/2 w-80 h-80 sm:w-[420px] sm:h-[420px]';

  const toneClasses =
    position === 'card'
      ? variant === 'dark'
        ? 'opacity-[0.13] mix-blend-screen grayscale-[10%]'
        : 'opacity-[0.08]'
      : variant === 'dark'
        ? 'opacity-[0.07] mix-blend-screen grayscale-[15%]'
        : 'opacity-[0.045]';

  const hoverClasses =
    position === 'card'
      ? 'transition-transform duration-500 ease-out group-hover:scale-110 group-hover:rotate-6'
      : '';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute z-0 ${positionClasses} ${toneClasses} ${hoverClasses} ${className}`}
    >
      <img
        src={IMAGES.logo}
        alt=""
        className="w-full h-full object-contain"
        draggable={false}
      />
    </div>
  );
};
