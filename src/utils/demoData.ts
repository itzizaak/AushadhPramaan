import type { ParsedMedicineDraft } from '../types/compliance';

export interface DemoPharmacySeed {
  slug: string;
  firmName: string;
  city: string;
  isHospitalPharmacy: boolean;
  isDemo: boolean;
  drugLicenceNos: string;
  licenceHolderName: string;
  licenceHolderAddress: string;
  premisesAddress: string;
  contactPhone: string;
  pharmacist: {
    fullName: string;
    registrationNumber: string;
    photoDataUrl: string;
    isActive: boolean;
  };
  medicines: ParsedMedicineDraft[];
}

export const DEMO_PHARMACIES: DemoPharmacySeed[] = [
  {
    slug: 'sharma-medical-varanasi',
    firmName: 'Sharma Medical & General Store (Demo)',
    city: 'Varanasi',
    isHospitalPharmacy: false,
    isDemo: true,
    drugLicenceNos: 'UP6520B001234 (Form 20) · UP6521B001235 (Form 21)',
    licenceHolderName: 'Rajesh Kumar Sharma',
    licenceHolderAddress: 'B-21/145, Kamachha Road, Bhelupur, Varanasi, UP 221010',
    premisesAddress: 'Shop No. 4, Ground Floor, Vishwanath Complex, Lanka, Varanasi, UP 221005',
    contactPhone: '+91 94150 00101',
    pharmacist: {
      fullName: 'Ankit Verma',
      registrationNumber: 'UPPC/2019/048219',
      photoDataUrl: '',
      isActive: true,
    },
    medicines: [
      { brandName: 'Dolo 650 Tablet', genericName: 'Paracetamol (650mg)', manufacturer: 'Micro Labs Ltd', stockStatus: 'In Stock', quantity: 140 },
      { brandName: 'Augmentin 625 Duo', genericName: 'Amoxycillin (500mg) + Clavulanic Acid (125mg)', manufacturer: 'GlaxoSmithKline', stockStatus: 'In Stock', quantity: 62 },
      { brandName: 'Pan-D Capsule PR', genericName: 'Pantoprazole (40mg) + Domperidone (30mg)', manufacturer: 'Alkem Laboratories', stockStatus: 'In Stock', quantity: 85 },
      { brandName: 'Azithral 500 Tablet', genericName: 'Azithromycin (500mg)', manufacturer: 'Alembic Pharmaceuticals', stockStatus: 'In Stock', quantity: 48 },
      { brandName: 'Montair-LC Tablet', genericName: 'Montelukast (10mg) + Levocetirizine (5mg)', manufacturer: 'Cipla Ltd', stockStatus: 'In Stock', quantity: 55 },
      { brandName: 'Telma 40 Tablet', genericName: 'Telmisartan (40mg)', manufacturer: 'Glenmark Pharmaceuticals', stockStatus: 'In Stock', quantity: 90 },
      { brandName: 'Glycomet-GP 1 Tablet', genericName: 'Glimepiride (1mg) + Metformin (500mg)', manufacturer: 'USV Pvt Ltd', stockStatus: 'In Stock', quantity: 72 },
      { brandName: 'Thyronorm 50mcg Tablet', genericName: 'Levothyroxine (50mcg)', manufacturer: 'Abbott Healthcare', stockStatus: 'In Stock', quantity: 44 },
      { brandName: 'Ecosprin 75 Tablet', genericName: 'Aspirin (75mg)', manufacturer: 'USV Pvt Ltd', stockStatus: 'In Stock', quantity: 110 },
      { brandName: 'Shelcal 500 Tablet', genericName: 'Calcium (500mg) + Vitamin D3 (250IU)', manufacturer: 'Torrent Pharmaceuticals', stockStatus: 'In Stock', quantity: 66 },
      { brandName: 'Allegra 120mg Tablet', genericName: 'Fexofenadine (120mg)', manufacturer: 'Sanofi India', stockStatus: 'Out of Stock', quantity: 0 },
      { brandName: 'Combiflam Tablet', genericName: 'Ibuprofen (400mg) + Paracetamol (325mg)', manufacturer: 'Sanofi India', stockStatus: 'In Stock', quantity: 130 },
      { brandName: 'Electral Powder 21.8g', genericName: 'Oral Rehydration Salts (ORS)', manufacturer: 'FDC Ltd', stockStatus: 'In Stock', quantity: 95 },
      { brandName: 'Becosules Capsules', genericName: 'Vitamin B-Complex + Vitamin C', manufacturer: 'Pfizer Ltd', stockStatus: 'In Stock', quantity: 80 },
      { brandName: 'Cetrizine 10mg (Okacet)', genericName: 'Cetirizine (10mg)', manufacturer: 'Cipla Ltd', stockStatus: 'Out of Stock', quantity: 0 },
    ],
  },
  {
    slug: 'lifeline-hospital-pharmacy-lucknow',
    firmName: 'Lifeline Hospital In-Patient Pharmacy (Demo)',
    city: 'Lucknow',
    isHospitalPharmacy: true,
    isDemo: true,
    drugLicenceNos: 'UP3220B008841 (Form 20) · UP3221B008842 (Form 21)',
    licenceHolderName: 'Dr. Meenakshi Tiwari',
    licenceHolderAddress: '3/44, Viram Khand, Gomti Nagar, Lucknow, UP 226010',
    premisesAddress: 'Ground Floor, Wing B, Lifeline Multispeciality Hospital, Vibhuti Khand, Lucknow, UP 226010',
    contactPhone: '+91 522 401 0099',
    pharmacist: {
      fullName: 'Pradeep Narayan Mishra',
      registrationNumber: 'UPPC/2016/032741',
      photoDataUrl: '',
      isActive: true,
    },
    medicines: [
      { brandName: 'Monocef 1g Injection', genericName: 'Ceftriaxone (1g)', manufacturer: 'Aristo Pharmaceuticals', stockStatus: 'In Stock', quantity: 220, ptrPrice: 44.10, ptcPrice: 67.45 },
      { brandName: 'Pantocid IV 40mg Injection', genericName: 'Pantoprazole (40mg)', manufacturer: 'Sun Pharma', stockStatus: 'In Stock', quantity: 185, ptrPrice: 36.20, ptcPrice: 54.00 },
      { brandName: 'Meronem 1g Injection', genericName: 'Meropenem (1g)', manufacturer: 'Pfizer Ltd', stockStatus: 'In Stock', quantity: 42, ptrPrice: 1280.00, ptcPrice: 1945.50 },
      { brandName: 'Piperacillin + Tazobactam 4.5g', genericName: 'Piperacillin (4g) + Tazobactam (0.5g)', manufacturer: 'Cipla Ltd', stockStatus: 'In Stock', quantity: 96, ptrPrice: 185.00, ptcPrice: 298.00 },
      { brandName: 'Clexane 40mg Pre-filled Syringe', genericName: 'Enoxaparin (40mg)', manufacturer: 'Sanofi India', stockStatus: 'In Stock', quantity: 64, ptrPrice: 312.50, ptcPrice: 428.00 },
      { brandName: 'Emeset 4mg Injection', genericName: 'Ondansetron (4mg/2ml)', manufacturer: 'Cipla Ltd', stockStatus: 'In Stock', quantity: 310, ptrPrice: 9.80, ptcPrice: 15.20 },
      { brandName: 'Human Actrapid 40IU/ml Vial', genericName: 'Regular Human Insulin', manufacturer: 'Novo Nordisk', stockStatus: 'In Stock', quantity: 38, ptrPrice: 138.40, ptcPrice: 176.80 },
      { brandName: 'Alburel 20% 100ml', genericName: 'Human Albumin (20% w/v)', manufacturer: 'Reliance Life Sciences', stockStatus: 'In Stock', quantity: 14, ptrPrice: 4120.00, ptcPrice: 5490.00 },
      { brandName: 'Dexona 4mg/ml Injection', genericName: 'Dexamethasone (4mg)', manufacturer: 'Zydus Cadila', stockStatus: 'In Stock', quantity: 260, ptrPrice: 8.40, ptcPrice: 12.60 },
      { brandName: 'NS 500ml IV Infusion', genericName: 'Sodium Chloride (0.9% w/v)', manufacturer: 'Baxter India', stockStatus: 'In Stock', quantity: 480, ptrPrice: 22.00, ptcPrice: 34.50 },
      { brandName: 'RL 500ml IV Infusion', genericName: 'Ringer Lactate Solution', manufacturer: 'Otsuka Pharma', stockStatus: 'In Stock', quantity: 340, ptrPrice: 28.50, ptcPrice: 45.00 },
      { brandName: 'Amikacin 500mg Injection', genericName: 'Amikacin Sulphate (500mg)', manufacturer: 'Neon Laboratories', stockStatus: 'In Stock', quantity: 115, ptrPrice: 52.00, ptcPrice: 82.50 },
      { brandName: 'Lovenox 60mg Syringe', genericName: 'Enoxaparin (60mg)', manufacturer: 'Sanofi India', stockStatus: 'Out of Stock', quantity: 0, ptrPrice: 445.00, ptcPrice: 598.00 },
      { brandName: 'Dynapar AQ 75mg Injection', genericName: 'Diclofenac Sodium (75mg/1ml)', manufacturer: 'Troikaa Pharmaceuticals', stockStatus: 'In Stock', quantity: 190, ptrPrice: 17.50, ptcPrice: 28.90 },
      { brandName: 'Midazolam 1mg/ml Vial', genericName: 'Midazolam (5mg/5ml)', manufacturer: 'Neon Laboratories', stockStatus: 'Out of Stock', quantity: 0, ptrPrice: 68.00, ptcPrice: 99.00 },
    ],
  },
];

