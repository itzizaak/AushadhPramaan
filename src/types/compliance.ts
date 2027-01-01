export type PharmacyStatus = 'active' | 'suspended';
export type StockStatus = 'In Stock' | 'Out of Stock';
export type PortalLanguage = 'en' | 'hi';

export interface FirestoreTimestampLike {
  toDate?: () => Date;
  seconds?: number;
  nanoseconds?: number;
}

export interface PharmacyProfile {
  slug: string;
  firmName: string;
  city: string;
  isHospitalPharmacy: boolean;
  isDemo?: boolean;
  drugLicenceNos: string;
  licenceHolderName: string;
  licenceHolderAddress: string;
  premisesAddress: string;
  contactPhone: string;
  status: PharmacyStatus;
  lastStockUpdate?: FirestoreTimestampLike | null;
  skuCount: number;
  createdAt?: FirestoreTimestampLike | null;
  updatedAt?: FirestoreTimestampLike | null;
}

export interface PharmacyAccess {
  adminEmails: string[];
  updatedAt?: FirestoreTimestampLike | null;
}

export interface Pharmacist {
  id: string;
  fullName: string;
  registrationNumber: string;
  photoDataUrl?: string;
  isActive: boolean;
  updatedAt?: FirestoreTimestampLike | null;
}

export interface MedicineItem {
  id: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  stockStatus: StockStatus;
  quantity?: number;
  ptrPrice?: number;
  ptcPrice?: number;
  updatedAt?: FirestoreTimestampLike | null;
}

export interface StockUploadLog {
  id: string;
  filename: string;
  uploadedBy: string;
  skuCount: number;
  inStockCount: number;
  outOfStockCount: number;
  aiAssisted: boolean;
  uploadedAt?: FirestoreTimestampLike | null;
}

export interface SupplierLog {
  id: string;
  supplierName: string;
  agencyName: string;
  mobileNumber: string;
  aadhaarLast4: string;
  idVerified: boolean;
  deliveryDate: string;
  notes?: string;
  loggedBy: string;
  updatedAt?: FirestoreTimestampLike | null;
}

export interface StoreBranchRef {
  slug: string;
  firmName: string;
}

export interface UserStoreMap {
  email: string;
  stores: StoreBranchRef[];
  updatedAt?: FirestoreTimestampLike | null;
}

export interface ColumnMapping {
  brandName: string;
  genericName: string;
  manufacturer: string;
  stockStatus: string;
  quantity: string;
  ptrPrice: string;
  ptcPrice: string;
}

export interface ParsedMedicineDraft {
  brandName: string;
  genericName: string;
  manufacturer: string;
  stockStatus: StockStatus;
  quantity?: number;
  ptrPrice?: number;
  ptcPrice?: number;
}

export interface StockUploadValidationResult {
  items: ParsedMedicineDraft[];
  previewRows: ParsedMedicineDraft[];
  totalRows: number;
  validRows: number;
  skippedRows: number;
  inStockCount: number;
  outOfStockCount: number;
  missingPtrCount: number;
  missingPtcCount: number;
  warnings: string[];
  errors: string[];
}
