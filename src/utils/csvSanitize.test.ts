import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeCell,
  parseIndianPrice,
  parseQuantity,
  normalizeStockStatus,
  generateSlug,
  getComplianceHealth,
  autoDetectColumnMapping,
  buildMappedPreview,
  escapeCsvExportCell,
} from './csvSanitize';

test('sanitizeCell strips XSS tags and formula injection prefixes', () => {
  assert.equal(sanitizeCell('=CMD("calc")'), 'CMD("calc")');
  assert.equal(sanitizeCell('+SUM(A1:A2)'), 'SUM(A1:A2)');
  assert.equal(sanitizeCell('@alert(1)'), 'alert(1)');
  assert.equal(sanitizeCell('<script>alert(1)</script>Dolo 650'), 'Dolo 650');
  assert.equal(sanitizeCell('javascript:alert(1) Crocin'), 'alert(1) Crocin');
  assert.equal(sanitizeCell('  Crocin   Advance  '), 'Crocin Advance');
});

test('escapeCsvExportCell neutralizes spreadsheet formula cells', () => {
  assert.equal(escapeCsvExportCell('=1+1'), "'=1+1");
  assert.equal(escapeCsvExportCell('Normal, Item'), '"Normal, Item"');
});

test('parseIndianPrice handles currency symbols and commas', () => {
  assert.equal(parseIndianPrice('₹1,250.50'), 1250.5);
  assert.equal(parseIndianPrice('Rs. 45'), 45);
  assert.equal(parseIndianPrice(''), undefined);
  assert.equal(parseIndianPrice('N/A'), undefined);
  assert.equal(parseIndianPrice('=SUM(1,2)'), undefined);
  assert.equal(parseIndianPrice('@100'), undefined);
  assert.equal(parseIndianPrice(92.456), 92.46);
});

test('parseQuantity handles empty, zero, and numeric strings', () => {
  assert.equal(parseQuantity('120'), 120);
  assert.equal(parseQuantity('0'), 0);
  assert.equal(parseQuantity('-5'), 0);
  assert.equal(parseQuantity(''), undefined);
});

test('normalizeStockStatus respects status column and quantity fallback', () => {
  assert.equal(normalizeStockStatus('Out of Stock', 25), 'Out of Stock');
  assert.equal(normalizeStockStatus('Available', 0), 'In Stock');
  assert.equal(normalizeStockStatus('', 0), 'Out of Stock');
  assert.equal(normalizeStockStatus('', 12), 'In Stock');
  assert.equal(normalizeStockStatus('', undefined), 'In Stock');
});

test('generateSlug produces compliant lowercase alphanumeric slugs', () => {
  assert.equal(
    generateSlug('Sharma Medical & General Store', 'Varanasi'),
    'sharma-medical-general-store-varanasi'
  );
  assert.equal(
    generateSlug('Lifeline Hospital Pharmacy!', 'Lucknow'),
    'lifeline-hospital-pharmacy-lucknow'
  );
});

test('getComplianceHealth flags compliant, due soon, overdue (>7d), and never', () => {
  const now = Date.parse('2026-12-30T00:00:00Z');
  assert.equal(getComplianceHealth(null, now).state, 'never');
  assert.equal(getComplianceHealth(now - 2 * 86400000, now).state, 'compliant');
  assert.equal(getComplianceHealth(now - 6 * 86400000, now).state, 'due');
  assert.equal(getComplianceHealth(now - 9 * 86400000, now).state, 'overdue');
});

test('autoDetectColumnMapping detects Marg ERP style headers', () => {
  const headers = ['Item Name', 'Composition / Salt', 'Company', 'Cl.Qty', 'P.Rate', 'MRP'];
  const mapping = autoDetectColumnMapping(headers);
  assert.equal(mapping.brandName, 'Item Name');
  assert.equal(mapping.genericName, 'Composition / Salt');
  assert.equal(mapping.manufacturer, 'Company');
  assert.equal(mapping.quantity, 'Cl.Qty');
  assert.equal(mapping.ptrPrice, 'P.Rate');
  assert.equal(mapping.ptcPrice, 'MRP');
});

test('autoDetectColumnMapping detects underscore-delimited messy ERP headers', () => {
  const headers = ['Item_Desc', 'Salt_Composition', 'Co_Name', 'Cl_Qty', 'P_Rate', 'MRP_Rate'];
  const mapping = autoDetectColumnMapping(headers);
  assert.equal(mapping.brandName, 'Item_Desc');
  assert.equal(mapping.genericName, 'Salt_Composition');
  assert.equal(mapping.manufacturer, 'Co_Name');
  assert.equal(mapping.quantity, 'Cl_Qty');
  assert.equal(mapping.ptrPrice, 'P_Rate');
  assert.equal(mapping.ptcPrice, 'MRP_Rate');
});

test('buildMappedPreview flags missing PTR/PTC warnings when Hospital Mode is active', () => {
  const rows = [
    { Item: 'Dolo 650', Salt: 'Paracetamol 650mg', Co: 'Micro Labs', Qty: '40', PTR: '22.50', PTC: '' },
    { Item: '=BadRow', Salt: 'Ibuprofen', Co: 'Cipla', Qty: '0', PTR: '', PTC: '35.00' },
  ];
  const mapping = {
    brandName: 'Item',
    genericName: 'Salt',
    manufacturer: 'Co',
    stockStatus: '',
    quantity: 'Qty',
    ptrPrice: 'PTR',
    ptcPrice: 'PTC',
  };
  const result = buildMappedPreview(rows, mapping, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.validRows, 2);
  assert.equal(result.inStockCount, 1);
  assert.equal(result.outOfStockCount, 1);
  assert.equal(result.items[1].brandName, 'BadRow');
  assert.equal(result.missingPtrCount, 1);
  assert.equal(result.missingPtcCount, 1);
  assert.ok(result.warnings.some((w) => w.includes('PTR')));
  assert.ok(result.warnings.some((w) => w.includes('PTC')));
});
