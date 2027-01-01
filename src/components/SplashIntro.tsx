import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { CIRCULAR_REF, PLATFORM_NAME, PLATFORM_NAME_HI } from '../config/platform';

interface SplashIntroProps {
  onComplete: () => void;
}

export function SplashIntro({ onComplete }: SplashIntroProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 1850);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 2250);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setFadingOut(true);
    window.setTimeout(onComplete, 260);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AushadhPraman Portal Introduction"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#FAF6EE',
        backgroundImage:
          'radial-gradient(circle at 20% 25%, rgba(224, 242, 254, 0.95) 0%, rgba(224, 242, 254, 0) 52%), radial-gradient(circle at 80% 72%, rgba(255, 237, 213, 0.95) 0%, rgba(255, 237, 213, 0) 52%)',
      }}
    >
      <div className="max-w-md w-full flex flex-col items-center text-center">
        <BrandLogo animated size="lg" className="mb-6" />

        <p
          className="animate-splash-up text-[11px] font-mono tracking-wider text-[#0284C7] mb-2"
          style={{ animationDelay: '0.18s' }}
        >
          {CIRCULAR_REF}
        </p>

        <h1
          className="animate-splash-up font-display text-4xl sm:text-[42px] font-bold tracking-tight text-[#0C4A6E] leading-tight"
          style={{ animationDelay: '0.28s' }}
        >
          {PLATFORM_NAME}
        </h1>

        <p
          className="animate-splash-up font-devanagari text-2xl font-semibold text-[#EA580C] mt-1"
          style={{ animationDelay: '0.4s' }}
        >
          {PLATFORM_NAME_HI}
        </p>

        <p
          className="animate-splash-up text-sm text-[#334155] leading-relaxed mt-3 max-w-sm"
          style={{ animationDelay: '0.52s' }}
        >
          Uttar Pradesh Pharmacy Verification &amp; Transparency Infrastructure
        </p>

        {/* Sleek Saffron-to-Light-Blue progress bar */}
        <div className="w-56 h-1.5 bg-[#EADFCF] rounded-full overflow-hidden mt-8">
          <div
            className="animate-splash-progress h-full w-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, #EA580C 0%, #38BDF8 55%, #0284C7 100%)',
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="animate-splash-up mt-7 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0C4A6E] bg-[#FFFDF9] border border-[#EADFCF] rounded-full shadow-sm hover:border-[#EA580C] hover:text-[#EA580C] transition-colors cursor-pointer"
          style={{ animationDelay: '0.6s' }}
        >
          Enter Portal
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
