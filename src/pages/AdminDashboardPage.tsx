import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  ExternalLink,
  Lock,
  QrCode,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import { PortalHeader } from '../components/PortalHeader';
import { useAuth } from '../context/AuthContext';
import {
  getPharmacyBySlug,
  getPrimaryPharmacist,
  getUserStoreMap,
  listAllPharmacies,
  listStockUploadLogs,
  listSupplierLogs,
} from '../services/firestoreService';
import { parseFirestoreUserMessage } from '../lib/firebase';
import { formatIST, getComplianceHealth } from '../utils/csvSanitize';
import type {
  Pharmacist,
  PharmacyProfile,
  StockUploadLog,
  StoreBranchRef,
  SupplierLog,
} from '../types/compliance';
import { LicenceProfileTab } from '../components/admin/LicenceProfileTab';
import { PharmacistManagerTab } from '../components/admin/PharmacistManagerTab';
import { StockUploaderTab } from '../components/admin/StockUploaderTab';
import { StandeeAndAuditTab } from '../components/admin/StandeeAndAuditTab';
import { SupplierLogTab } from '../components/admin/SupplierLogTab';

type AdminTab = 'licence' | 'pharmacist' | 'stock' | 'standee' | 'suppliers';

const TABS: { id: AdminTab; label: string; icon: typeof Building2 }[] = [
  { id: 'licence', label: 'Licence & Premises', icon: Building2 },
  { id: 'pharmacist', label: 'Pharmacist Profile', icon: UserCheck },
  { id: 'stock', label: 'Weekly Stock Upload', icon: Upload },
  { id: 'standee', label: 'QR Standee & Audit Log', icon: QrCode },
  { id: 'suppliers', label: 'Supplier Log (Private)', icon: Lock },
];

