import type { PortalLanguage } from '../types/compliance';

export interface PortalDictionary {
  retailBadge: string;
  hospitalBadge: string;
  demoNotice: string;
  lastStockUpdated: string;
  notYetUploaded: string;
  sectionCredentials: string;
  cardLicenceTitle: string;
  firmName: string;
  drugLicenceNos: string;
  licenceHolderName: string;
  licenceHolderAddress: string;
  premisesAddress: string;
  contactPhone: string;
  cardPharmacistTitle: string;
  pharmacistName: string;
  registrationNumber: string;
  verifiedActive: string;
  pharmacistNotListed: string;
  noPhoto: string;
  sectionStockTitle: string;
  skuSummary: (shown: number, total: number) => string;
  searchPlaceholder: string;
  filterAll: string;
  filterInStock: string;
  filterOutOfStock: string;
  colBrand: string;
  colGeneric: string;
  colManufacturer: string;
  colAvailability: string;
  colQty: string;
  colPtr: string;
  colPtc: string;
  inStock: string;
  outOfStock: string;
  noMatchingMedicines: string;
  noStockPublished: string;
  pageLabel: (page: number, totalPages: number) => string;
  prev: string;
  next: string;
  regulatoryFooter: string;
  poweredBy: string;
  adminLoginLink: string;
  backToRegistry: string;
  notFoundTitle: string;
  notFoundDesc: string;
  suspendedTitle: string;
  suspendedDesc: string;
  loadingLabel: string;
  statusLabel: string;
  compliantBadge: string;
  updateDue: (days: number) => string;
  updateOverdue: (days: number) => string;
  hospitalPricingActive: string;
  loadErrorTitle: string;
  identifierLabel: string;
  filterGroupLabel: string;
  langSwitcherLabel: string;
}

