import type {
  ColumnMapping,
  FirestoreTimestampLike,
  ParsedMedicineDraft,
  StockStatus,
  StockUploadValidationResult,
} from '../types/compliance';
import { COMPLIANCE_DUE_SOON_DAYS, COMPLIANCE_OVERDUE_DAYS } from '../config/platform';

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const HTML_TAG_RE = /<[^>]*>/g;
const CTRL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const SCRIPT_STYLE_BLOCK_RE = /<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi;
const JAVASCRIPT_PROTO_RE = /\bjavascript\s*:/gi;

/**
 * Sanitizes untrusted CSV / Excel cell strings against XSS and spreadsheet formula injection.
 * Strips script/style blocks, HTML tags, javascript: schemes, control chars, and leading =, +, -, @ characters.
 */
export function sanitizeCell(value: unknown, maxLength = 200): string {
  if (value === null || value === undefined) return '';
  let str = String(value)
    .replace(CTRL_CHAR_RE, '')
    .replace(SCRIPT_STYLE_BLOCK_RE, '')
    .replace(HTML_TAG_RE, '')
    .replace(JAVASCRIPT_PROTO_RE, '')
    .trim();
  str = str.replace(/\s+/g, ' ');
  if (FORMULA_PREFIX_RE.test(str)) {
    str = str.replace(/^[=+\-@\t\r]+/, '').trim();
  }
  return str.slice(0, maxLength);
}

/**
 * Safe CSV export cell escaping to neutralize formula injection when re-downloaded.
 */
export function escapeCsvExportCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Parses numeric price strings such as "₹1,250.50", "Rs. 45", "45.00".
 * Returns undefined if blank or invalid.
 */
export function parseIndianPrice(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || value > 1000000) return undefined;
    return Math.round(value * 100) / 100;
  }
  const raw = String(value).trim();
  if (!raw || /^[=@]/.test(raw)) return undefined;
  const cleaned = raw
    .replace(/₹|Rs\.?|INR|,/gi, '')
    .replace(/[^\d.]/g, '')
    .trim();
  if (!cleaned) return undefined;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0 || num > 1000000) return undefined;
  return Math.round(num * 100) / 100;
}

/**
 * Parses stock quantity. Returns undefined if empty/non-numeric.
 */
export function parseQuantity(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || value > 1000000) return undefined;
    return Math.round(value * 100) / 100;
  }
  const cleaned = String(value).replace(/,/g, '').replace(/[^\d.\-]/g, '').trim();
  if (!cleaned) return undefined;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return undefined;
  if (num <= 0) return 0;
  if (num > 1000000) return 1000000;
  return Math.round(num * 100) / 100;
}

/**
 * Normalizes stock status from text indicator and/or closing quantity.
 */
export function normalizeStockStatus(rawStatus: unknown, quantity?: number): StockStatus {
  const statusStr = sanitizeCell(rawStatus, 60).toLowerCase();
  if (statusStr) {
    if (
      statusStr.includes('out') ||
      statusStr === 'no' ||
      statusStr === '0' ||
      statusStr.includes('nil') ||
      statusStr.includes('unavailable') ||
      statusStr.includes('zero') ||
      statusStr.includes('समाप्त')
    ) {
      return 'Out of Stock';
    }
    if (
      statusStr.includes('in') ||
      statusStr.includes('avail') ||
      statusStr === 'yes' ||
      statusStr === 'y' ||
      statusStr.includes('उपलब्ध')
    ) {
      return 'In Stock';
    }
  }
  if (quantity !== undefined) {
    return quantity > 0 ? 'In Stock' : 'Out of Stock';
  }
  return 'In Stock';
}

/**
 * Generates a clean URL slug from firm name and optional city.
 */
export function generateSlug(firmName: string, city?: string): string {
  const base = [firmName, city].filter(Boolean).join(' ');
  return base
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '');
}

export function isValidSlugFormat(slug: string): boolean {
  return /^[a-z0-9-]+$/.test(slug) && slug.length >= 2 && slug.length <= 100;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmailFormat(email: string): boolean {
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalizeEmail(email));
}

