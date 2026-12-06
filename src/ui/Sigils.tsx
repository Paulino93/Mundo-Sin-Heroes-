import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
}

const baseProps = (size: number, color: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth: 1.55,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const
});

export function SunSigil({ size = 15, color = '#e6d4a3' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
    </svg>
  );
}

export function MoonSigil({ size = 15, color = '#84bddf' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" />
      <path d="M16.5 5.5v2M15.5 6.5h2" />
    </svg>
  );
}

export function GearSigil({ size = 14, color = '#c4b287' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
    </svg>
  );
}

export function CodexSigil({ size = 15, color = '#e6d4a3' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.2 8.8-2 5.2-5.2 2 2-5.2 5.2-2Z" />
      <circle cx="12" cy="12" r="1.1" />
    </svg>
  );
}

export function HealthSigil({ size = 18, color = '#f0deb0' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M12 20s-6.5-4.4-7.5-9.2C3.8 7.6 6.2 5 9 5c1.5 0 2.5.8 3 1.9C12.5 5.8 13.5 5 15 5c2.8 0 5.2 2.6 4.5 5.8C18.5 15.6 12 20 12 20Z" />
      <path d="M12 9.5v5M9.5 12h5" />
    </svg>
  );
}

export function HungerSigil({ size = 18, color = '#f0deb0' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M4 13h16a7 7 0 0 1-16 0Z" />
      <path d="M8 10c0-2 1.5-2.5 1.5-4.5M12 9.5c0-2 1.5-2.5 1.5-4.5M16 10c0-2 1.5-2.5 1.5-4.5" />
    </svg>
  );
}

export function EnergySigil({ size = 18, color = '#f0deb0' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M17.5 15.5A6.5 6.5 0 0 1 8.5 6.5a6.5 6.5 0 1 0 9 9Z" />
      <path d="M14.5 5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
    </svg>
  );
}

export function WeightSigil({ size = 18, color = '#f0deb0' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M9 6.5a3 3 0 0 1 6 0" />
      <path d="M5.5 9.5h13l1.5 10H4l1.5-10Z" />
      <path d="M9.5 14h5" />
    </svg>
  );
}

