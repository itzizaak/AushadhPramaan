import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Save, Upload, UserCheck, UserRound } from 'lucide-react';
import type { Pharmacist } from '../../types/compliance';
import { savePharmacistProfile } from '../../services/firestoreService';
import { processPharmacistPhoto } from '../../utils/imageProcessor';
import { parseFirestoreUserMessage } from '../../lib/firebase';

interface Props {
  slug: string;
  pharmacist: Pharmacist | null;
  onUpdated: () => Promise<void>;
}

export function PharmacistManagerTab({ slug, pharmacist, onUpdated }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState(pharmacist?.fullName ?? '');
  const [registrationNumber, setRegistrationNumber] = useState(
    pharmacist?.registrationNumber ?? ''
  );
  const [photoDataUrl, setPhotoDataUrl] = useState(pharmacist?.photoDataUrl ?? '');
  const [photoInfo, setPhotoInfo] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(pharmacist?.isActive ?? true);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setFullName(pharmacist?.fullName ?? '');
    setRegistrationNumber(pharmacist?.registrationNumber ?? '');
    setPhotoDataUrl(pharmacist?.photoDataUrl ?? '');
    setIsActive(pharmacist?.isActive ?? true);
    setPhotoInfo(null);
    setStatusMsg(null);
  }, [slug, pharmacist]);

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingPhoto(true);
    setStatusMsg(null);
    try {
      const result = await processPharmacistPhoto(file);
      setPhotoDataUrl(result.dataUrl);
      setPhotoInfo(
        `Processed ${result.width}x${result.height}px JPEG · ${Math.round(
          result.byteSize / 1024
        )} KB · EXIF stripped`
      );
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to process portrait image.',
      });
    } finally {
      setProcessingPhoto(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await savePharmacistProfile(slug, {
        fullName,
        registrationNumber,
        photoDataUrl,
        isActive,
      });
      await onUpdated();
      setStatusMsg({
        type: 'ok',
        text: 'Appointed pharmacist credentials published to the public disclosure portal.',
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
        <div className="w-8 h-8 rounded-md bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center text-[#EA580C]">
          <UserCheck className="w-4 h-4" strokeWidth={1.75} />
        </div>
        <h2 className="font-display text-lg font-bold text-[#0C4A6E]">
          Appointed Registered Pharmacist Profile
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

      <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
        {/* Passport portrait uploader */}
        <div className="flex flex-col items-start gap-3">
          <div className="w-36 aspect-[3/4] bg-[#FAF6EE] border-2 border-[#EADFCF] rounded-md overflow-hidden flex items-center justify-center">
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt="Pharmacist passport preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center p-3 text-[#64748B]">
                <UserRound className="w-10 h-10 mx-auto text-[#94A3B8]" strokeWidth={1.25} />
                <span className="text-xs block mt-1">3:4 Portrait</span>
              </div>
            )}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handlePhotoChange(e)}
            className="sr-only"
            id="pharmacist-photo-input"
          />
          <label
            htmlFor="pharmacist-photo-input"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#FFFDF9] border border-[#BAE6FD] text-[#0284C7] rounded-md hover:bg-[#E0F2FE] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {processingPhoto ? 'Processing...' : 'Upload Portrait'}
          </label>
          {photoDataUrl && (
            <button
              type="button"
              onClick={() => {
                setPhotoDataUrl('');
                setPhotoInfo(null);
              }}
              className="text-xs text-[#B91C1C] font-medium hover:underline cursor-pointer"
            >
              Remove photo
            </button>
          )}
          <p className="text-[11px] text-[#64748B] leading-snug">
            Auto-cropped to 3:4 (max 400px), compressed under 100 KB, EXIF metadata stripped locally.
          </p>
          {photoInfo && (
            <p className="text-[11px] font-mono text-[#15803D]">{photoInfo}</p>
          )}
        </div>

        {/* Credential inputs */}
        <div className="space-y-4">
          <div>
            <label htmlFor="ph-name" className="block text-xs font-medium text-[#334155] mb-1">
              Registered Pharmacist Full Name *
            </label>
            <input
              id="ph-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ankit Verma"
              className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
            />
          </div>

          <div>
            <label htmlFor="ph-reg" className="block text-xs font-medium text-[#334155] mb-1">
              State Pharmacy Council Registration Number (UPPC) *
            </label>
            <input
              id="ph-reg"
              type="text"
              required
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="e.g. UPPC/2019/048219"
              className="w-full px-3 py-2 text-sm font-mono bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#0C4A6E] cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-[#EA580C]"
            />
            <span>Active Appointed Pharmacist (display &ldquo;Verified Active&rdquo; on public portal)</span>
          </label>

          <div className="pt-4 border-t border-[#EADFCF] flex justify-end">
            <button
              type="submit"
              disabled={saving || processingPhoto}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold bg-[#EA580C] text-white rounded-md shadow-xs hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" strokeWidth={1.75} />
              {saving ? 'Publishing...' : 'Save Pharmacist Credentials'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