export const PORTAL_STRINGS: Record<PortalLanguage, PortalDictionary> = {
  en: {
    retailBadge: 'RETAIL PHARMACY',
    hospitalBadge: 'HOSPITAL / IN-PATIENT PHARMACY',
    demoNotice: 'Demo Registry Entry — Illustrative licence and stock data only',
    lastStockUpdated: 'Last Stock Updated',
    notYetUploaded: 'Pending Initial Upload',
    sectionCredentials: 'Official Regulatory Credentials',
    cardLicenceTitle: 'Drug Licence & Licensed Premises',
    firmName: 'Registered Firm Name',
    drugLicenceNos: 'Drug Licence No.(s) (Form 20 / 21)',
    licenceHolderName: 'Licence Holder Full Name',
    licenceHolderAddress: 'Licence Holder Address',
    premisesAddress: 'Licensed Premises Address',
    contactPhone: 'Contact Phone',
    cardPharmacistTitle: 'Appointed Registered Pharmacist',
    pharmacistName: 'Full Name',
    registrationNumber: 'State Pharmacy Council Reg. No. (UPPC)',
    verifiedActive: 'Verified Active',
    pharmacistNotListed: 'Pharmacist details have not been published yet.',
    noPhoto: 'No Portrait',
    sectionStockTitle: 'Weekly Medicine Stock Ledger',
    skuSummary: (shown, total) => `Showing ${shown} of ${total} listed medicines`,
    searchPlaceholder: 'Search by Brand Name, Generic Composition, or Manufacturer...',
    filterAll: 'All Stock',
    filterInStock: 'In Stock',
    filterOutOfStock: 'Out of Stock',
    colBrand: 'Brand Name',
    colGeneric: 'Generic Composition',
    colManufacturer: 'Manufacturer',
    colAvailability: 'Availability',
    colQty: 'Qty',
    colPtr: 'PTR (₹)',
    colPtc: 'PTC (₹)',
    inStock: 'In Stock',
    outOfStock: 'Out of Stock',
    noMatchingMedicines: 'No medicines match your current search or filter.',
    noStockPublished: 'No medicine stock ledger has been published by this pharmacy yet.',
    pageLabel: (page, totalPages) => `Page ${page} of ${totalPages}`,
    prev: 'Previous',
    next: 'Next',
    regulatoryFooter:
      'Official Public Disclosure Portal maintained in compliance with UP FSDA guidelines (Circular FSDA/OC/2026-27/3208). Informational transparency portal only — online sale or home delivery of medicines is not offered.',
    poweredBy: 'Verified compliance infrastructure by AushadhPraman (औषध प्रमाण)',
    adminLoginLink: 'Pharmacy Admin Login',
    backToRegistry: 'Return to Registry Lookup',
    notFoundTitle: 'Pharmacy Record Not Found',
    notFoundDesc:
      'No registered UP FSDA compliance portal exists for this URL identifier. Please verify the pharmacy slug or re-scan the counter QR code.',
    suspendedTitle: 'Disclosure Portal Suspended',
    suspendedDesc:
      'This pharmacy disclosure portal is temporarily suspended by the registry administrator pending licence or compliance verification.',
    loadingLabel: 'Loading official pharmacy disclosure...',
    statusLabel: 'Status',
    compliantBadge: 'Compliant (<7 Days)',
    updateDue: (days) => `Update Due (${days}d)`,
    updateOverdue: (days) => `${days}d — Update Overdue`,
    hospitalPricingActive: 'PTR & PTC Pricing Disclosure Active',
    loadErrorTitle: 'Unable to Load Disclosure',
    identifierLabel: 'Identifier',
    filterGroupLabel: 'Filter stock status',
    langSwitcherLabel: 'Language switcher',
  },
  hi: {
    retailBadge: 'खुदरा फार्मेसी (RETAIL)',
    hospitalBadge: 'अस्पताल / इन-पेशेंट फार्मेसी',
    demoNotice: 'डेमो प्रविष्टि — केवल प्रदर्शन हेतु लाइसेंस एवं स्टॉक विवरण',
    lastStockUpdated: 'अंतिम स्टॉक अद्यतन',
    notYetUploaded: 'प्रारंभिक अपलोड लंबित',
    sectionCredentials: 'आधिकारिक विनियामक प्रमाण पत्र',
    cardLicenceTitle: 'दवा लाइसेंस एवं पंजीकृत परिसर विवरण',
    firmName: 'पंजीकृत फर्म का नाम',
    drugLicenceNos: 'दवा लाइसेंस संख्या (फॉर्म 20 / 21)',
    licenceHolderName: 'लाइसेंस धारक का पूरा नाम',
    licenceHolderAddress: 'लाइसेंस धारक का पता',
    premisesAddress: 'लाइसेंस प्राप्त परिसर का पता',
    contactPhone: 'संपर्क दूरभाष',
    cardPharmacistTitle: 'नियुक्त पंजीकृत फार्मासिस्ट',
    pharmacistName: 'पूरा नाम',
    registrationNumber: 'राज्य फार्मेसी परिषद पंजीयन सं. (UPPC)',
    verifiedActive: 'सत्यापित एवं सक्रिय',
    pharmacistNotListed: 'फार्मासिस्ट का विवरण अभी प्रकाशित नहीं किया गया है।',
    noPhoto: 'फोटो उपलब्ध नहीं',
    sectionStockTitle: 'साप्ताहिक औषधि स्टॉक रजिस्टर',
    skuSummary: (shown, total) => `कुल ${total} में से ${shown} औषधियाँ प्रदर्शित`,
    searchPlaceholder: 'ब्रांड नाम, जेनेरिक संयोजन या निर्माता से खोजें...',
    filterAll: 'सभी स्टॉक',
    filterInStock: 'उपलब्ध',
    filterOutOfStock: 'स्टॉक समाप्त',
    colBrand: 'ब्रांड नाम',
    colGeneric: 'जेनेरिक संयोजन',
    colManufacturer: 'निर्माता कंपनी',
    colAvailability: 'उपलब्धता',
    colQty: 'मात्रा',
    colPtr: 'पीटीआर / PTR (₹)',
    colPtc: 'पीटीसी / PTC (₹)',
    inStock: 'उपलब्ध',
    outOfStock: 'स्टॉक समाप्त',
    noMatchingMedicines: 'आपकी खोज या फ़िल्टर के अनुसार कोई दवा नहीं मिली।',
    noStockPublished: 'इस फार्मेसी द्वारा अभी तक स्टॉक सूची प्रकाशित नहीं की गई है।',
    pageLabel: (page, totalPages) => `पृष्ठ ${page} / ${totalPages}`,
    prev: 'पिछला',
    next: 'अगला',
    regulatoryFooter:
      'यह आधिकारिक सार्वजनिक प्रकटीकरण पोर्टल यूपी एफएसडीए दिशानिर्देशों (परिपत्र FSDA/OC/2026-27/3208) के अनुपालन में संचालित है। यह केवल सूचनात्मक पारदर्शिता पोर्टल है — दवाओं की ऑनलाइन बिक्री या होम डिलीवरी उपलब्ध नहीं है।',
    poweredBy: 'सत्यापित अनुपालन अवसंरचना: औषध प्रमाण (AushadhPraman)',
    adminLoginLink: 'फार्मेसी एडमिन लॉगिन',
    backToRegistry: 'पंजीकरण खोज पर वापस जाएं',
    notFoundTitle: 'फार्मेसी रिकॉर्ड उपलब्ध नहीं',
    notFoundDesc:
      'इस यूआरएल पहचानकर्ता के लिए कोई पंजीकृत यूपी एफएसडीए प्रकटीकरण पोर्टल मौजूद नहीं है। कृपया स्लग की जांच करें या काउंटर क्यूआर कोड पुनः स्कैन करें।',
    suspendedTitle: 'प्रकटीकरण पोर्टल निलंबित',
    suspendedDesc:
      'लाइसेंस अथवा अनुपालन सत्यापन लंबित रहने के कारण यह फार्मेसी प्रकटीकरण पोर्टल अस्थायी रूप से निलंबित है।',
    loadingLabel: 'आधिकारिक फार्मेसी विवरण लोड हो रहा है...',
    statusLabel: 'स्थिति',
    compliantBadge: 'अनुपालन (<7 दिन)',
    updateDue: (days) => `अद्यतन शेष (${days} दिन)`,
    updateOverdue: (days) => `${days} दिन — अद्यतन लंबित`,
    hospitalPricingActive: 'पीटीआर (PTR) एवं पीटीसी (PTC) मूल्य प्रकटीकरण सक्रिय',
    loadErrorTitle: 'प्रकटीकरण विवरण लोड नहीं हो सका',
    identifierLabel: 'पहचानकर्ता',
    filterGroupLabel: 'स्टॉक स्थिति फ़िल्टर',
    langSwitcherLabel: 'भाषा बदलें',
  },
};
