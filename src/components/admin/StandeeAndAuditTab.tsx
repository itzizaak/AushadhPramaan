import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ClipboardList, Printer, QrCode } from 'lucide-react';
import type { PharmacyProfile, StockUploadLog } from '../../types/compliance';
import { CIRCULAR_REF, PLATFORM_NAME, PLATFORM_NAME_HI } from '../../config/platform';
import { formatIST } from '../../utils/csvSanitize';
import { BrandLogo } from '../BrandLogo';

interface Props {
  pharmacy: PharmacyProfile;
  uploadLogs: StockUploadLog[];
}

type PrintTarget = 'standee' | 'audit';

export function StandeeAndAuditTab({ pharmacy, uploadLogs }: Props) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [standeeSize, setStandeeSize] = useState<'A4' | 'A5'>('A4');
  const [printTarget, setPrintTarget] = useState<PrintTarget>('standee');

  const publicUrl = `${window.location.origin}/p/${pharmacy.slug}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(publicUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 520,
      color: {
        dark: '#0C4A6E',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('QR generation failed:', err);
      });
    return () => {
      active = false;
    };
  }, [publicUrl]);

  const handlePrint = (target: PrintTarget) => {
    setPrintTarget(target);
    setTimeout(() => {
      window.print();
    }, 60);
  };

  return (
    <div className="space-y-6 print:space-y-0">
      {/* Counter QR Standee Section (Print-Safe Crisp White Paper) */}
      <section
        className={`bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-6 ${
          printTarget === 'audit' ? 'no-print' : 'print-container'
        }`}
      >
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-[#EADFCF]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center text-[#EA580C]">
              <QrCode className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <h2 className="font-display text-lg font-bold text-[#0C4A6E]">
              Printable Bilingual Counter QR Standee
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex border border-[#EADFCF] bg-[#FAF6EE] rounded-md overflow-hidden text-xs p-0.5">
              <button
                type="button"
                onClick={() => setStandeeSize('A4')}
                className={`px-3 py-1 font-semibold rounded-[4px] cursor-pointer ${
                  standeeSize === 'A4' ? 'bg-[#0C4A6E] text-white' : 'text-[#334155]'
                }`}
              >
                A4
              </button>
              <button
                type="button"
                onClick={() => setStandeeSize('A5')}
                className={`px-3 py-1 font-semibold rounded-[4px] cursor-pointer ${
                  standeeSize === 'A5' ? 'bg-[#0C4A6E] text-white' : 'text-[#334155]'
                }`}
              >
                A5
              </button>
            </div>

            <button
              type="button"
              onClick={() => handlePrint('standee')}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* Standee Preview / Printable Frame (pure white paper safe) */}
        <div
          className={`print-standee mx-auto border-2 border-[#0C4A6E] bg-white rounded-md text-center shadow-sm ${
            standeeSize === 'A4' ? 'max-w-[540px] p-8 sm:p-10' : 'max-w-[400px] p-6 sm:p-8'
          }`}
        >
          <div className="bg-[#0C4A6E] text-white py-3.5 px-4 mb-6 rounded-[3px] border-b-4 border-[#EA580C]">
            <p className="text-[11px] font-mono tracking-wider text-[#7DD3FC]">
              {CIRCULAR_REF}
            </p>
            <p className="text-xs font-semibold tracking-wide mt-1">
              PUBLIC COMPLIANCE DISCLOSURE &middot; सार्वजनिक अनुपालन सूचना
            </p>
          </div>

          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0C4A6E] leading-snug">
            {pharmacy.firmName}
          </h3>
          <p className="text-xs font-mono tabular-nums text-[#334155] mt-2 break-words">
            {pharmacy.drugLicenceNos}
          </p>
          <p className="text-xs text-[#64748B] mt-1">{pharmacy.city}, Uttar Pradesh</p>

          <div className="my-6 print:my-4 inline-block p-3 border-2 border-[#0C4A6E] bg-white rounded-sm">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code linking to ${publicUrl}`}
                className={standeeSize === 'A4' ? 'w-56 h-56 print:w-52 print:h-52' : 'w-44 h-44 print:w-40 print:h-40'}
              />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-xs text-[#64748B]">
                Generating Level-H QR...
              </div>
            )}
          </div>

          <div className="space-y-2 mb-6">
            <p className="text-sm font-semibold text-[#0C4A6E] leading-snug">
              Scan for Official Drug Licence, Pharmacist &amp; Weekly Medicine Stock
            </p>
            <p className="text-sm font-devanagari font-semibold text-[#EA580C] leading-snug">
              दवा लाइसेंस, फार्मासिस्ट और साप्ताहिक स्टॉक विवरण के लिए स्कैन करें
            </p>
          </div>

          <div className="border-t border-[#BAE6FD] pt-4 flex flex-col items-center gap-2">
            <p className="text-[11px] font-mono text-[#0C4A6E] break-all">{publicUrl}</p>
            <div className="flex items-center gap-2 text-[10px] text-[#64748B]">
              <BrandLogo size="sm" />
              <span>
                Error Correction Level H &middot; Zero Login &middot; Powered by{' '}
                <strong className="text-[#0C4A6E]">{PLATFORM_NAME}</strong> (
                <span className="font-devanagari text-[#EA580C]">{PLATFORM_NAME_HI}</span>)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Immutable Compliance Upload History (1-page Printable Inspector Audit Log) */}
      <section
        className={`bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-6 ${
          printTarget === 'standee' ? 'no-print' : 'print-container'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-[#EADFCF]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7] shrink-0">
              <ClipboardList className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0C4A6E]">
                Compliance Upload History (Drug Inspector Audit Log)
              </h2>
              <p className="text-xs text-[#64748B]">
                Immutable weekly stock publication record — {pharmacy.firmName} ({pharmacy.drugLicenceNos})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handlePrint('audit')}
            className="no-print inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985] whitespace-nowrap self-start cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print 1-Page Audit Log
          </button>
        </div>

        {uploadLogs.length === 0 ? (
          <p className="text-sm text-[#64748B] py-8 text-center">
            No weekly stock uploads recorded yet. Publish a CSV/Excel export to begin your immutable audit trail.
          </p>
        ) : (
          <div className="overflow-x-auto print-table-wrap">
            <table className="print-table w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#FAF6EE] border-b border-[#EADFCF] text-xs font-semibold text-[#0C4A6E]">
                  <th className="py-2.5 px-3">Timestamp (IST)</th>
                  <th className="py-2.5 px-3">Uploaded File</th>
                  <th className="py-2.5 px-3">Uploaded By</th>
                  <th className="py-2.5 px-3 text-right">Total SKUs</th>
                  <th className="py-2.5 px-3 text-right">In / Out</th>
                  <th className="py-2.5 px-3">Mapping</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADFCF]/75 text-xs">
                {uploadLogs.map((log) => (
                  <tr key={log.id} className="even:bg-[#FAF6EE]/45">
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#0C4A6E] whitespace-nowrap">
                      {formatIST(log.uploadedAt) || 'Recorded'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#334155]">{log.filename}</td>
                    <td className="py-2.5 px-3 text-[#64748B]">{log.uploadedBy}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0C4A6E]">
                      {log.skuCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#334155] whitespace-nowrap">
                      {log.inStockCount} / {log.outOfStockCount}
                    </td>
                    <td className="py-2.5 px-3 text-[#64748B] whitespace-nowrap">
                      {log.aiAssisted ? 'AI-Assisted + Verified' : 'Manual'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