export function generateSampleCsv(isHospitalPharmacy: boolean): string {
  const headers = isHospitalPharmacy
    ? ['Brand Name', 'Generic Composition', 'Manufacturer', 'Stock Status', 'Qty', 'PTR', 'PTC']
    : ['Item Name', 'Composition / Salt', 'Company', 'Cl.Qty', 'Status'];

  const rows = isHospitalPharmacy
    ? [
        ['Monocef 1g Injection', 'Ceftriaxone (1g)', 'Aristo Pharmaceuticals', 'In Stock', '120', '44.10', '67.45'],
        ['Pantocid IV 40mg', 'Pantoprazole (40mg)', 'Sun Pharma', 'In Stock', '85', '36.20', '54.00'],
        ['Clexane 40mg PFS', 'Enoxaparin (40mg)', 'Sanofi India', 'Out of Stock', '0', '312.50', '428.00'],
        ['Emeset 4mg Inj', 'Ondansetron (4mg/2ml)', 'Cipla Ltd', 'In Stock', '200', '9.80', '15.20'],
        ['RL 500ml IV', 'Ringer Lactate', 'Otsuka Pharma', 'In Stock', '150', '28.50', '45.00'],
      ]
    : [
        ['Dolo 650 Tablet', 'Paracetamol (650mg)', 'Micro Labs Ltd', '120', 'In Stock'],
        ['Pan-D Capsule', 'Pantoprazole + Domperidone', 'Alkem Labs', '60', 'In Stock'],
        ['Augmentin 625 Duo', 'Amoxycillin + Clavulanic Acid', 'GSK Pharma', '45', 'In Stock'],
        ['Allegra 120mg', 'Fexofenadine (120mg)', 'Sanofi India', '0', 'Out of Stock'],
        ['Telma 40 Tablet', 'Telmisartan (40mg)', 'Glenmark Pharma', '90', 'In Stock'],
      ];

  const escape = (cell: string) => (/[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
}