export function AdminDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, authReady, isSuperAdmin, signingIn, authError, signInWithGoogle } = useAuth();

  const [branches, setBranches] = useState<StoreBranchRef[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('licence');
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [loadingStore, setLoadingStore] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const [pharmacy, setPharmacy] = useState<PharmacyProfile | null>(null);
  const [pharmacist, setPharmacist] = useState<Pharmacist | null>(null);
  const [uploadLogs, setUploadLogs] = useState<StockUploadLog[]>([]);
  const [supplierLogs, setSupplierLogs] = useState<SupplierLog[]>([]);

  const requestedSlug = (searchParams.get('slug') ?? '').trim().toLowerCase();

  // Resolve available branches for signed-in owner (or all pharmacies if Super-Admin)
  useEffect(() => {
    if (!authReady || !user?.email) return;
    let active = true;

    const loadBranches = async () => {
      setLoadingBranches(true);
      setPageError(null);
      try {
        let list: StoreBranchRef[] = [];
        if (isSuperAdmin) {
          const all = await listAllPharmacies();
          list = all.map((p) => ({ slug: p.slug, firmName: p.firmName }));
        } else {
          const mapDoc = await getUserStoreMap(user.email!);
          list = mapDoc?.stores ?? [];
        }

        if (!active) return;
        setBranches(list);

        if (requestedSlug && (isSuperAdmin || list.some((b) => b.slug === requestedSlug))) {
          setSelectedSlug(requestedSlug);
        } else if (list.length > 0) {
          setSelectedSlug(list[0].slug);
        } else {
          setSelectedSlug('');
        }
      } catch (err) {
        if (!active) return;
        setPageError(parseFirestoreUserMessage(err));
      } finally {
        if (active) setLoadingBranches(false);
      }
    };

    void loadBranches();
    return () => {
      active = false;
    };
  }, [authReady, user?.email, isSuperAdmin, requestedSlug]);

  const loadStoreData = useCallback(async (slug: string) => {
    if (!slug) return;
    setLoadingStore(true);
    setPageError(null);
    try {
      const [profile, pharmDoc, uploads, suppliers] = await Promise.all([
        getPharmacyBySlug(slug),
        getPrimaryPharmacist(slug),
        listStockUploadLogs(slug),
        listSupplierLogs(slug),
      ]);
      setPharmacy(profile);
      setPharmacist(pharmDoc);
      setUploadLogs(uploads);
      setSupplierLogs(suppliers);
    } catch (err) {
      setPageError(parseFirestoreUserMessage(err));
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSlug && authReady && user) {
      void loadStoreData(selectedSlug);
    }
  }, [selectedSlug, authReady, user, loadStoreData]);

  const handleBranchChange = (nextSlug: string) => {
    setSelectedSlug(nextSlug);
    setSearchParams({ slug: nextSlug });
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
              <div className="w-9 h-9 rounded-md bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center text-[#EA580C]">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h1 className="font-display text-xl font-bold text-[#0C4A6E]">
                Pharmacy Owner Dashboard
              </h1>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed mb-6">
              Sign in with the Google account registered for your pharmacy to update Drug Licence
              credentials, appoint pharmacists, upload weekly medicine stock exports, and print your
              counter QR standee.
            </p>
            {authError && (
              <p
                role="alert"
                className="mb-4 text-xs text-[#B91C1C] bg-[#FEE2E2] border border-[#FECACA] rounded-md p-3"
              >
                {authError}
              </p>
            )}
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="w-full py-2.5 px-4 text-sm font-semibold bg-[#EA580C] text-white rounded-md shadow-xs hover:bg-[#C2410C] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (loadingBranches) {
    return (
      <div className="min-h-screen bg-[#FAF6EE]">
        <PortalHeader />
        <div className="max-w-[1200px] mx-auto px-4 py-16 text-center text-sm text-[#64748B]">
          Loading assigned pharmacy branches...
        </div>
      </div>
    );
  }

  if (branches.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF6EE]">
        <PortalHeader />
        <main className="max-w-lg mx-auto px-4 py-16">
          <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-8">
            <div className="flex items-center gap-2.5 text-[#0C4A6E] mb-3">
              <ClipboardList className="w-5 h-5 text-[#0284C7]" strokeWidth={1.75} />
              <h1 className="font-display text-xl font-bold">No Pharmacy Assigned Yet</h1>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed mb-4">
              Your Google account (<span className="font-mono text-xs">{user.email}</span>) is not yet
              linked to an active pharmacy branch. Ask your platform administrator to onboard your
              licensed premises.
            </p>
            {isSuperAdmin && (
              <Link
                to="/super-admin"
                className="inline-flex items-center px-4 py-2 text-sm font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985]"
              >
                Open Super-Admin Console
              </Link>
            )}
          </div>
        </main>
      </div>
    );
  }

  const health = pharmacy ? getComplianceHealth(pharmacy.lastStockUpdate) : null;

  return (
    <div className="min-h-screen bg-[#FAF6EE] print:bg-white print:min-h-0">
      <PortalHeader />

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 print:max-w-none print:p-0 print:m-0 print:space-y-0">
        {/* Dashboard Context & Multi-Branch Switcher */}
        <div className="no-print bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-1.5">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  pharmacy?.isHospitalPharmacy
                    ? 'bg-[#E0F2FE] border-[#BAE6FD] text-[#0284C7]'
                    : 'bg-[#FFF7ED] border-[#FED7AA] text-[#EA580C]'
                }`}
              >
                {pharmacy?.isHospitalPharmacy ? 'Hospital / In-Patient' : 'Retail Pharmacy'}
              </span>
              <span className="font-mono">/p/{selectedSlug}</span>
              {health && (
                health.state === 'compliant' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-semibold">
                    <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#15803D] opacity-60" />
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#15803D]" />
                    </span>
                    Compliant ({formatIST(pharmacy?.lastStockUpdate)})
                  </span>
                ) : health.state === 'due' ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-semibold">
                    Update Due Soon ({health.daysAgo}d)
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] text-[11px] font-semibold">
                    {health.state === 'never'
                      ? 'Initial Stock Upload Required'
                      : `Overdue (${health.daysAgo}d since update)`}
                  </span>
                )
              )}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0C4A6E] truncate">
              {pharmacy?.firmName ?? selectedSlug}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {branches.length > 1 && (
              <div className="flex items-center gap-2">
                <label htmlFor="branch-select" className="text-xs font-medium text-[#64748B] whitespace-nowrap">
                  Branch:
                </label>
                <select
                  id="branch-select"
                  value={selectedSlug}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#FAF6EE] border border-[#EADFCF] rounded-md text-[#0C4A6E] max-w-[240px]"
                >
                  {branches.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.firmName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Link
              to={`/p/${selectedSlug}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985] whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Live Portal
            </Link>
          </div>
        </div>

        {pageError && (
          <div role="alert" className="no-print bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-sm rounded-md px-4 py-3">
            {pageError}
          </div>
        )}

        {/* 5 Clinical Management Tabs with Saffron Active Accent */}
        <nav
          aria-label="Dashboard sections"
          className="no-print flex items-center gap-1 overflow-x-auto border-b border-[#EADFCF]"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#EA580C] text-[#EA580C] bg-[#FFFDF9] rounded-t-md'
                    : 'border-transparent text-[#64748B] hover:text-[#0C4A6E]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Tab Content */}
        {loadingStore || !pharmacy ? (
          <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg p-12 text-center text-sm text-[#64748B]">
            Loading pharmacy records...
          </div>
        ) : (
          <div key={`${selectedSlug}-${activeTab}`} className="animate-card-in">
            {activeTab === 'licence' && (
              <LicenceProfileTab
                pharmacy={pharmacy}
                onUpdated={() => loadStoreData(selectedSlug)}
              />
            )}
            {activeTab === 'pharmacist' && (
              <PharmacistManagerTab
                slug={selectedSlug}
                pharmacist={pharmacist}
                onUpdated={() => loadStoreData(selectedSlug)}
              />
            )}
            {activeTab === 'stock' && (
              <StockUploaderTab
                pharmacy={pharmacy}
                userEmail={user.email ?? ''}
                onPublished={() => loadStoreData(selectedSlug)}
              />
            )}
            {activeTab === 'standee' && (
              <StandeeAndAuditTab pharmacy={pharmacy} uploadLogs={uploadLogs} />
            )}
            {activeTab === 'suppliers' && (
              <SupplierLogTab
                pharmacy={pharmacy}
                userEmail={user.email ?? ''}
                logs={supplierLogs}
                onUpdated={() => loadStoreData(selectedSlug)}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
