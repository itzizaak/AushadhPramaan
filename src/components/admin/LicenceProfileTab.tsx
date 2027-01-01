import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Save } from 'lucide-react';
import type { PharmacyProfile } from '../../types/compliance';
import { updatePharmacyProfile } from '../../services/firestoreService';
import { parseFirestoreUserMessage } from '../../lib/firebase';

interface Props {
  pharmacy: PharmacyProfile;
  onUpdated: () => Promise<void>;
}

export function LicenceProfileTab({ pharmacy, onUpdated }: Props) {
  const [firmName, setFirmName] = useState(pharmacy.firmName);
  const [city, setCity] = useState(pharmacy.city);
  const [isHospitalPharmacy, setIsHospitalPharmacy] = useState(pharmacy.isHospitalPharmacy);
  const [drugLicenceNos, setDrugLicenceNos] = useState(pharmacy.drugLicenceNos);
  const [licenceHolderName, setLicenceHolderName] = useState(pharmacy.licenceHolderName);
  const [licenceHolderAddress, setLicenceHolderAddress] = useState(pharmacy.licenceHolderAddress);
  const [premisesAddress, setPremisesAddress] = useState(pharmacy.premisesAddress);
  const [contactPhone, setContactPhone] = useState(pharmacy.contactPhone);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setFirmName(pharmacy.firmName);
    setCity(pharmacy.city);
    setIsHospitalPharmacy(pharmacy.isHospitalPharmacy);
    setDrugLicenceNos(pharmacy.drugLicenceNos);
    setLicenceHolderName(pharmacy.licenceHolderName);
    setLicenceHolderAddress(pharmacy.licenceHolderAddress);
    setPremisesAddress(pharmacy.premisesAddress);
    setContactPhone(pharmacy.contactPhone);
    setStatusMsg(null);
  }, [pharmacy]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await updatePharmacyProfile(pharmacy.slug, {
        firmName,
        city,
        isHospitalPharmacy,
        drugLicenceNos,
        licenceHolderName,
        licenceHolderAddress,
        premisesAddress,
        contactPhone,
      });
      await onUpdated();
      setStatusMsg({
        type: 'ok',
        text: 'Drug Licence & premises profile updated on the public disclosure portal.',
      });
    } catch (err) {
      setStatusMsg({ type: 'err', text: parseFirestoreUserMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-6">
      <div className="flex items-center gap-2.5 pb-3 mb-5 border-b border-[#EADFCF]">
        <div className="w-8 h-8 rounded-md bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7]">
          <Building2 className="w-4 h-4" strokeWidth={1.75} />
        </div>
        <h2 className="font-display text-lg font-bold text-[#0C4A6E]">
          Drug Licence &amp; Premises Profile
        </h2>
      </div>

      {statusMsg && (
        <div
          role={statusMsg.type === 'err' ? 'alert' : 'status'}
          className={`mb-5 px-4 py-3 text-sm rounded-md border ${
            statusMsg.type === 'ok'
              ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
              : 'bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="lp-firm" className="block text-xs font-medium text-[#334155] mb-1">
              Registered Firm Name (exact match to Form 20/21)
            </label>
            <input
              id="lp-firm"
              type="text"
              required
              value={firmName}
              onChange={(e) => setFirmName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
            />
          </div>
          <div>
            <label htmlFor="lp-city" className="block text-xs font-medium text-[#334155] mb-1">
              City / District
            </label>
            <input
              id="lp-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
            />
          </div>
          <div>
            <label htmlFor="lp-dl" className="block text-xs font-medium text-[#334155] mb-1">
              Drug Licence Number(s) (Form 20 / Form 21)
            </label>
            <input
              id="lp-dl"
              type="text"
              required
              value={drugLicenceNos}
              onChange={(e) => setDrugLicenceNos(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
            />
          </div>
          <div>
            <label htmlFor="lp-phone" className="block text-xs font-medium text-[#334155] mb-1">
              Public Contact Phone
            </label>
            <input
              id="lp-phone"
              type="tel"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="lp-holder" className="block text-xs font-medium text-[#334155] mb-1">
            Licence Holder Full Name
          </label>
          <input
            id="lp-holder"
            type="text"
            required
            value={licenceHolderName}
            onChange={(e) => setLicenceHolderName(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="lp-holder-addr" className="block text-xs font-medium text-[#334155] mb-1">
              Licence Holder Address
            </label>
            <textarea
              id="lp-holder-addr"
              rows={3}
              required
              value={licenceHolderAddress}
              onChange={(e) => setLicenceHolderAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
            />
          </div>
          <div>
            <label htmlFor="lp-premises" className="block text-xs font-medium text-[#334155] mb-1">
              Licensed Premises Address
            </label>
            <textarea
              id="lp-premises"
              rows={3}
              required
              value={premisesAddress}
              onChange={(e) => setPremisesAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
            />
          </div>
        </div>

        <div className="bg-[#E0F2FE]/45 border border-[#BAE6FD] rounded-md p-4">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isHospitalPharmacy}
              onChange={(e) => setIsHospitalPharmacy(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#EA580C]"
            />
            <span className="text-sm text-[#0C4A6E]">
              <strong className="font-semibold">Hospital / In-Patient Pharmacy Mode</strong>
              <span className="block text-xs text-[#334155] mt-0.5">
                When enabled, the public portal automatically displays Manufacturer, Brand Name,
                Generic Composition, PTR (Price to Retailer, ₹), and PTC (Price to Consumer, ₹).
              </span>
            </span>
          </label>
        </div>

        <div className="pt-3 border-t border-[#EADFCF] flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold bg-[#EA580C] text-white rounded-md shadow-xs hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" strokeWidth={1.75} />
            {saving ? 'Saving Profile...' : 'Save Licence Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
