import React, { useRef, useState } from 'react';

interface InteractiveCardProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  dark?: boolean;
}

export const InteractiveCard: React.FC<InteractiveCardProps> = ({
  children,
  className = '',
  id,
  dark = false,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rx = (0.5 - py) * 7.5;
    const ry = (px - 0.5) * 7.5;

    setTilt({ rx, ry, active: true });
    setSpot({ x: px * 100, y: py * 100 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, active: false });
  };

  return (
    <div
      id={id}
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: tilt.active
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-6px) scale(1.015)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)',
        transition: tilt.active
          ? 'transform 90ms ease-out, box-shadow 220ms ease-out'
          : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 300ms ease-out',
      }}
      className={`group relative overflow-hidden will-change-transform ${className}`}
    >
      {/* Continuous animated shimmer accent strip along top edge */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[3px] z-30 animate-shimmer-bar pointer-events-none"
      />

      {/* Downward light sheen wipe when touched with mouse */}
      <div
        aria-hidden="true"
        className="hover-drop-sheen pointer-events-none absolute inset-x-0 top-0 h-28 z-20 opacity-0 bg-gradient-to-b from-transparent via-dark-secondary/35 to-transparent"
      />

      {/* Interactive radial spotlight following cursor */}
      <div
        aria-hidden="true"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: dark
            ? `radial-gradient(280px circle at ${spot.x}% ${spot.y}%, rgba(129, 209, 240, 0.24), transparent 70%)`
            : `radial-gradient(280px circle at ${spot.x}% ${spot.y}%, rgba(0, 103, 129, 0.14), transparent 70%)`,
          transition: 'opacity 220ms ease-out',
        }}
        className="pointer-events-none absolute inset-0 z-20"
      />

      {children}
    </div>
  );
};
