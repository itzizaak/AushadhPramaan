import { useState, type FormEvent } from 'react';
import { Lock, Plus, Printer, Trash2 } from 'lucide-react';
import type { PharmacyProfile, SupplierLog } from '../../types/compliance';
import { addSupplierLog, deleteSupplierLog } from '../../services/firestoreService';
import { parseFirestoreUserMessage } from '../../lib/firebase';

interface Props {
  pharmacy: PharmacyProfile;
  userEmail: string;
  logs: SupplierLog[];
  onUpdated: () => Promise<void>;
}

export function SupplierLogTab({ pharmacy, userEmail, logs, onUpdated }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const [supplierName, setSupplierName] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [idVerified, setIdVerified] = useState(true);
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await addSupplierLog(pharmacy.slug, {
        supplierName,
        agencyName,
        mobileNumber,
        aadhaarLast4,
        idVerified,
        deliveryDate,
        notes,
        loggedBy: userEmail,
      });
      setSupplierName('');
      setAgencyName('');
      setMobileNumber('');
      setAadhaarLast4('');
      setNotes('');
      await onUpdated();
      setStatusMsg({ type: 'ok', text: 'Supplier delivery entry logged privately.' });
    } catch (err) {
      setStatusMsg({ type: 'err', text: parseFirestoreUserMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (logId: string) => {
    setStatusMsg(null);
    try {
      await deleteSupplierLog(pharmacy.slug, logId);
      await onUpdated();
    } catch (err) {
      setStatusMsg({ type: 'err', text: parseFirestoreUserMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#EADFCF]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center text-[#EA580C] shrink-0">
              <Lock className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0C4A6E]">
                Private Supplier Verification Log (Internal Only)
              </h2>
              <p className="text-xs text-[#64748B]">
                Strictly private to store admins and Super-Admin. Never displayed on /p/{pharmacy.slug}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985] whitespace-nowrap self-start cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Supplier Log
          </button>
        </div>

        {statusMsg && (
          <div
            role={statusMsg.type === 'err' ? 'alert' : 'status'}
            className={`mb-4 px-4 py-3 text-sm rounded-md border ${
              statusMsg.type === 'ok'
                ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                : 'bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="sup-name" className="block text-xs font-medium text-[#334155] mb-1">
                Supplier / Delivery Person Name *
              </label>
              <input
                id="sup-name"
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
              />
            </div>
            <div>
              <label htmlFor="sup-agency" className="block text-xs font-medium text-[#334155] mb-1">
                Wholesale Agency / Distributor *
              </label>
              <input
                id="sup-agency"
                type="text"
                required
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
              />
            </div>
            <div>
              <label htmlFor="sup-date" className="block text-xs font-medium text-[#334155] mb-1">
                Delivery Date *
              </label>
              <input
                id="sup-date"
                type="date"
                required
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label htmlFor="sup-mobile" className="block text-xs font-medium text-[#334155] mb-1">
                Mobile Number *
              </label>
              <input
                id="sup-mobile"
                type="tel"
                required
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="9839012345"
                className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
              />
            </div>
            <div>
              <label htmlFor="sup-aadhaar" className="block text-xs font-medium text-[#334155] mb-1">
                Last 4 Digits of Aadhaar * (never store full ID)
              </label>
              <input
                id="sup-aadhaar"
                type="text"
                required
                inputMode="numeric"
                maxLength={4}
                pattern="[0-9]{4}"
                value={aadhaarLast4}
                onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4821"
                className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-[#0C4A6E] py-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={idVerified}
                onChange={(e) => setIdVerified(e.target.checked)}
                className="w-4 h-4 accent-[#EA580C]"
              />
              <span>Physical ID verified at counter</span>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label htmlFor="sup-notes" className="block text-xs font-medium text-[#334155] mb-1">
                Invoice / Remarks (optional)
              </label>
              <input
                id="sup-notes"
                type="text"
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Wholesale invoice #INV-2041"
                className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 text-sm font-semibold bg-[#EA580C] text-white rounded-md shadow-xs hover:bg-[#C2410C] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Logging...' : 'Add Supplier Entry'}
            </button>
          </div>
        </form>
      </div>

      {/* Printable Register Table */}
      <div className="print-container bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-6">
        <div className="mb-4">
          <h3 className="font-display text-base font-bold text-[#0C4A6E]">
            Internal Supplier Verification Register — {pharmacy.firmName}
          </h3>
          <p className="text-xs text-[#64748B] font-mono mt-0.5">{pharmacy.drugLicenceNos}</p>
        </div>

        {logs.length === 0 ? (
          <p className="text-sm text-[#64748B] py-8 text-center">
            No supplier verification records logged yet.
          </p>
        ) : (
          <div className="overflow-x-auto print-table-wrap">
            <table className="print-table w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF6EE] border-b border-[#EADFCF] font-semibold text-[#0C4A6E]">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Supplier Name</th>
                  <th className="py-2.5 px-3">Wholesale Agency</th>
                  <th className="py-2.5 px-3">Mobile</th>
                  <th className="py-2.5 px-3">Aadhaar (Last 4)</th>
                  <th className="py-2.5 px-3">ID Status</th>
                  <th className="py-2.5 px-3">Notes</th>
                  <th className="no-print py-2.5 px-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADFCF]/75">
                {logs.map((entry) => (
                  <tr key={entry.id} className="even:bg-[#FAF6EE]/45 hover:bg-[#FFF7ED]/70 transition-colors">
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                      {entry.deliveryDate}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#0C4A6E]">{entry.supplierName}</td>
                    <td className="py-2.5 px-3 text-[#334155]">{entry.agencyName}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                      {entry.mobileNumber}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                      XXXX-{entry.aadhaarLast4}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold ${
                          entry.idVerified
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {entry.idVerified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#64748B]">{entry.notes || '—'}</td>
                    <td className="no-print py-2.5 px-3 text-right">
                      <button
                        type="button"
                        aria-label={`Delete supplier log for ${entry.supplierName}`}
                        onClick={() => void handleDelete(entry.id)}
                        className="p-1 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
