import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { ColumnMapping, PharmacyProfile } from '../../types/compliance';
import { autoDetectColumnMapping, buildMappedPreview, formatINR } from '../../utils/csvSanitize';
import { generateSampleCsv } from '../../utils/demoData';
import { publishMedicineStock } from '../../services/firestoreService';
import { parseFirestoreUserMessage } from '../../lib/firebase';

interface Props {
  pharmacy: PharmacyProfile;
  userEmail: string;
  onPublished: () => Promise<void>;
}

const EMPTY_MAPPING: ColumnMapping = {
  brandName: '',
  genericName: '',
  manufacturer: '',
  stockStatus: '',
  quantity: '',
  ptrPrice: '',
  ptcPrice: '',
};

const MAPPING_FIELDS: { key: keyof ColumnMapping; label: string; required?: boolean; hospitalNote?: boolean }[] = [
  { key: 'brandName', label: 'Brand Name / Item Name', required: true },
  { key: 'genericName', label: 'Generic Composition / Salt' },
  { key: 'manufacturer', label: 'Manufacturer / Company' },
  { key: 'stockStatus', label: 'Stock Status (optional)' },
  { key: 'quantity', label: 'Closing Stock Qty' },
  { key: 'ptrPrice', label: 'PTR — Price to Retailer (₹)', hospitalNote: true },
  { key: 'ptcPrice', label: 'PTC — Price to Consumer / MRP (₹)', hospitalNote: true },
];

