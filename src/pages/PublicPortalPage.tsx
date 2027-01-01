import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  FileCheck2,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  UserRound,
} from 'lucide-react';
import {
  getPharmacyBySlug,
  getPrimaryPharmacist,
  listMedicineStock,
} from '../services/firestoreService';
import { parseFirestoreUserMessage } from '../lib/firebase';
import { PORTAL_STRINGS } from '../i18n/portalStrings';
import { STOCK_PAGE_SIZE } from '../config/platform';
import { formatINR, formatIST, getComplianceHealth } from '../utils/csvSanitize';
import { BrandLogo } from '../components/BrandLogo';
import type {
  MedicineItem,
  Pharmacist,
  PharmacyProfile,
  PortalLanguage,
} from '../types/compliance';

type StockFilter = 'all' | 'in' | 'out';

export function PublicPortalPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [lang, setLang] = useState<PortalLanguage>('en');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pharmacy, setPharmacy] = useState<PharmacyProfile | null>(null);
  const [pharmacist, setPharmacist] = useState<Pharmacist | null>(null);
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [page, setPage] = useState(1);

  const t = PORTAL_STRINGS[lang];

  useEffect(() => {
    let active = true;
    const loadPortal = async () => {
      setLoading(true);
      setErrorMsg(null);
      setPharmacy(null);
      setPharmacist(null);
      setMedicines([]);
      setPage(1);

      try {
        const cleanSlug = slug.trim().toLowerCase();
        const profile = await getPharmacyBySlug(cleanSlug);
        if (!active) return;

        if (!profile) {
          setLoading(false);
          return;
        }

        setPharmacy(profile);
        document.title = `${profile.firmName} — Public Compliance Disclosure`;

        if (profile.status === 'suspended') {
          setLoading(false);
          return;
        }

        const [pharmDoc, stockDocs] = await Promise.all([
          getPrimaryPharmacist(cleanSlug),
          listMedicineStock(cleanSlug, 3000),
        ]);
        if (!active) return;
        setPharmacist(pharmDoc);
        setMedicines(stockDocs);
      } catch (err) {
        if (!active) return;
        setErrorMsg(parseFirestoreUserMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPortal();
    return () => {
      active = false;
    };
  }, [slug]);

  const filteredMedicines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return medicines.filter((item) => {
      if (stockFilter === 'in' && item.stockStatus !== 'In Stock') return false;
      if (stockFilter === 'out' && item.stockStatus !== 'Out of Stock') return false;
      if (!q) return true;
      return (
        item.brandName.toLowerCase().includes(q) ||
        item.genericName.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q)
      );
    });
  }, [medicines, searchQuery, stockFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMedicines.length / STOCK_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * STOCK_PAGE_SIZE;
    return filteredMedicines.slice(start, start + STOCK_PAGE_SIZE);
  }, [filteredMedicines, safePage]);

  const health = pharmacy ? getComplianceHealth(pharmacy.lastStockUpdate) : null;
  const formattedLastUpdate = pharmacy?.lastStockUpdate
    ? formatIST(pharmacy.lastStockUpdate)
    : t.notYetUploaded;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF6EE]">
        <div className="bg-[#0C4A6E] h-28 animate-pulse" />
        <div className="max-w-[1160px] mx-auto px-4 py-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="h-56 bg-[#FFFDF9] border border-[#EADFCF] rounded-lg animate-pulse" />
            <div className="h-56 bg-[#FFFDF9] border border-[#EADFCF] rounded-lg animate-pulse" />
          </div>
          <div className="h-72 bg-[#FFFDF9] border border-[#EADFCF] rounded-lg animate-pulse" />
          <p className="text-center text-sm text-[#64748B]">{t.loadingLabel}</p>
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-8">
          <div className="flex items-center gap-2.5 text-[#B91C1C] mb-3">
            <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={1.75} />
            <h1 className="font-display text-xl font-bold text-[#0C4A6E]">
              {t.loadErrorTitle}
            </h1>
          </div>
          <p className="text-sm text-[#334155] mb-6 leading-relaxed">{errorMsg}</p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985]"
          >
            {t.backToRegistry}
          </Link>
        </div>
      </div>
    );
  }

  if (!pharmacy) {
    return (
      <div className="min-h-screen heritage-hero-bg flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-8">
          <div className="flex items-center gap-3 text-[#0C4A6E] mb-3">
            <div className="w-9 h-9 rounded-md bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7] shrink-0">
              <FileCheck2 className="w-5 h-5" strokeWidth={1.6} />
            </div>
            <h1 className="font-display text-xl font-bold">{t.notFoundTitle}</h1>
          </div>
          <p className="text-xs font-mono text-[#0284C7] mb-3 break-all">
            {t.identifierLabel}: /p/{slug}
          </p>
          <p className="text-sm text-[#334155] leading-relaxed mb-6">{t.notFoundDesc}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985]"
            >
              {t.backToRegistry}
            </Link>
            {(slug === 'sharma-medical-varanasi' || slug === 'lifeline-hospital-pharmacy-lucknow') && (
              <Link
                to="/super-admin"
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold border border-[#FED7AA] bg-[#FFF7ED] text-[#EA580C] rounded-md hover:bg-[#FFEDD5]"
              >
                Seed via Super-Admin
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (pharmacy.status === 'suspended') {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-8">
          <div className="flex items-center gap-2.5 text-[#B91C1C] mb-3">
            <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={1.75} />
            <h1 className="font-display text-xl font-bold text-[#0C4A6E]">{t.suspendedTitle}</h1>
          </div>
          <p className="font-display text-base font-bold text-[#0C4A6E] mb-1">{pharmacy.firmName}</p>
          <p className="text-xs font-mono text-[#64748B] mb-4">{pharmacy.drugLicenceNos}</p>
          <p className="text-sm text-[#334155] leading-relaxed mb-6">{t.suspendedDesc}</p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985]"
          >
            {t.backToRegistry}
          </Link>
        </div>
      </div>
    );
  }

  const isHospital = pharmacy.isHospitalPharmacy;
  const hasAnyQty = medicines.some((m) => m.quantity !== undefined && m.quantity !== null);

  return (
    <div className={`min-h-screen flex flex-col bg-[#FAF6EE] overflow-x-hidden ${lang === 'hi' ? 'font-devanagari' : ''}`}>
      {/* Official White-Labeled Deep Sky-Navy Header Bar (Instant 4G render, zero splash) */}
      <header className="bg-[#0C4A6E] text-white border-b-4 border-[#EA580C]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <BrandLogo size="md" variant="light" className="hidden sm:inline-flex mt-0.5" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono mb-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#38BDF8]/20 border border-[#7DD3FC]/40 text-[#E0F2FE] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#7DD3FC]" strokeWidth={2} />
                    {isHospital ? t.hospitalBadge : t.retailBadge}
                  </span>
                  <span aria-hidden="true" className="text-[#7DD3FC]/60">·</span>
                  <span className="text-[#BAE6FD]">{pharmacy.city}, UP</span>
                </div>
                <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-white leading-tight break-words">
                  {pharmacy.firmName}
                </h1>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                  <span className="text-[#E0F2FE]">
                    {t.lastStockUpdated}:{' '}
                    <strong className="font-mono tabular-nums text-white font-semibold">
                      {formattedLastUpdate}
                    </strong>
                  </span>
                  {health && health.state === 'overdue' && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] font-semibold">
                      {t.updateOverdue(health.daysAgo ?? 0)}
                    </span>
                  )}
                  {health && health.state === 'due' && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] font-semibold">
                      {t.updateDue(health.daysAgo ?? 0)}
                    </span>
                  )}
                  {health && health.state === 'compliant' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-semibold">
                      <span className="relative flex h-2 w-2" aria-hidden="true">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#15803D] opacity-60" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#15803D]" />
                      </span>
                      {t.compliantBadge}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Bilingual Language Toggle */}
            <div
              className="inline-flex items-center self-start md:self-center bg-[#075985] border border-[#38BDF8]/40 rounded-md p-0.5 shrink-0"
              role="group"
              aria-label={t.langSwitcherLabel}
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#E0F2FE] hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-3.5 py-1.5 text-xs font-semibold font-devanagari rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'hi'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#E0F2FE] hover:text-white'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>

          {pharmacy.isDemo && (
            <div className="mt-3.5 pt-2.5 border-t border-[#38BDF8]/25 text-xs text-[#FED7AA]">
              {t.demoNotice}
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Section 1: Official Regulatory Credentials Grid */}
        <section aria-labelledby="credentials-heading">
          <h2 id="credentials-heading" className="font-display text-lg font-bold text-[#0C4A6E] mb-3">
            {t.sectionCredentials}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Drug Licence & Premises */}
            <div className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm hover:shadow-md transition-shadow p-5 sm:p-6">
              <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-[#EADFCF]">
                <div className="w-8 h-8 rounded-md bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7] shrink-0">
                  <Building2 className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <h3 className="font-display text-base font-bold text-[#0C4A6E]">
                  {t.cardLicenceTitle}
                </h3>
              </div>

              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-[#64748B]">{t.firmName}</dt>
                  <dd className="font-display font-bold text-[#0C4A6E] mt-0.5 text-[15px] break-words">
                    {pharmacy.firmName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t.drugLicenceNos}</dt>
                  <dd className="font-mono tabular-nums text-[13px] font-semibold text-[#0C4A6E] bg-[#E0F2FE]/45 border border-[#BAE6FD] rounded-md px-2.5 py-1.5 mt-1 max-w-full break-all sm:break-words inline-block">
                    {pharmacy.drugLicenceNos}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="min-w-0">
                    <dt className="text-xs text-[#64748B]">{t.licenceHolderName}</dt>
                    <dd className="text-[#0C4A6E] font-semibold mt-0.5 break-words">{pharmacy.licenceHolderName}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-[#64748B]">{t.contactPhone}</dt>
                    <dd className="mt-0.5">
                      <a
                        href={`tel:${pharmacy.contactPhone.replace(/[^\d+]/g, '')}`}
                        className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[13px] font-medium text-[#EA580C] hover:text-[#C2410C] hover:underline break-all"
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                        {pharmacy.contactPhone}
                      </a>
                    </dd>
                  </div>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t.licenceHolderAddress}</dt>
                  <dd className="text-[#334155] text-[13px] leading-relaxed mt-0.5 break-words">
                    {pharmacy.licenceHolderAddress}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t.premisesAddress}</dt>
                  <dd className="text-[#334155] text-[13px] leading-relaxed mt-0.5 break-words">
                    {pharmacy.premisesAddress}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Card 2: Appointed Registered Pharmacist */}
            <div
              className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm hover:shadow-md transition-shadow p-5 sm:p-6 flex flex-col"
              style={{ animationDelay: '70ms' }}
            >
              <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-[#EADFCF]">
                <div className="w-8 h-8 rounded-md bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center text-[#EA580C] shrink-0">
                  <UserCheck className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <h3 className="font-display text-base font-bold text-[#0C4A6E]">
                  {t.cardPharmacistTitle}
                </h3>
              </div>

              {pharmacist ? (
                <div className="flex flex-col sm:flex-row gap-5 items-start">
                  {/* Formal rectangular 3:4 passport-style portrait */}
                  <div className="w-28 sm:w-32 aspect-[3/4] bg-[#FAF6EE] border-2 border-[#EADFCF] rounded-md overflow-hidden shrink-0 flex flex-col items-center justify-center text-[#64748B]">
                    {pharmacist.photoDataUrl ? (
                      <img
                        src={pharmacist.photoDataUrl}
                        alt={`Portrait of registered pharmacist ${pharmacist.fullName}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                        <UserRound className="w-10 h-10 text-[#94A3B8]" strokeWidth={1.25} />
                        <span className="text-[11px] text-[#64748B]">{t.noPhoto}</span>
                      </div>
                    )}
                  </div>

                  <dl className="space-y-3.5 text-sm flex-1 min-w-0">
                    <div>
                      <dt className="text-xs text-[#64748B]">{t.pharmacistName}</dt>
                      <dd className="font-display text-lg font-bold text-[#0C4A6E] mt-0.5 break-words">
                        {pharmacist.fullName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#64748B]">{t.registrationNumber}</dt>
                      <dd className="font-mono tabular-nums text-[13px] font-semibold text-[#0C4A6E] bg-[#FAF6EE] border border-[#EADFCF] rounded-md px-2.5 py-1 mt-1 max-w-full inline-block break-all">
                        {pharmacist.registrationNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#64748B]">{t.statusLabel}</dt>
                      <dd className="mt-1.5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
                        <span className="relative flex h-2 w-2" aria-hidden="true">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#15803D] opacity-60" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#15803D]" />
                        </span>
                        {t.verifiedActive}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center py-8 text-sm text-[#64748B]">
                  {t.pharmacistNotListed}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Weekly Medicine Stock Ledger */}
        <section
          aria-labelledby="stock-ledger-heading"
          className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm overflow-hidden"
          style={{ animationDelay: '130ms' }}
        >
          <div className="p-5 sm:p-6 border-b border-[#EADFCF]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 id="stock-ledger-heading" className="font-display text-lg font-bold text-[#0C4A6E]">
                  {t.sectionStockTitle}
                </h2>
                <p className="text-xs text-[#64748B] tabular-nums mt-0.5">
                  {t.skuSummary(filteredMedicines.length, medicines.length)}
                </p>
              </div>
              {isHospital && (
                <p className="inline-flex items-center px-3 py-1 rounded-full bg-[#E0F2FE] border border-[#BAE6FD] text-xs font-semibold text-[#0284C7] self-start sm:self-auto">
                  {t.hospitalPricingActive}
                </p>
              )}
            </div>

            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#0284C7] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF6EE]/50 border border-[#EADFCF] rounded-md text-[#0C4A6E] placeholder:text-[#94A3B8] focus:outline-none focus:bg-[#FFFDF9] focus:border-[#0EA5E9] focus:ring-2 focus:ring-[#BAE6FD]"
                />
              </div>

              <div
                className="flex flex-wrap sm:inline-flex items-center bg-[#FAF6EE] border border-[#EADFCF] rounded-md p-0.5 max-w-full shrink-0"
                role="group"
                aria-label={t.filterGroupLabel}
              >
                {([
                  ['all', t.filterAll],
                  ['in', t.filterInStock],
                  ['out', t.filterOutOfStock],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setStockFilter(value);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                      stockFilter === value
                        ? 'bg-[#EA580C] text-white shadow-xs'
                        : 'text-[#334155] hover:text-[#0C4A6E]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {medicines.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#64748B]">
              {t.noStockPublished}
            </div>
          ) : filteredMedicines.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#64748B]">
              {t.noMatchingMedicines}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF6EE] border-b border-[#EADFCF] text-xs font-semibold text-[#0C4A6E]">
                      <th className="py-3 px-4 whitespace-nowrap">{t.colBrand}</th>
                      <th className="py-3 px-4 whitespace-nowrap">{t.colGeneric}</th>
                      <th className="py-3 px-4 whitespace-nowrap">{t.colManufacturer}</th>
                      <th className="py-3 px-4 whitespace-nowrap">{t.colAvailability}</th>
                      {hasAnyQty && (
                        <th className="py-3 px-4 text-right whitespace-nowrap">{t.colQty}</th>
                      )}
                      {isHospital && (
                        <>
                          <th className="py-3 px-4 text-right whitespace-nowrap bg-[#E0F2FE]/60 text-[#0C4A6E]">
                            {t.colPtr}
                          </th>
                          <th className="py-3 px-4 text-right whitespace-nowrap bg-[#E0F2FE] text-[#0284C7]">
                            {t.colPtc}
                          </th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADFCF]/75 text-sm">
                    {pageItems.map((med) => {
                      const inStock = med.stockStatus === 'In Stock';
                      return (
                        <tr
                          key={med.id}
                          className="even:bg-[#FAF6EE]/50 hover:bg-[#FFF7ED]/75 transition-colors"
                        >
                          <td className="py-3 px-4 font-semibold text-[#0C4A6E] min-w-[140px] max-w-[240px] break-words">
                            {med.brandName}
                          </td>
                          <td className="py-3 px-4 text-[#334155] min-w-[160px] max-w-[280px] break-words">
                            {med.genericName || '—'}
                          </td>
                          <td className="py-3 px-4 text-[#64748B] min-w-[120px] max-w-[200px] break-words">
                            {med.manufacturer || '—'}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                inStock
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : 'bg-[#FEE2E2] text-[#B91C1C]'
                              }`}
                            >
                              {inStock ? t.inStock : t.outOfStock}
                            </span>
                          </td>
                          {hasAnyQty && (
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-[13px] text-[#334155] whitespace-nowrap">
                              {med.quantity !== undefined ? med.quantity : '—'}
                            </td>
                          )}
                          {isHospital && (
                            <>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-[13px] text-[#0C4A6E] bg-[#E0F2FE]/25 whitespace-nowrap">
                                {formatINR(med.ptrPrice)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-[13px] font-semibold text-[#0284C7] bg-[#E0F2FE]/45 whitespace-nowrap">
                                {formatINR(med.ptcPrice)}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              <div className="px-4 sm:px-6 py-3.5 border-t border-[#EADFCF] bg-[#FAF6EE]/70 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono text-[#64748B] tabular-nums">
                  {t.pageLabel(safePage, totalPages)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-[#FFFDF9] border border-[#EADFCF] rounded-md text-[#0C4A6E] hover:bg-[#E0F2FE] hover:border-[#BAE6FD] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                  >
                    {t.prev}
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-[#FFFDF9] border border-[#EADFCF] rounded-md text-[#0C4A6E] hover:bg-[#E0F2FE] hover:border-[#BAE6FD] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                  >
                    {t.next}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {/* Regulatory Disclosure Footer */}
      <footer className="bg-[#FFFDF9] border-t border-[#EADFCF] mt-6">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 space-y-3">
          <p className="text-xs text-[#334155] leading-relaxed">{t.regulatoryFooter}</p>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>{t.poweredBy}</span>
            <Link
              to={`/admin?slug=${encodeURIComponent(pharmacy.slug)}`}
              className="text-[#EA580C] font-semibold hover:underline whitespace-nowrap"
            >
              {t.adminLoginLink}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
