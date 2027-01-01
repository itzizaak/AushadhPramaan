export type BrandLogoSize = 'sm' | 'md' | 'lg';

interface BrandLogoProps {
  animated?: boolean;
  size?: BrandLogoSize;
  variant?: 'default' | 'light';
  className?: string;
}

const SIZE_MAP: Record<BrandLogoSize, number> = {
  sm: 32,
  md: 42,
  lg: 92,
};

/**
 * Custom Medical-Heritage SVG Emblem for AushadhPraman (औषध प्रमाण).
 * Combines a circular official seal ring, geometric verification shield,
 * medical cross fused with an Ayurveda/Sushruta lotus-leaf base, and saffron crest spark.
 */
export function BrandLogo({
  animated = false,
  size = 'md',
  variant = 'default',
  className = '',
}: BrandLogoProps) {
  const px = SIZE_MAP[size];
  const shieldColor = variant === 'light' ? '#FFFFFF' : '#0C4A6E';
  const sealRingColor = variant === 'light' ? '#7DD3FC' : '#38BDF8';
  const crossColor = variant === 'light' ? '#BAE6FD' : '#0EA5E9';
  const lotusColor = variant === 'light' ? '#FB923C' : '#EA580C';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: px, height: px }}
    >
      {animated && (
        <span
          aria-hidden="true"
          className="animate-logo-halo absolute inset-[-10%] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(234, 88, 12, 0.12) 55%, rgba(250, 246, 238, 0) 75%)',
          }}
        />
      )}
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="AushadhPraman Emblem"
        className="relative z-10 overflow-visible"
      >
        {/* Circular Official Seal Ring */}
        <circle
          cx="32"
          cy="32"
          r="29"
          stroke={sealRingColor}
          strokeWidth={size === 'lg' ? '1.6' : '1.9'}
          strokeDasharray={animated ? '140' : '4 3'}
          opacity={variant === 'light' ? 0.75 : 0.85}
          className={animated ? 'animate-logo-ring' : ''}
        />

        {/* Inner subtle seal circle */}
        <circle
          cx="32"
          cy="32"
          r="25.5"
          stroke={shieldColor}
          strokeWidth="0.7"
          opacity="0.22"
        />

        {/* Heritage Saffron Verification Spark at Crest */}
        <path
          d="M32 4.5L33.5 8L37 9.5L33.5 11L32 14.5L30.5 11L27 9.5L30.5 8L32 4.5Z"
          fill={lotusColor}
          className={animated ? 'animate-logo-lotus' : ''}
        />

        {/* Geometric Verification Shield */}
        <path
          d="M32 12L16.5 18V31.5C16.5 42.2 23.1 50.6 32 54C40.9 50.6 47.5 42.2 47.5 31.5V18L32 12Z"
          fill={variant === 'light' ? 'rgba(255,255,255,0.06)' : '#FFFDF9'}
          stroke={shieldColor}
          strokeWidth="2.4"
          strokeLinejoin="round"
          className={animated ? 'animate-logo-shield' : ''}
        />

        {/* Minimalist Medical Cross seamlessly aligned over the shield */}
        <path
          d="M32 21.5V37.5M24 29.5H40"
          stroke={crossColor}
          strokeWidth="4.2"
          strokeLinecap="round"
          className={animated ? 'animate-logo-cross' : ''}
        />

        {/* Small inner navy certification diamond at center of cross */}
        <rect
          x="30.1"
          y="27.6"
          width="3.8"
          height="3.8"
          transform="rotate(45 32 29.5)"
          fill={variant === 'light' ? '#0C4A6E' : '#FFFDF9'}
        />

        {/* Stylized Ayurveda / Sushruta Lotus-Leaf Motif at the Base */}
        <g className={animated ? 'animate-logo-lotus' : ''}>
          {/* Center lotus petal */}
          <path
            d="M32 39C34.8 41.8 35.1 45.2 32 48.2C28.9 45.2 29.2 41.8 32 39Z"
            fill={lotusColor}
          />
          {/* Left lotus leaf */}
          <path
            d="M21.5 41.2C24.9 41.1 28.2 42.8 30.1 46.8C25.8 46.7 22.8 44.8 21.5 41.2Z"
            fill={lotusColor}
            opacity="0.88"
          />
          {/* Right lotus leaf */}
          <path
            d="M42.5 41.2C39.1 41.1 35.8 42.8 33.9 46.8C38.2 46.7 41.2 44.8 42.5 41.2Z"
            fill={lotusColor}
            opacity="0.88"
          />
        </g>
      </svg>
    </div>
  );
}
