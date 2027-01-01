import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { PortalHeader } from '../components/PortalHeader';
import { SplashIntro } from '../components/SplashIntro';
import { BrandLogo } from '../components/BrandLogo';
import {
  CIRCULAR_REF,
  PLATFORM_NAME,
  PLATFORM_NAME_HI,
  PLATFORM_SUBTITLE,
} from '../config/platform';
import { DEMO_PHARMACIES } from '../utils/demoData';

const SPLASH_STORAGE_KEY = 'aushadhpraman_splash_seen';

export function HomePage() {
  const navigate = useNavigate();
  const [slugInput, setSlugInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SPLASH_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.title = `${PLATFORM_NAME} (${PLATFORM_NAME_HI}) — UP FSDA Pharmacy Compliance Registry`;
  }, []);

  const handleSplashComplete = useCallback(() => {
    try {
      window.sessionStorage.setItem(SPLASH_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setShowSplash(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setShowSplash(true);
  }, []);

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    const normalized = slugInput
      .trim()
      .toLowerCase()
      .replace(/^.*\/p\//, '')
      .replace(/[^a-z0-9-]/g, '');

    if (!normalized || normalized.length < 2) {
      setError('Enter a valid pharmacy URL slug (letters, numbers, and hyphens only).');
      return;
    }
    setError(null);
    navigate(`/p/${normalized}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE]">
      {showSplash && <SplashIntro onComplete={handleSplashComplete} />}

      <PortalHeader onReplayIntro={handleReplayIntro} />

      <main className="flex-1">
        {/* Warm Heritage Hero Banner with Soft Sky & Apricot Radial Mesh */}
        <section className="heritage-hero-bg border-b border-[#EADFCF]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-10 items-center">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E0F2FE] border border-[#BAE6FD] text-[#0284C7] text-xs font-mono font-medium mb-4">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0EA5E9] opacity-60" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0284C7]" />
                  </span>
                  {CIRCULAR_REF}
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0C4A6E] leading-[1.12] mb-2">
                  {PLATFORM_NAME}
                </h1>
                <p className="font-devanagari text-xl sm:text-2xl font-semibold text-[#EA580C] mb-4">
                  {PLATFORM_NAME_HI}
                </p>

                <p className="text-[15px] sm:text-base text-[#334155] leading-relaxed mb-8 max-w-2xl">
                  {PLATFORM_SUBTITLE}. Official multi-tenant infrastructure enabling licensed retail
                  and hospital pharmacies across Uttar Pradesh to publish Drug Licence credentials,
                  appointed pharmacist registrations, and weekly medicine stock ledgers accessible
                  instantly via counter QR code.
                </p>

                {/* Verify a Pharmacy by Slug Search Bar */}
                <form
                  onSubmit={handleLookup}
                  className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg p-4 sm:p-5 shadow-sm"
                >
                  <label
                    htmlFor="pharmacy-slug-input"
                    className="block text-sm font-semibold text-[#0C4A6E] mb-2.5"
                  >
                    Verify a Licensed Pharmacy by Slug
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 flex items-center bg-[#FAF6EE]/60 border border-[#EADFCF] rounded-md overflow-hidden focus-within:border-[#0EA5E9] focus-within:ring-2 focus-within:ring-[#BAE6FD]">
                      <span className="pl-3.5 pr-2.5 text-sm font-mono text-[#0284C7] select-none border-r border-[#EADFCF] bg-[#E0F2FE]/55 py-2.5">
                        /p/
                      </span>
                      <input
                        id="pharmacy-slug-input"
                        type="text"
                        value={slugInput}
                        onChange={(e) => {
                          setSlugInput(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="e.g. sharma-medical-varanasi"
                        className="flex-1 px-3 py-2.5 text-sm font-mono text-[#0C4A6E] placeholder:text-[#94A3B8] focus:outline-none bg-transparent"
                        autoComplete="off"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#EA580C] text-white rounded-md shadow-xs hover:bg-[#C2410C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Search className="w-4 h-4" strokeWidth={2} />
                      Open Disclosure
                    </button>
                  </div>
                  {error && (
                    <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
                      {error}
                    </p>
                  )}
                </form>
              </div>

              {/* Subtle Heritage Emblem Anchor on Desktop */}
              <div className="hidden lg:flex flex-col items-center justify-center p-8 rounded-xl bg-[#FFFDF9]/80 border border-[#EADFCF] shadow-sm text-center min-w-[230px]">
                <BrandLogo animated size="lg" className="mb-4" />
                <p className="font-display text-sm font-semibold text-[#0C4A6E]">
                  Verified Transparency
                </p>
                <p className="font-devanagari text-xs font-medium text-[#EA580C] mt-0.5">
                  प्रमाणित औषध पारदर्शिता
                </p>
                <div className="mt-3 pt-3 border-t border-[#EADFCF] w-full text-[11px] font-mono text-[#64748B] tabular-nums">
                  Zero-Login 4G Access
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Disclosure Portals */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0C4A6E]">
                Demo Disclosure Portals
              </h2>
              <p className="text-sm text-[#64748B] mt-1">
                Reference retail and hospital pharmacy portals (seeded via Super-Admin console).
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm font-semibold shrink-0">
              <Link
                to="/admin"
                className="text-[#EA580C] hover:text-[#C2410C] hover:underline whitespace-nowrap"
              >
                Pharmacy Owner Login
              </Link>
              <span aria-hidden="true" className="text-[#EADFCF]">|</span>
              <Link
                to="/super-admin"
                className="text-[#0C4A6E] hover:text-[#0284C7] hover:underline whitespace-nowrap"
              >
                Platform Super-Admin
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {DEMO_PHARMACIES.map((demo, idx) => (
              <div
                key={demo.slug}
                className="animate-card-in group bg-[#FFFDF9] border border-[#EADFCF] rounded-lg p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-[#BAE6FD] transition-all duration-200 flex flex-col justify-between"
                style={{ animationDelay: `${idx * 90}ms` }}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                        demo.isHospitalPharmacy
                          ? 'bg-[#E0F2FE] border-[#BAE6FD] text-[#0284C7]'
                          : 'bg-[#FFF7ED] border-[#FED7AA] text-[#EA580C]'
                      }`}
                    >
                      {demo.isHospitalPharmacy
                        ? 'Hospital / In-Patient · PTR & PTC'
                        : 'Retail Pharmacy · Standard Ledger'}
                    </span>
                    <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {demo.city}, UP
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-bold text-[#0C4A6E] group-hover:text-[#0284C7] transition-colors">
                    {demo.firmName}
                  </h3>
                  <p className="text-xs font-mono text-[#64748B] mt-1">
                    /p/{demo.slug}
                  </p>

                  <div className="mt-4 pt-4 border-t border-[#EADFCF] text-xs text-[#334155] space-y-1.5">
                    <p>
                      <span className="text-[#64748B]">Licences:</span>{' '}
                      <span className="font-mono tabular-nums font-medium text-[#0C4A6E]">
                        {demo.drugLicenceNos}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#64748B]">Pharmacist:</span>{' '}
                      <span className="font-medium">{demo.pharmacist.fullName}</span> (
                      <span className="font-mono tabular-nums">{demo.pharmacist.registrationNumber}</span>)
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#FAF6EE] flex items-center justify-between">
                  <span className="text-xs text-[#64748B] tabular-nums">
                    {demo.medicines.length} sample SKUs · Zero login
                  </span>
                  <Link
                    to={`/p/${demo.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C] whitespace-nowrap"
                  >
                    View Portal
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2} />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* 3-Card Feature Highlight Strip with Tinted Sky & Saffron Badges */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg p-6 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7] mb-4">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-base font-bold text-[#0C4A6E]">
                Zero-Login Verification
              </h3>
              <p className="text-xs text-[#334155] mt-1.5 leading-relaxed">
                Patients and Drug Inspectors scan the counter QR code to verify Form 20/21 licence
                and UPPC pharmacist credentials directly on 4G mobile data.
              </p>
            </div>

            <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg p-6 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center text-[#EA580C] mb-4">
                <Building2 className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-base font-bold text-[#0C4A6E]">
                Retail &amp; Hospital Pricing Modes
              </h3>
              <p className="text-xs text-[#334155] mt-1.5 leading-relaxed">
                In-patient hospital pharmacies automatically expose Manufacturer, Brand, Generic,
                PTR (₹), and PTC (₹) columns in aligned tabular numerals.
              </p>
            </div>

            <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg p-6 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7] mb-4">
                <QrCode className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-base font-bold text-[#0C4A6E]">
                Audit Trail &amp; Counter Standee
              </h3>
              <p className="text-xs text-[#334155] mt-1.5 leading-relaxed">
                Weekly Marg, Vyapar, and Tally CSV uploads record immutable audit history and pair
                with printable A4/A5 bilingual Level-H QR counter notices.
              </p>
            </div>
          </div>

          <div className="mt-8 bg-[#FFF7ED] border border-[#FED7AA] rounded-lg px-4 py-3 flex items-center gap-2.5 text-xs text-[#9A3412]">
            <ClipboardList className="w-4 h-4 shrink-0 text-[#EA580C]" strokeWidth={1.75} />
            <span>
              Informational regulatory registry only. Online sale, ordering, checkout, or home
              delivery of medicines is strictly prohibited on this platform.
            </span>
          </div>
        </section>
      </main>

      <footer className="bg-[#FFFDF9] border-t border-[#EADFCF] py-6">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <span>
            <span className="font-display font-semibold text-[#0C4A6E]">{PLATFORM_NAME}</span>{' '}
            (<span className="font-devanagari text-[#EA580C] font-medium">{PLATFORM_NAME_HI}</span>) —{' '}
            {CIRCULAR_REF}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleReplayIntro}
              className="inline-flex items-center gap-1 text-[#0284C7] hover:text-[#0C4A6E] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Replay Intro
            </button>
            <Link to="/admin" className="hover:text-[#EA580C] font-medium">
              Pharmacy Owner Dashboard
            </Link>
            <Link to="/super-admin" className="hover:text-[#0C4A6E] font-medium">
              Super-Admin Console
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
