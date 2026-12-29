import React, { useEffect, useState } from 'react';
import {
  Code2,
  Fingerprint,
  Globe2,
  Headset,
  Megaphone,
  Network,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import type { PageRoute } from '../types';

interface GlobalHub {
  id: string;
  country: string;
  service: string;
  // Pin coordinates in % of the 4:3 map frame
  pinX: number;
  pinY: number;
  // Floating badge offset positioning in % (placed cleanly in open space)
  badgeStyle: React.CSSProperties;
  // Quadratic bezier control point (in SVG 0..100 x 0..75 viewBox)
  ctrlX: number;
  ctrlY: number;
  color: string;
  targetRoute: PageRoute;
  targetAnchor?: string;
  icon: React.FC<{ className?: string }>;
}

// Center transparent Global Infosoft logo position
const HUB_CENTER_X = 48.5;
const HUB_CENTER_Y = 50.0;

const GLOBAL_HUBS: GlobalHub[] = [
  {
    id: 'canada',
    country: 'Canada',
    service: 'ERP & CRM',
    pinX: 21.5,
    pinY: 31.0,
    badgeStyle: { left: '3%', top: '12%' },
    ctrlX: 33,
    ctrlY: 16,
    color: '#681F43',
    targetRoute: 'crm-erp-development',
    icon: Network,
  },
  {
    id: 'usa',
    country: 'USA',
    service: 'Web & Custom Apps',
    pinX: 21.5,
    pinY: 41.5,
    badgeStyle: { left: '3%', top: '53%' },
    ctrlX: 35,
    ctrlY: 40,
    color: '#8C5F2B',
    targetRoute: 'custom-software-development',
    icon: Code2,
  },
  {
    id: 'uk',
    country: 'UK • Europe',
    service: 'Online Tech Support',
    pinX: 47.4,
    pinY: 34.5,
    badgeStyle: { left: '39%', top: '10%' },
    ctrlX: 42,
    ctrlY: 30,
    color: '#7A284E',
    targetRoute: 'tech-support',
    icon: Headset,
  },
  {
    id: 'uae',
    country: 'Australia • Global',
    service: 'Digital & SEO',
    pinX: 62.6,
    pinY: 49.8,
    badgeStyle: { right: '5%', top: '20%' },
    ctrlX: 57,
    ctrlY: 28,
    color: '#A5753C',
    targetRoute: 'digital-marketing',
    icon: Megaphone,
  },
  {
    id: 'india',
    country: 'India • HQ',
    service: 'HRM & ERP Suite',
    pinX: 69.8,
    pinY: 53.0,
    badgeStyle: { right: '4%', bottom: '18%' },
    ctrlX: 60,
    ctrlY: 46,
    color: '#43162F',
    targetRoute: 'products',
    targetAnchor: 'hrm-payroll',
    icon: Fingerprint,
  },
];

function toSvgPath(hub: GlobalHub): string {
  const sx = HUB_CENTER_X;
  const sy = HUB_CENTER_Y * 0.75;
  const ex = hub.pinX;
  const ey = hub.pinY * 0.75;
  return `M ${sx} ${sy} Q ${hub.ctrlX} ${hub.ctrlY} ${ex} ${ey}`;
}

export const GlobalReachMap: React.FC = () => {
  const { navigate } = useApp();
  const [activeIdx, setActiveIdx] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    if (hoveredId !== null) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % GLOBAL_HUBS.length);
    }, 2100);
    return () => window.clearInterval(timer);
  }, [hoveredId]);

  const highlightedId = hoveredId ?? GLOBAL_HUBS[activeIdx].id;

  return (
    <div
      role="region"
      aria-label="Global Infosoft services spreading worldwide across Canada, USA, UK, UAE, and India"
      className="relative w-full aspect-[4/3] rounded-[12px] overflow-hidden border border-light-outline-variant shadow-lg bg-[#EFE5D4]"
    >
      {/* Top animated shimmer bar */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[3px] z-30 animate-shimmer-bar"
      />

      {/* Crisp minimalist world map background */}
      <img
        src={IMAGES.heroWorldMap}
        alt="World map showing Global Infosoft reach across India, UK, USA, Canada, Europe, and Australia"
        loading="eager"
        className="absolute inset-0 w-full h-full object-cover select-none sepia-[0.22] saturate-[0.72] brightness-[0.99]"
        draggable={false}
      />

      {/* Soft warm ivory edge vignette so floating service labels pop cleanly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#F3EBDD]/70 via-[#681F43]/[0.03] to-[#F3EBDD]/50"
      />

      {/* Animated SVG arcs spreading OUT from the transparent center logo */}
      <svg
        viewBox="0 0 100 75"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      >
        <defs>
          <filter id="arcGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="0.55" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {GLOBAL_HUBS.map((hub, i) => {
          const pathD = toSvgPath(hub);
          const isActive = hub.id === highlightedId;
          return (
            <g key={hub.id}>
              {/* Base soft arc */}
              <path
                d={pathD}
                fill="none"
                stroke={hub.color}
                strokeWidth={isActive ? 0.6 : 0.35}
                strokeOpacity={isActive ? 0.45 : 0.25}
              />
              {/* Animated outward-flowing dashed ray */}
              <path
                d={pathD}
                fill="none"
                stroke={hub.color}
                strokeWidth={isActive ? 0.72 : 0.42}
                strokeLinecap="round"
                strokeDasharray="2.2 2.6"
                filter={isActive ? 'url(#arcGlow)' : undefined}
                className="animate-dash-flow"
                style={{
                  animationDuration: isActive ? '1.15s' : '2.2s',
                }}
              />
              {/* Traveling pulse dot spreading from center logo outward to each country */}
              <circle
                r={isActive ? 1.05 : 0.72}
                fill={hub.color}
                opacity="0.95"
              >
                <animateMotion
                  dur={`${2.3 + (i % 3) * 0.45}s`}
                  repeatCount="indefinite"
                  begin={`${i * 0.35}s`}
                  path={pathD}
                />
              </circle>
            </g>
          );
        })}
      </svg>

      {/* Expanding sonar wave rings spreading from transparent center logo */}
      <div
        aria-hidden="true"
        style={{ left: `${HUB_CENTER_X}%`, top: `${HUB_CENTER_Y}%` }}
        className="pointer-events-none absolute w-24 h-24 rounded-full border-2 border-[#C79A62]/55 animate-sonar-spread z-10"
      />
      <div
        aria-hidden="true"
        style={{
          left: `${HUB_CENTER_X}%`,
          top: `${HUB_CENTER_Y}%`,
          animationDelay: '1.1s',
        }}
        className="pointer-events-none absolute w-24 h-24 rounded-full border-2 border-[#681F43]/40 animate-sonar-spread z-10"
      />
      <div
        aria-hidden="true"
        style={{
          left: `${HUB_CENTER_X}%`,
          top: `${HUB_CENTER_Y}%`,
          animationDelay: '2.2s',
        }}
        className="pointer-events-none absolute w-24 h-24 rounded-full border border-[#43162F]/25 animate-sonar-spread z-10"
      />

      {/* Slowly spinning dashed orbital ring around transparent center logo */}
      <div
        aria-hidden="true"
        style={{
          left: `${HUB_CENTER_X}%`,
          top: `${HUB_CENTER_Y}%`,
          transform: 'translate(-50%, -50%)',
        }}
        className="pointer-events-none absolute w-20 h-20 sm:w-24 sm:h-24 z-10"
      >
        <div className="w-full h-full rounded-full border border-dashed border-light-secondary/50 animate-spin-slow" />
      </div>

      {/* TRANSPARENT Global Infosoft logo in the middle (NO box, NO background!) */}
      <div
        style={{
          left: `${HUB_CENTER_X}%`,
          top: `${HUB_CENTER_Y}%`,
          transform: 'translate(-50%, -50%)',
        }}
        className="absolute z-20 flex flex-col items-center pointer-events-none select-none"
      >
        <img
          src={IMAGES.logo}
          alt="Global Infosoft"
          className="w-12 h-12 sm:w-16 sm:h-16 object-contain drop-shadow-[0_4px_12px_rgba(67,22,47,0.32)]"
          draggable={false}
        />
      </div>

      {/* Pulsing country hub pins directly on the map */}
      {GLOBAL_HUBS.map((hub) => {
        const isActive = hub.id === highlightedId;
        return (
          <button
            key={hub.id}
            type="button"
            aria-label={`${hub.country} — ${hub.service}`}
            onMouseEnter={() => setHoveredId(hub.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => navigate(hub.targetRoute, hub.targetAnchor)}
            style={{
              left: `${hub.pinX}%`,
              top: `${hub.pinY}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute z-20 flex items-center justify-center focus:outline-none"
          >
            <span
              style={{ borderColor: hub.color }}
              className={`absolute w-5 h-5 rounded-full border-2 animate-pulse-ring ${
                isActive ? 'opacity-100' : 'opacity-65'
              }`}
            />
            <span
              style={{ backgroundColor: hub.color }}
              className={`rounded-full border-2 border-white shadow-md transition-all duration-300 ${
                isActive ? 'w-3.5 h-3.5 scale-125' : 'w-2.5 h-2.5'
              }`}
            />
          </button>
        );
      })}

      {/* Floating clickable country + service badges placed cleanly in open space */}
      {GLOBAL_HUBS.map((hub) => {
        const Icon = hub.icon;
        const isActive = hub.id === highlightedId;
        return (
          <button
            key={`badge-${hub.id}`}
            type="button"
            onMouseEnter={() => setHoveredId(hub.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => navigate(hub.targetRoute, hub.targetAnchor)}
            style={hub.badgeStyle}
            className={`absolute z-20 text-left flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] backdrop-blur-sm border transition-all duration-300 ${
              isActive
                ? 'bg-white border-light-secondary shadow-lg scale-105'
                : 'bg-white/88 border-light-outline-variant/80 shadow-xs hover:bg-white'
            }`}
          >
            <span
              style={{ backgroundColor: `${hub.color}1A`, color: hub.color }}
              className="w-6 h-6 rounded-[5px] flex items-center justify-center shrink-0"
            >
              <Icon className="w-3.5 h-3.5" />
            </span>
            <span className="leading-tight pr-0.5">
              <span className="block text-[10px] sm:text-[11px] font-bold text-light-primary whitespace-nowrap">
                {hub.country}
              </span>
              <span className="hidden sm:block text-[9.5px] font-medium text-light-on-surface-variant whitespace-nowrap">
                {hub.service}
              </span>
            </span>
          </button>
        );
      })}

      {/* Bottom compact footer bar */}
      <div className="absolute bottom-2.5 inset-x-3 z-20 flex items-center justify-between gap-2 px-3 py-1.5 rounded-[6px] bg-white/85 backdrop-blur-sm border border-light-outline-variant/60 text-[10px] sm:text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-bold text-light-primary">
          <Globe2 className="w-3.5 h-3.5 text-light-secondary shrink-0" />
          <span>Global Service Delivery</span>
        </span>
        <span className="font-medium text-light-on-surface-variant truncate">
          India • UK • USA • Canada • Europe • Australia
        </span>
      </div>
    </div>
  );
};
