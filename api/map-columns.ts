import { GoogleGenAI } from '@google/genai';

const VALID_HEADER_FIELDS = [
  'brandName',
  'genericName',
  'manufacturer',
  'stockStatus',
  'quantity',
  'ptrPrice',
  'ptcPrice',
] as const;

type MappedField = (typeof VALID_HEADER_FIELDS)[number];

const MAX_HEADERS = 60;
const MAX_SAMPLE_ROWS = 5;
const MAX_CELL_LEN = 120;

function sanitizeInputString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  if (!body || typeof body !== 'object') {
    return Response.json(
      { error: 'Request body must be a JSON object.' },
      { status: 400 }
    );
  }

  const payload = body as {
    headers?: unknown;
    sampleRows?: unknown;
    isHospitalPharmacy?: unknown;
  };

  if (!Array.isArray(payload.headers) || payload.headers.length === 0) {
    return Response.json(
      { error: 'Headers array is required and cannot be empty.' },
      { status: 400 }
    );
  }

  const headers = payload.headers
    .slice(0, MAX_HEADERS)
    .map((h) => sanitizeInputString(String(h ?? ''), MAX_CELL_LEN))
    .filter((h) => h.length > 0);

  if (headers.length === 0) {
    return Response.json(
      { error: 'No valid column headers provided.' },
      { status: 400 }
    );
  }

  if (
    payload.sampleRows !== undefined &&
    !Array.isArray(payload.sampleRows)
  ) {
    return Response.json(
      { error: 'sampleRows must be an array when provided.' },
      { status: 400 }
    );
  }

  const isHospitalPharmacy = payload.isHospitalPharmacy === true;
  const headerSet = new Set(headers);

  const sampleRows: Record<string, string>[] = Array.isArray(payload.sampleRows)
    ? payload.sampleRows.slice(0, MAX_SAMPLE_ROWS).map((row) => {
        const cleanRow: Record<string, string> = {};
        if (row && typeof row === 'object') {
          for (const h of headers) {
            const rawVal = (row as Record<string, unknown>)[h];
            cleanRow[h] = sanitizeInputString(
              rawVal === null || rawVal === undefined ? '' : String(rawVal),
              MAX_CELL_LEN
            );
          }
        }
        return cleanRow;
      })
    : [];

  let ai: GoogleGenAI;
  try {
    ai = getGeminiClient();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Server configuration error.';
    console.error('AI mapping config error:', message);
    return Response.json(
      {
        error: 'GEMINI_API_KEY is not configured on the server. Please use manual column mapping.',
      },
      { status: 500 }
    );
  }

  try {
    const prompt = [
      'You are a pharmacy inventory spreadsheet header mapper for Indian pharmacy billing software (Marg ERP, Vyapar, Tally).',
      'Given the CSV/Excel column headers and up to 5 sample rows below, map each target field to the single BEST matching EXACT header string from the provided headers list.',
      `Hospital / In-Patient Mode Active: ${isHospitalPharmacy ? 'YES (PTR and PTC pricing columns are mandatory)' : 'NO (Retail standard ledger)'}.`,
      'Target fields:',
      '- brandName: commercial medicine/product/item name (e.g., Item Name, Item_Desc, Product, Description, Medicine, Brand, Particulars)',
      '- genericName: salt/chemical composition/molecule/formula (e.g., Composition, Salt_Composition, Salt, Generic, Content, Formula)',
      '- manufacturer: pharma company/brand maker/mfg (e.g., Company, Co_Name, Mfg, Manufacturer, Co. Name, Brand Co)',
      '- stockStatus: availability indicator if a dedicated status column exists (e.g., Status, Availability, In Stock)',
      '- quantity: closing stock quantity/balance/qty (e.g., Qty, Closing Stock, Bal Qty, Stock Qty, Cl.Qty, Cl_Qty, Units)',
      '- ptrPrice: Price to Retailer / wholesale purchase rate / PTR (e.g., PTR, Rate, P.Rate, P_Rate, Purchase Rate, Trade Rate)',
      '- ptcPrice: Price to Consumer / MRP / sale rate / PTC (e.g., PTC, MRP, MRP_Rate, S.Rate, Sale Price, Consumer Price, Max Retail)',
      'Rules:',
      '1. Return ONLY exact header strings present in the headers list, or "" (empty string) if no header matches.',
      '2. Never invent headers, prices, quantities, or medicine values.',
      '3. If a column is MRP and another is Sale Rate, prefer MRP or PTC for ptcPrice.',
      '4. Provide a brief notes array explaining any ambiguities or missing fields (especially PTR/PTC when Hospital Mode is active).',
      '',
      `Headers: ${JSON.stringify(headers)}`,
      `Sample Rows: ${JSON.stringify(sampleRows)}`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You map pharmacy ERP column headers to standardized field names. Return strict JSON matching the schema. Never invent data or headers not present in the input.',
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            brandName: { type: 'string' },
            genericName: { type: 'string' },
            manufacturer: { type: 'string' },
            stockStatus: { type: 'string' },
            quantity: { type: 'string' },
            ptrPrice: { type: 'string' },
            ptcPrice: { type: 'string' },
            notes: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: [
            'brandName',
            'genericName',
            'manufacturer',
            'stockStatus',
            'quantity',
            'ptrPrice',
            'ptcPrice',
            'notes',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return Response.json(
        { error: 'AI service returned an empty mapping response. Please map columns manually.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    const mapping: Record<MappedField, string> = {
      brandName: '',
      genericName: '',
      manufacturer: '',
      stockStatus: '',
      quantity: '',
      ptrPrice: '',
      ptcPrice: '',
    };

    // Strictly verify every returned header actually exists in input headers
    for (const field of VALID_HEADER_FIELDS) {
      const candidate = sanitizeInputString(parsed[field], MAX_CELL_LEN);
      mapping[field] = headerSet.has(candidate) ? candidate : '';
    }

    const notes = Array.isArray(parsed.notes)
      ? parsed.notes
          .slice(0, 6)
          .map((n) => sanitizeInputString(String(n ?? ''), 240))
          .filter(Boolean)
      : [];

    if (isHospitalPharmacy) {
      if (!mapping.ptrPrice) {
        notes.push('Hospital Mode: PTR (Price to Retailer) column was not detected. Assign manually if present.');
      }
      if (!mapping.ptcPrice) {
        notes.push('Hospital Mode: PTC (Price to Consumer / MRP) column was not detected. Assign manually if present.');
      }
    }

    return Response.json({
      mapping,
      notes,
      model: 'gemini-helium',
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to complete AI column mapping.';
    console.error('AI mapping error:', message);
    return Response.json(
      {
        error: 'AI column mapping failed. Please verify or assign columns manually.',
      },
      { status: 500 }
    );
  }
}