export function StockUploaderTab({ pharmacy, userEmail, onPublished }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [filename, setFilename] = useState<string>('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>(EMPTY_MAPPING);
  const [aiAssisted, setAiAssisted] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotes, setAiNotes] = useState<string[]>([]);
  const [confirmedReview, setConfirmedReview] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const preview = useMemo(() => {
    if (rawRows.length === 0) return null;
    return buildMappedPreview(rawRows, mapping, pharmacy.isHospitalPharmacy);
  }, [rawRows, mapping, pharmacy.isHospitalPharmacy]);

  const loadParsedData = (name: string, parsedHeaders: string[], rows: Record<string, unknown>[]) => {
    const cleanHeaders = parsedHeaders.map((h) => String(h ?? '').trim()).filter(Boolean);
    setFilename(name);
    setHeaders(cleanHeaders);
    setRawRows(rows);
    setMapping(autoDetectColumnMapping(cleanHeaders));
    setAiAssisted(false);
    setAiNotes([]);
    setConfirmedReview(false);
    setStatusMsg(null);
  };

  const handleFile = async (file: File) => {
    setStatusMsg(null);
    const ext = file.name.toLowerCase().split('.').pop() ?? '';
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      setStatusMsg({ type: 'err', text: 'Unsupported file format. Upload a .csv, .xlsx, or .xls export.' });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setStatusMsg({ type: 'err', text: 'File exceeds the 15 MB limit.' });
      return;
    }

    try {
      if (ext === 'csv') {
        const text = await file.text();
        const result = Papa.parse<Record<string, unknown>>(text, {
          header: true,
          skipEmptyLines: true,
        });
        const fields = result.meta.fields ?? [];
        if (fields.length === 0 || result.data.length === 0) {
          setStatusMsg({ type: 'err', text: 'CSV file appears empty or missing header columns.' });
          return;
        }
        loadParsedData(file.name, fields, result.data);
      } else {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          setStatusMsg({ type: 'err', text: 'Excel workbook has no sheets.' });
          return;
        }
        const sheet = workbook.Sheets[sheetName];
        const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
        if (matrix.length < 2) {
          setStatusMsg({ type: 'err', text: 'Excel sheet needs a header row and at least one medicine row.' });
          return;
        }
        const excelHeaders = (matrix[0] as unknown[]).map((h) => String(h ?? '').trim());
        const objects: Record<string, unknown>[] = [];
        for (let i = 1; i < matrix.length; i += 1) {
          const line = matrix[i] as unknown[];
          if (!line || line.every((c) => String(c ?? '').trim() === '')) continue;
          const rowObj: Record<string, unknown> = {};
          excelHeaders.forEach((h, idx) => {
            if (h) rowObj[h] = line[idx] ?? '';
          });
          objects.push(rowObj);
        }
        loadParsedData(file.name, excelHeaders, objects);
      }
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? `Could not read file: ${err.message}` : 'Failed to parse spreadsheet.',
      });
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDownloadSample = () => {
    const csv = generateSampleCsv(pharmacy.isHospitalPharmacy);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = pharmacy.isHospitalPharmacy
      ? 'aushadhpraman-hospital-sample.csv'
      : 'aushadhpraman-retail-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAiAutoMap = async () => {
    if (headers.length === 0) return;
    setAiLoading(true);
    setStatusMsg(null);
    setAiNotes([]);
    try {
      const response = await fetch('/api/map-columns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headers,
          sampleRows: rawRows.slice(0, 5),
          isHospitalPharmacy: pharmacy.isHospitalPharmacy,
        }),
      });
      const data = (await response.json()) as {
        mapping?: ColumnMapping;
        notes?: string[];
        error?: string;
      };
      if (!response.ok || !data.mapping) {
        setAiAssisted(false);
        setStatusMsg({
          type: 'err',
          text:
            data.error ??
            'AI mapping unavailable. Your existing manual column mapping remains active and editable below.',
        });
        return;
      }
      setMapping(data.mapping);
      setAiAssisted(true);
      setConfirmedReview(false);
      setAiNotes(data.notes ?? []);
    } catch {
      setAiAssisted(false);
      setStatusMsg({
        type: 'err',
        text: 'Could not reach AI mapping service. Your existing manual column mapping remains active and editable below.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!preview || preview.errors.length > 0 || !confirmedReview) return;
    setPublishing(true);
    setStatusMsg(null);
    try {
      const result = await publishMedicineStock(pharmacy.slug, preview.items, {
        filename,
        uploadedBy: userEmail,
        aiAssisted,
      });
      await onPublished();
      setStatusMsg({
        type: 'ok',
        text: `Published ${result.skuCount} SKUs (${result.inStockCount} In Stock, ${result.outOfStockCount} Out of Stock) and recorded immutable audit log entry.`,
      });
      setRawRows([]);
      setHeaders([]);
      setFilename('');
      setConfirmedReview(false);
      setAiNotes([]);
    } catch (err) {
      setStatusMsg({ type: 'err', text: parseFirestoreUserMessage(err) });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-[#EADFCF]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7]">
              <FileSpreadsheet className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <h2 className="font-display text-lg font-bold text-[#0C4A6E]">
              Weekly Stock Uploader (Marg ERP / Vyapar / Tally)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#FFFDF9] border border-[#EADFCF] text-[#0C4A6E] rounded-md hover:bg-[#E0F2FE] hover:border-[#BAE6FD] whitespace-nowrap self-start cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Sample CSV
          </button>
        </div>

        {statusMsg && (
          <div
            role={statusMsg.type === 'err' ? 'alert' : 'status'}
            className={`mb-5 px-4 py-3 text-sm rounded-md border flex items-start gap-2.5 ${
              statusMsg.type === 'ok'
                ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                : 'bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
            }`}
          >
            {statusMsg.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Drag & Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`border border-dashed rounded-lg p-8 text-center transition-colors ${
            dragging
              ? 'border-[#EA580C] bg-[#FFF7ED]'
              : 'border-[#BAE6FD] bg-[#FAF6EE]/70 hover:bg-[#E0F2FE]/30'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center text-[#0284C7] mx-auto mb-3">
            <Upload className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <p className="text-sm font-semibold text-[#0C4A6E]">
            Drop your weekly stock export (.csv, .xlsx, .xls) here
          </p>
          <p className="text-xs text-[#64748B] mt-1 mb-4">
            Cells are sanitized against XSS and spreadsheet formula injection before publishing.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileInput}
            className="sr-only"
            id="stock-file-upload"
          />
          <label
            htmlFor="stock-file-upload"
            className="inline-flex items-center px-4 py-2 text-xs font-semibold bg-[#0C4A6E] text-white rounded-md hover:bg-[#075985] cursor-pointer"
          >
            Choose Spreadsheet File
          </label>
          {filename && (
            <p className="mt-3 text-xs font-mono font-medium text-[#EA580C]">
              Loaded: {filename} ({rawRows.length} rows, {headers.length} columns)
            </p>
          )}
        </div>
      </div>

      {/* Column Mapper + Preview */}
      {headers.length > 0 && (
        <div className="bg-[#FFFDF9] border border-[#EADFCF] rounded-lg shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EADFCF]">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0C4A6E]">
                Column Mapper &amp; Compliance Review
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Confirm each billing export column below. AI suggestions never fabricate prices or stock values.
              </p>
            </div>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void handleAiAutoMap()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0284C7] text-white rounded-md shadow-xs hover:bg-[#0369A1] disabled:opacity-60 whitespace-nowrap self-start cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'Mapping Headers...' : 'AI Auto-Map & Standardize Columns'}
            </button>
          </div>

          {aiNotes.length > 0 && (
            <div className="bg-[#E0F2FE]/60 border border-[#BAE6FD] rounded-md p-3.5 text-xs text-[#0C4A6E] space-y-1">
              <p className="font-semibold">AI Header Mapping Notes (verify manually before publishing):</p>
              <ul className="list-disc pl-5 space-y-0.5">
                {aiNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MAPPING_FIELDS.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`map-${field.key}`}
                  className="block text-xs font-medium text-[#334155] mb-1"
                >
                  {field.label}
                  {field.required && <span className="text-[#B91C1C]"> *</span>}
                  {field.hospitalNote && pharmacy.isHospitalPharmacy && (
                    <span className="text-[#0284C7] font-semibold"> (Hospital Req.)</span>
                  )}
                </label>
                <select
                  id={`map-${field.key}`}
                  value={mapping[field.key]}
                  onChange={(e) => {
                    setMapping((prev) => ({ ...prev, [field.key]: e.target.value }));
                    setConfirmedReview(false);
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF6EE]/40 border border-[#EADFCF] rounded-md focus:bg-[#FFFDF9] focus:border-[#0EA5E9]"
                >
                  <option value="">— Not Mapped —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {preview && (
            <div className="space-y-4">
              {preview.errors.length > 0 && (
                <div role="alert" className="bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs rounded-md p-3.5 space-y-1">
                  {preview.errors.map((err, i) => (
                    <p key={i} className="font-medium">{err}</p>
                  ))}
                </div>
              )}

              {preview.warnings.length > 0 && (
                <div className="bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] text-xs rounded-md p-3.5 space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Compliance Warnings
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {preview.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h4 className="text-xs font-semibold text-[#0C4A6E]">
                    5-Row Validation Preview
                  </h4>
                  <p className="text-xs font-mono tabular-nums text-[#64748B]">
                    {preview.validRows} valid · {preview.inStockCount} In Stock ·{' '}
                    {preview.outOfStockCount} Out of Stock
                  </p>
                </div>
                <div className="overflow-x-auto border border-[#EADFCF] rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF6EE] border-b border-[#EADFCF] font-semibold text-[#0C4A6E]">
                        <th className="py-2.5 px-3">Brand Name</th>
                        <th className="py-2.5 px-3">Generic Composition</th>
                        <th className="py-2.5 px-3">Manufacturer</th>
                        <th className="py-2.5 px-3">Availability</th>
                        <th className="py-2.5 px-3 text-right">Qty</th>
                        {pharmacy.isHospitalPharmacy && (
                          <>
                            <th className="py-2.5 px-3 text-right bg-[#E0F2FE]/60">PTR (₹)</th>
                            <th className="py-2.5 px-3 text-right bg-[#E0F2FE] text-[#0284C7]">PTC (₹)</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EADFCF]/75">
                      {preview.previewRows.map((row, idx) => (
                        <tr key={idx} className="even:bg-[#FAF6EE]/45">
                          <td className="py-2 px-3 font-semibold text-[#0C4A6E]">{row.brandName}</td>
                          <td className="py-2 px-3 text-[#334155]">{row.genericName || '—'}</td>
                          <td className="py-2 px-3 text-[#64748B]">{row.manufacturer || '—'}</td>
                          <td
                            className={`py-2 px-3 font-semibold ${
                              row.stockStatus === 'In Stock' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {row.stockStatus}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {row.quantity !== undefined ? row.quantity : '—'}
                          </td>
                          {pharmacy.isHospitalPharmacy && (
                            <>
                              <td className="py-2 px-3 text-right font-mono tabular-nums bg-[#E0F2FE]/25">
                                {formatINR(row.ptrPrice)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#0284C7] bg-[#E0F2FE]/45">
                                {formatINR(row.ptcPrice)}
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-4 border-t border-[#EADFCF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <label className="flex items-start gap-2.5 text-xs text-[#0C4A6E] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={confirmedReview}
                    onChange={(e) => setConfirmedReview(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#EA580C]"
                  />
                  <span>
                    I have reviewed the 5-row preview and confirm these column mappings accurately
                    reflect our physical stock export.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!confirmedReview || preview.errors.length > 0 || publishing}
                  onClick={() => void handlePublish()}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#EA580C] text-white rounded-md shadow-xs hover:bg-[#C2410C] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {publishing
                    ? 'Publishing Stock Ledger...'
                    : `Publish ${preview.validRows} SKUs to Live Portal`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