export function MagicSigil({ size = 18, color = '#e9c8ff' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M12 2.5 14.2 9.2 21 12l-6.8 2.8L12 21.5l-2.2-6.7L3 12l6.8-2.8L12 2.5Z" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

export function StealthSigil({ size = 15, color = 'currentColor' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M2.5 12s3.8-5.5 9.5-5.5S21.5 12 21.5 12s-3.8 5.5-9.5 5.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M4.5 4.5 19.5 19.5" />
    </svg>
  );
}

export function EyeSigil({ size = 17, color = '#b8e0ff' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M2.5 12s3.8-5.5 9.5-5.5S21.5 12 21.5 12s-3.8 5.5-9.5 5.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

export function LanternSigil({ size = 15, color = 'currentColor' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M9.5 5a2.5 2.5 0 0 1 5 0" />
      <path d="M7.5 7.5h9l-1 10.5h-7l-1-10.5Z" />
      <path d="M6.5 7.5h11M7.5 18h9M12 10.5c1.1 1.2 1.4 2.2 1.4 3a1.4 1.4 0 0 1-2.8 0c0-.8.3-1.8 1.4-3Z" />
    </svg>
  );
}

export function CampfireSigil({ size = 15, color = 'currentColor' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M12 3.5c2.5 3 4.5 5.4 4.5 8.2a4.5 4.5 0 1 1-9 0c0-1.6.8-3 1.8-4.4.4 1.3 1.2 1.8 1.7 1.8-.3-2 .4-4 1-5.6Z" />
      <path d="M5 19.5 19 16.5M5 16.5l14 3" />
    </svg>
  );
}

export function BagSigil({ size = 15, color = 'currentColor' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M8.5 7V5.5A2.5 2.5 0 0 1 11 3h2a2.5 2.5 0 0 1 2.5 2.5V7" />
      <rect x="4.5" y="7" width="15" height="13" rx="2.5" />
      <path d="M4.5 12h15M12 10.5v3" />
    </svg>
  );
}

export function CraftSigil({ size = 15, color = 'currentColor' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M12 3.5 5.5 19.5M12 3.5l6.5 16M7 14h10" />
      <circle cx="12" cy="4.5" r="1.5" />
    </svg>
  );
}

export function AxeSigil({ size = 16, color = '#f6e7c1' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M6 19 16 9" />
      <path d="M12 6c2.5-1.5 5.5-1 7 1.5l-4.5 4.5C12.5 10.5 11 8.5 12 6Z" />
    </svg>
  );
}

export function BarricadeSigil({ size = 15, color = 'currentColor' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M4 7.5h16M4 12h16M4 16.5h16" />
      <path d="M8 5v14M16 5v14" />
    </svg>
  );
}

export function MushroomSigil({ size = 16, color = '#dfd0ff' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M5 13a7 7 0 0 1 14 0H5Z" />
      <path d="M10 13v5.5a2 2 0 0 0 4 0V13" />
    </svg>
  );
}

export function PickupSigil({ size = 16, color = '#f6e7c1' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M12 4v10M8.5 10.5 12 14l3.5-3.5" />
      <path d="M5 18.5h14" />
    </svg>
  );
}

export function BladeSigil({ size = 16, color = 'currentColor' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M19.5 4.5 9 15M19.5 4.5l-4.2 1.2-8 8 3 3 8-8 1.2-4.2Z" />
      <path d="M6.5 13.5 10.5 17.5M5 19l2.5-2.5" />
    </svg>
  );
}

export function KeySigil({ size = 16, color = '#f6e7c1' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H20M17 12v3M19.5 12v2.2" />
    </svg>
  );
}

export function ChestSigil({ size = 16, color = '#f6e7c1' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <rect x="3.5" y="7" width="17" height="12" rx="1.5" />
      <path d="M3.5 11.5h17M12 10v3.5" />
    </svg>
  );
}

export function BerrySigil({ size = 16, color = '#f6e7c1' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M12 4c0 3.5-2 5.5-5 7M12 4c0 3.5 2 5.5 5 7" />
      <circle cx="7.5" cy="14.5" r="2.4" />
      <circle cx="16.5" cy="14.5" r="2.4" />
      <circle cx="12" cy="17.5" r="2.4" />
    </svg>
  );
}

export function TalkSigil({ size = 16, color = '#f6e7c1' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M5 6.5h14v9.5H10l-4 3v-3H5V6.5Z" />
      <path d="M8.5 10.5h7M8.5 13h4.5" />
    </svg>
  );
}

export function CloseSigil({ size = 15, color = '#f6e7c1' }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />
    </svg>
  );
}

export function AstrolabeStar({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10L12 2Z"
        stroke="#e6d4a3"
        strokeWidth="1.2"
        fill="rgba(230,212,163,0.16)"
      />
      <circle cx="12" cy="12" r="2" fill="#f7eed6" />
    </svg>
  );
}

export function WaxSealMoodle({
  severity,
  size = 46,
  children
}: {
  severity: 'warn' | 'danger' | 'arcane' | 'lunar' | 'seal';
  size?: number;
  children: React.ReactNode;
}) {
  const fillOuter =
    severity === 'arcane'
      ? '#160d24'
      : severity === 'lunar'
        ? '#122234'
        : severity === 'danger'
          ? '#450a19'
          : severity === 'warn'
            ? '#63192c'
            : '#571326';

  const fillInner =
    severity === 'arcane'
      ? '#0c0714'
      : severity === 'lunar'
        ? '#0a1420'
        : severity === 'danger'
          ? '#2d0610'
          : severity === 'warn'
            ? '#47101f'
            : '#3f0c1b';

  const rimStroke =
    severity === 'arcane'
      ? 'rgba(192, 108, 255, 0.72)'
      : severity === 'lunar'
        ? 'rgba(132, 189, 223, 0.72)'
        : severity === 'danger'
          ? 'rgba(224, 96, 122, 0.72)'
          : 'rgba(203, 184, 136, 0.48)';

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'grid',
        placeItems: 'center'
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 60 60"
        style={{ position: 'absolute', inset: 0 }}
      >
        <path
          d="M30 3 C39 2, 49 7, 54 16 C59 24, 57 36, 52 45 C47 54, 37 58, 27 57 C17 56, 7 51, 4 41 C1 31, 4 19, 10 11 C16 5, 22 4, 30 3 Z"
          fill={fillOuter}
          stroke={rimStroke}
          strokeWidth="1.2"
        />
        <path
          d="M15 13 C22 7, 36 6, 45 12"
          fill="none"
          stroke="rgba(255, 224, 232, 0.25)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle
          cx="30"
          cy="30"
          r="19"
          fill={fillInner}
          stroke={rimStroke}
          strokeWidth="1.1"
          strokeDasharray={severity === 'arcane' || severity === 'lunar' ? '3 2' : undefined}
        />
        {(severity === 'danger' || severity === 'arcane') && (
          <g
            className="wax-crack-glow"
            stroke={severity === 'arcane' ? '#c06cff' : '#ff6b81'}
            strokeWidth="1.3"
            fill="none"
          >
            <path d="M11 22 L18 26 L15 32" />
            <path d="M48 37 L42 33 L45 27" />
            <path d="M31 49 L33 43" />
          </g>
        )}
      </svg>
      <div style={{ position: 'relative', zIndex: 1, display: 'grid', placeItems: 'center' }}>
        {children}
      </div>
    </div>
  );
}
