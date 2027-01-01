import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Check,
  Copy,
  Database,
  ExternalLink,
  Plus,
  QrCode,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PortalHeader } from '../components/PortalHeader';
import { useAuth } from '../context/AuthContext';
import { SUPER_ADMIN_EMAIL } from '../config/platform';
import {
  listAllPharmacies,
  onboardNewPharmacy,
  seedDemoPharmacies,
  updatePharmacyStatus,
} from '../services/firestoreService';
import { parseFirestoreUserMessage } from '../lib/firebase';
import { formatIST, generateSlug, getComplianceHealth } from '../utils/csvSanitize';
import type { PharmacyProfile } from '../types/compliance';

export function SuperAdminPage() {
  const { user, authReady, isSuperAdmin, signingIn, authError, signInWithGoogle, signOutUser } = useAuth();

  const [pharmacies, setPharmacies] = useState<PharmacyProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnboard, setShowOnboard] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [newlyCreated, setNewlyCreated] = useState<PharmacyProfile | null>(null);

  // Onboarding form state
  const [firmName, setFirmName] = useState('');
  const [city, setCity] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [isHospitalPharmacy, setIsHospitalPharmacy] = useState(false);
  const [drugLicenceNos, setDrugLicenceNos] = useState('');
  const [licenceHolderName, setLicenceHolderName] = useState('');
  const [licenceHolderAddress, setLicenceHolderAddress] = useState('');
  const [premisesAddress, setPremisesAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [ownerEmailsInput, setOwnerEmailsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDirectory = async () => {
    setLoading(true);
    setPageError(null);
    try {
      const list = await listAllPharmacies();
      setPharmacies(list);
    } catch (err) {
      setPageError(parseFirestoreUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && isSuperAdmin) {
      void loadDirectory();
    }
  }, [authReady, isSuperAdmin]);

  useEffect(() => {
    if (!slugTouched) {
      setSlug(generateSlug(firmName, city));
    }
  }, [firmName, city, slugTouched]);

  const metrics = useMemo(() => {
    const total = pharmacies.length;
    const hospital = pharmacies.filter((p) => p.isHospitalPharmacy).length;
    const retail = total - hospital;
    const overdue = pharmacies.filter((p) => {
      const health = getComplianceHealth(p.lastStockUpdate);
      return health.state === 'overdue' || health.state === 'never';
    }).length;
    const compliant = total - overdue;
    return { total, retail, hospital, overdue, compliant };
  }, [pharmacies]);

  const filteredPharmacies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pharmacies;
    return pharmacies.filter(
      (p) =>
        p.firmName.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.drugLicenceNos.toLowerCase().includes(q)
    );
  }, [pharmacies, searchQuery]);

  const handleSeedDemos = async () => {
    if (!user?.email) return;
    setSeeding(true);
    setPageError(null);
    setSuccessMsg(null);
    try {
      const seeded = await seedDemoPharmacies(user.email);
      setSuccessMsg(`Demo pharmacies ready: ${seeded.map((s) => `/p/${s}`).join(', ')}`);
      await loadDirectory();
    } catch (err) {
      setPageError(parseFirestoreUserMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleOnboardSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setPageError(null);
    setSuccessMsg(null);
    setNewlyCreated(null);
    try {
      const adminEmails = ownerEmailsInput
        .split(/[\s,;]+/)
        .map((e) => e.trim())
        .filter(Boolean);

      const created = await onboardNewPharmacy({
        slug,
        firmName,
        city,
        isHospitalPharmacy,
        drugLicenceNos,
        licenceHolderName,
        licenceHolderAddress,
        premisesAddress,
        contactPhone,
        adminEmails,
      });

      setNewlyCreated(created);
      setSuccessMsg(`Onboarded "${created.firmName}" at /p/${created.slug}.`);
      setFirmName('');
      setCity('');
      setSlug('');
      setSlugTouched(false);
      setIsHospitalPharmacy(false);
      setDrugLicenceNos('');
      setLicenceHolderName('');
      setLicenceHolderAddress('');
      setPremisesAddress('');
      setContactPhone('');
      setOwnerEmailsInput('');
      setShowOnboard(false);
      await loadDirectory();
    } catch (err) {
      setPageError(parseFirestoreUserMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (pharmacy: PharmacyProfile) => {
    const nextStatus = pharmacy.status === 'active' ? 'suspended' : 'active';
    setPageError(null);
    try {
      await updatePharmacyStatus(pharmacy.slug, nextStatus);
      setPharmacies((prev) =>
        prev.map((p) => (p.slug === pharmacy.slug ? { ...p, status: nextStatus } : p))
      );
      setSuccessMsg(
        `Status for "${pharmacy.firmName}" changed to ${nextStatus.toUpperCase()}.`
      );
    } catch (err) {
      setPageError(parseFirestoreUserMessage(err));
    }
  };

  const handleCopyLink = async (targetSlug: string) => {
    const url = `${window.location.origin}/p/${targetSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(targetSlug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      setPageError(`Copy failed. Public URL: ${url}`);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF6EE]">
        <PortalHeader />
        <div className="max-w-[1200px] mx-auto px-4 py-16 text-center text-sm text-[#64748B]">
          Checking authentication status...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen heritage-hero-bg">
        <PortalHeader />
        <main className="max-w-lg mx-auto px-4 py-16">
          <div className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-8">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-md bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7]">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h1 className="font-display text-xl font-bold text-[#0C4A6E]">
                Platform Super-Admin Console
              </h1>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed mb-6">
              This console is strictly restricted to the authorised platform Super-Admin account
              (<span className="font-mono text-xs text-[#0C4A6E] font-medium">{SUPER_ADMIN_EMAIL}</span>).
              Sign in with Google to onboard pharmacies and monitor weekly compliance.
            </p>
            {authError && (
              <p role="alert" className="mb-4 text-xs text-[#B91C1C] bg-[#FEE2E2] border border-[#FECACA] rounded-md p-3">
                {authError}
              </p>
            )}
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="w-full py-2.5 px-4 text-sm font-semibold bg-[#0C4A6E] text-white rounded-md shadow-xs hover:bg-[#075985] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF6EE]">
        <PortalHeader />
        <main className="max-w-lg mx-auto px-4 py-16">
          <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-8">
            <div className="flex items-center gap-2.5 text-[#B91C1C] mb-3">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.75} />
              <h1 className="font-display text-xl font-bold text-[#0C4A6E]">Access Denied</h1>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed mb-5">
              You are signed in as <span className="font-mono text-xs break-all">{user.email}</span>. Super-Admin
              access is restricted exclusively to{' '}
              <span className="font-mono text-xs break-all">{SUPER_ADMIN_EMAIL}</span>.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985] cursor-pointer"
              >
                Sign Out
              </button>
              <Link
                to="/admin"
                className="inline-flex items-center px-4 py-2 text-sm font-semibold bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C]"
              >
                Open Pharmacy Owner Dashboard
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6EE]">
      <PortalHeader />

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0C4A6E]">
              Super-Admin Registry Console
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Onboard UP pharmacies, verify 7-day stock freshness, and manage portal access.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedDemos()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-[#FFFDF9] border border-[#BAE6FD] text-[#0284C7] rounded-md hover:bg-[#E0F2FE] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" strokeWidth={1.75} />
              {seeding ? 'Seeding Demo Stores...' : 'Seed 2 Demo UP Pharmacies'}
            </button>
            <button
              type="button"
              onClick={() => setShowOnboard((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#EA580C] text-white rounded-md shadow-xs hover:bg-[#C2410C] whitespace-nowrap cursor-pointer"
            >
              {showOnboard ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {showOnboard ? 'Close Form' : 'Onboard New Pharmacy'}
            </button>
          </div>
        </div>

        {pageError && (
          <div role="alert" className="bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-sm rounded-md px-4 py-3">
            {pageError}
          </div>
        )}

        {successMsg && (
          <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-sm rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>{successMsg}</span>
            {newlyCreated && (
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  to={`/p/${newlyCreated.slug}`}
                  className="text-xs font-semibold underline whitespace-nowrap"
                >
                  Open Live Portal
                </Link>
                <Link
                  to={`/admin?slug=${encodeURIComponent(newlyCreated.slug)}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold underline whitespace-nowrap"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  QR Standee
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Overview Metrics Bar */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-4">
            <p className="text-xs text-[#64748B]">Total Onboarded</p>
            <p className="text-2xl font-mono tabular-nums font-bold text-[#0C4A6E] mt-1">
              {metrics.total}
            </p>
          </div>
          <div className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-4" style={{ animationDelay: '50ms' }}>
            <p className="text-xs text-[#64748B]">Retail / Hospital Split</p>
            <p className="text-2xl font-mono tabular-nums font-bold text-[#0284C7] mt-1">
              {metrics.retail} / {metrics.hospital}
            </p>
          </div>
          <div className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-4" style={{ animationDelay: '100ms' }}>
            <p className="text-xs text-[#64748B] flex items-center gap-1.5">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#15803D]" aria-hidden="true" />
              Weekly Compliant (&le;7d)
            </p>
            <p className="text-2xl font-mono tabular-nums font-bold text-[#15803D] mt-1">
              {metrics.compliant}
            </p>
          </div>
          <div className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-4" style={{ animationDelay: '150ms' }}>
            <p className="text-xs text-[#64748B]">Overdue / Pending (&gt;7d)</p>
            <p className="text-2xl font-mono tabular-nums font-bold text-[#B91C1C] mt-1">
              {metrics.overdue}
            </p>
          </div>
        </section>

        {/* Onboard New Pharmacy Form */}
        {showOnboard && (
          <section className="animate-card-in bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#EADFCF]">
              <div className="w-8 h-8 rounded-md bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center text-[#EA580C]">
                <Building2 className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <h2 className="font-display text-lg font-bold text-[#0C4A6E]">
                Onboard New Licensed Pharmacy
              </h2>
            </div>

            <form onSubmit={(e) => void handleOnboardSubmit(e)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="onb-firm" className="block text-xs font-medium text-[#334155] mb-1">
                    Registered Firm Name *
                  </label>
                  <input
                    id="onb-firm"
                    type="text"
                    required
                    value={firmName}
                    onChange={(e) => setFirmName(e.target.value)}
                    placeholder="e.g. Gupta Medical Hall"
                    className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-city" className="block text-xs font-medium text-[#334155] mb-1">
                    City / District (UP) *
                  </label>
                  <input
                    id="onb-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Prayagraj"
                    className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-slug" className="block text-xs font-medium text-[#334155] mb-1">
                    Public URL Slug * (/p/...)
                  </label>
                  <input
                    id="onb-slug"
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                    }}
                    placeholder="gupta-medical-hall-prayagraj"
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-phone" className="block text-xs font-medium text-[#334155] mb-1">
                    Contact Phone *
                  </label>
                  <input
                    id="onb-phone"
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98390 00000"
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="onb-dl" className="block text-xs font-medium text-[#334155] mb-1">
                    Drug Licence Number(s) (Form 20 / 21) *
                  </label>
                  <input
                    id="onb-dl"
                    type="text"
                    required
                    value={drugLicenceNos}
                    onChange={(e) => setDrugLicenceNos(e.target.value)}
                    placeholder="UP6520B001234 (Form 20) · UP6521B001235 (Form 21)"
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-holder" className="block text-xs font-medium text-[#334155] mb-1">
                    Licence Holder Full Name *
                  </label>
                  <input
                    id="onb-holder"
                    type="text"
                    required
                    value={licenceHolderName}
                    onChange={(e) => setLicenceHolderName(e.target.value)}
                    placeholder="Proprietor / Director Name"
                    className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="onb-holder-addr" className="block text-xs font-medium text-[#334155] mb-1">
                    Licence Holder Address *
                  </label>
                  <textarea
                    id="onb-holder-addr"
                    required
                    rows={2}
                    value={licenceHolderAddress}
                    onChange={(e) => setLicenceHolderAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
                <div>
                  <label htmlFor="onb-premises-addr" className="block text-xs font-medium text-[#334155] mb-1">
                    Licensed Premises Address *
                  </label>
                  <textarea
                    id="onb-premises-addr"
                    required
                    rows={2}
                    value={premisesAddress}
                    onChange={(e) => setPremisesAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="onb-emails" className="block text-xs font-medium text-[#334155] mb-1">
                    Owner Gmail Address(es) * (comma-separated, kept private)
                  </label>
                  <input
                    id="onb-emails"
                    type="text"
                    required
                    value={ownerEmailsInput}
                    onChange={(e) => setOwnerEmailsInput(e.target.value)}
                    placeholder="owner@gmail.com"
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                  />
                </div>
                <label className="flex items-center gap-2.5 text-sm text-[#0C4A6E] py-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isHospitalPharmacy}
                    onChange={(e) => setIsHospitalPharmacy(e.target.checked)}
                    className="w-4 h-4 accent-[#EA580C]"
                  />
                  <span>
                    Hospital / In-Patient Pharmacy (enables mandatory PTR &amp; PTC pricing columns)
                  </span>
                </label>
              </div>

              <div className="pt-3 border-t border-[#EADFCF] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowOnboard(false)}
                  className="px-4 py-2 text-sm font-semibold border border-[#EADFCF] text-[#334155] rounded-md hover:bg-[#FAF6EE] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Onboarding Pharmacy...' : 'Create Compliance Portal'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Pharmacy Directory Table */}
        <section className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#EADFCF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#0C4A6E]">
              Registered Pharmacy Directory
            </h2>
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#0284C7] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search firm, city, slug, or licence..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FAF6EE]/50 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-[#64748B]">Loading registry directory...</div>
          ) : filteredPharmacies.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#64748B]">
                No pharmacies onboarded yet. Seed the two reference demo pharmacies or onboard your first store.
              </p>
              <button
                type="button"
                onClick={() => void handleSeedDemos()}
                className="px-4 py-2 text-xs font-semibold bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] cursor-pointer"
              >
                Seed 2 Demo UP Pharmacies
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF6EE] border-b border-[#EADFCF] text-xs font-semibold text-[#0C4A6E]">
                    <th className="py-3 px-4">Firm Name &amp; Slug</th>
                    <th className="py-3 px-4 whitespace-nowrap">Type</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">SKUs</th>
                    <th className="py-3 px-4 whitespace-nowrap">Last Stock Update</th>
                    <th className="py-3 px-4 whitespace-nowrap">Portal Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EADFCF]/75 text-sm">
                  {filteredPharmacies.map((p) => {
                    const health = getComplianceHealth(p.lastStockUpdate);
                    const isOverdue = health.state === 'overdue' || health.state === 'never';
                    return (
                      <tr key={p.slug} className="even:bg-[#FAF6EE]/45 hover:bg-[#FFF7ED]/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0C4A6E]">{p.firmName}</div>
                          <div className="text-xs font-mono text-[#64748B] mt-0.5">
                            /p/{p.slug} · {p.city}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              p.isHospitalPharmacy
                                ? 'bg-[#E0F2FE] border-[#BAE6FD] text-[#0284C7]'
                                : 'bg-[#FFF7ED] border-[#FED7AA] text-[#EA580C]'
                            }`}
                          >
                            {p.isHospitalPharmacy ? 'Hospital (PTR/PTC)' : 'Retail'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[13px] font-medium text-[#0C4A6E]">
                          {p.skuCount}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="text-xs font-mono tabular-nums text-[#334155]">
                            {p.lastStockUpdate ? formatIST(p.lastStockUpdate) : 'Not uploaded'}
                          </div>
                          <div className="mt-1">
                            {isOverdue ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] text-[11px] font-semibold">
                                {health.state === 'never' ? 'Overdue — No Upload' : `Overdue (${health.daysAgo}d)`}
                              </span>
                            ) : health.state === 'due' ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-semibold">
                                Due Soon ({health.daysAgo}d)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-semibold">
                                <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#15803D] opacity-60" />
                                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#15803D]" />
                                </span>
                                Compliant ({health.daysAgo}d)
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(p)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                              p.status === 'active'
                                ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                                : 'border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA]'
                            }`}
                          >
                            {p.status === 'active' ? 'Active' : 'Suspended'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/p/${p.slug}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-[#EADFCF] bg-[#FFFDF9] text-[#0C4A6E] rounded-md hover:bg-[#E0F2FE] hover:border-[#BAE6FD]"
                            >
                              <ExternalLink className="w-3 h-3" />
                              View
                            </Link>
                            <Link
                              to={`/admin?slug=${encodeURIComponent(p.slug)}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-[#FED7AA] bg-[#FFF7ED] text-[#EA580C] rounded-md hover:bg-[#FFEDD5]"
                            >
                              <Settings className="w-3 h-3" />
                              Manage
                            </Link>
                            <button
                              type="button"
                              onClick={() => void handleCopyLink(p.slug)}
                              aria-label={`Copy link for ${p.firmName}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-[#EADFCF] bg-[#FFFDF9] text-[#334155] rounded-md hover:bg-[#FAF6EE] cursor-pointer"
                            >
                              {copiedSlug === p.slug ? (
                                <>
                                  <Check className="w-3 h-3 text-[#15803D]" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