export function timestampToDate(
  value: Date | number | FirestoreTimestampLike | null | undefined
): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value.toDate === 'function') {
    const d = value.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value.seconds === 'number') {
    const d = new Date(value.seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

/**
 * Formats a timestamp strictly in IST (Asia/Kolkata): "DD MMM YYYY, HH:MM IST".
 */
export function formatIST(
  value: Date | number | FirestoreTimestampLike | null | undefined
): string {
  const date = timestampToDate(value);
  if (!date) return '';
  try {
    const dayMonthYear = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
    const time = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return `${dayMonthYear}, ${time} IST`;
  } catch {
    return date.toISOString();
  }
}

export type ComplianceState = 'compliant' | 'due' | 'overdue' | 'never';

export function getComplianceHealth(
  lastStockUpdate: Date | number | FirestoreTimestampLike | null | undefined,
  nowMs: number = Date.now()
): { state: ComplianceState; daysAgo: number | null } {
  const date = timestampToDate(lastStockUpdate);
  if (!date) return { state: 'never', daysAgo: null };
  const diffMs = Math.max(0, nowMs - date.getTime());
  const daysAgo = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (daysAgo > COMPLIANCE_OVERDUE_DAYS) return { state: 'overdue', daysAgo };
  if (daysAgo >= COMPLIANCE_DUE_SOON_DAYS) return { state: 'due', daysAgo };
  return { state: 'compliant', daysAgo };
}

export function formatINR(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Deterministic fallback mapper for Indian pharmacy ERP exports (Marg ERP, Vyapar, Tally).
 * Normalizes underscores, hyphens, and dots to spaces when matching while returning the exact original header.
 */
export function autoDetectColumnMapping(headers: string[]): ColumnMapping {
  const normalizedPairs = headers.map((raw) => ({
    raw,
    norm: raw.trim().replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' '),
  }));

  const find = (patterns: RegExp[]): string => {
    for (const pattern of patterns) {
      const match = normalizedPairs.find((h) => pattern.test(h.norm));
      if (match) return match.raw;
    }
    return '';
  };

  return {
    brandName: find([
      /^brand(\s*name)?$/i,
      /item\s*(name|desc|description)/i,
      /product(\s*(name|desc))?/i,
      /medicine(\s*name)?/i,
      /particulars/i,
      /description/i,
      /^item$/i,
    ]),
    genericName: find([
      /generic/i,
      /composition/i,
      /salt/i,
      /molecule/i,
      /formula/i,
      /content/i,
    ]),
    manufacturer: find([
      /manufacturer/i,
      /\bmfg\b/i,
      /company/i,
      /\bco\s*name\b/i,
      /pharma/i,
      /make/i,
    ]),
    stockStatus: find([/stock\s*status/i, /^status$/i, /availab/i]),
    quantity: find([
      /closing\s*(stock|qty)/i,
      /\bcl\s*qty\b/i,
      /\bbal(ance)?\s*qty\b/i,
      /stock\s*qty/i,
      /^qty$/i,
      /quantity/i,
      /^stock$/i,
      /units/i,
    ]),
    ptrPrice: find([
      /\bptr\b/i,
      /price\s*to\s*retailer/i,
      /\bp\s*rate\b/i,
      /purchase\s*rate/i,
      /trade\s*rate/i,
      /net\s*rate/i,
    ]),
    ptcPrice: find([
      /\bptc\b/i,
      /price\s*to\s*consumer/i,
      /\bmrp\b/i,
      /\bs\s*rate\b/i,
      /sale\s*(price|rate)/i,
      /consumer\s*price/i,
    ]),
  };
}

/**
 * Validates and transforms raw spreadsheet rows using the confirmed ColumnMapping.
 */
export function buildMappedPreview(
  rows: Record<string, unknown>[],
  mapping: ColumnMapping,
  isHospitalPharmacy: boolean
): StockUploadValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  if (!mapping.brandName) {
    errors.push('Brand Name / Item Name column must be mapped before publishing.');
    return {
      items: [],
      previewRows: [],
      totalRows: rows.length,
      validRows: 0,
      skippedRows: rows.length,
      inStockCount: 0,
      outOfStockCount: 0,
      missingPtrCount: 0,
      missingPtcCount: 0,
      warnings,
      errors,
    };
  }

  const items: ParsedMedicineDraft[] = [];
  let skippedRows = 0;
  let inStockCount = 0;
  let outOfStockCount = 0;
  let missingPtrCount = 0;
  let missingPtcCount = 0;

  for (const row of rows) {
    const brandName = sanitizeCell(row[mapping.brandName], 180);
    if (!brandName) {
      skippedRows += 1;
      continue;
    }

    const genericName = mapping.genericName ? sanitizeCell(row[mapping.genericName], 260) : '';
    const manufacturer = mapping.manufacturer ? sanitizeCell(row[mapping.manufacturer], 160) : '';
    const quantity = mapping.quantity ? parseQuantity(row[mapping.quantity]) : undefined;
    const rawStatus = mapping.stockStatus ? row[mapping.stockStatus] : undefined;
    const stockStatus = normalizeStockStatus(rawStatus, quantity);
    const ptrPrice = mapping.ptrPrice ? parseIndianPrice(row[mapping.ptrPrice]) : undefined;
    const ptcPrice = mapping.ptcPrice ? parseIndianPrice(row[mapping.ptcPrice]) : undefined;

    if (stockStatus === 'In Stock') inStockCount += 1;
    else outOfStockCount += 1;

    if (ptrPrice === undefined) missingPtrCount += 1;
    if (ptcPrice === undefined) missingPtcCount += 1;

    const draft: ParsedMedicineDraft = {
      brandName,
      genericName,
      manufacturer,
      stockStatus,
    };
    if (quantity !== undefined) draft.quantity = quantity;
    if (ptrPrice !== undefined) draft.ptrPrice = ptrPrice;
    if (ptcPrice !== undefined) draft.ptcPrice = ptcPrice;

    items.push(draft);
  }

  if (items.length === 0) {
    errors.push('No valid medicine rows were found after mapping. Check your selected Brand Name column.');
  }

  if (skippedRows > 0) {
    warnings.push(`${skippedRows} blank or invalid row(s) will be skipped during import.`);
  }

  if (!mapping.genericName) {
    warnings.push('Generic Composition column is unmapped. Patients and inspectors benefit from salt names.');
  }

  if (isHospitalPharmacy) {
    if (!mapping.ptrPrice) {
      warnings.push(
        'Hospital / In-Patient Mode is active, but PTR (Price to Retailer, ₹) is not mapped.'
      );
    } else if (missingPtrCount > 0) {
      warnings.push(
        `Hospital Mode Warning: ${missingPtrCount} of ${items.length} row(s) are missing PTR (₹) values.`
      );
    }

    if (!mapping.ptcPrice) {
      warnings.push(
        'Hospital / In-Patient Mode is active, but PTC (Price to Consumer, ₹) is not mapped.'
      );
    } else if (missingPtcCount > 0) {
      warnings.push(
        `Hospital Mode Warning: ${missingPtcCount} of ${items.length} row(s) are missing PTC (₹) values.`
      );
    }
  }

  return {
    items,
    previewRows: items.slice(0, 5),
    totalRows: rows.length,
    validRows: items.length,
    skippedRows,
    inStockCount,
    outOfStockCount,
    missingPtrCount,
    missingPtcCount,
    warnings,
    errors,
  };
}
