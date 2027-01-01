import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { FIRESTORE_BATCH_LIMIT } from '../config/platform';
import type {
  MedicineItem,
  ParsedMedicineDraft,
  Pharmacist,
  PharmacyAccess,
  PharmacyProfile,
  PharmacyStatus,
  StockUploadLog,
  StoreBranchRef,
  SupplierLog,
  UserStoreMap,
} from '../types/compliance';
import { DEMO_PHARMACIES } from '../utils/demoData';
import { isValidEmailFormat, isValidSlugFormat, normalizeEmail, sanitizeCell } from '../utils/csvSanitize';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function getPharmacyBySlug(slug: string): Promise<PharmacyProfile | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!isValidSlugFormat(cleanSlug)) return null;
  const path = `pharmacies/${cleanSlug}`;
  try {
    const snap = await getDoc(doc(db, 'pharmacies', cleanSlug));
    if (!snap.exists()) return null;
    return snap.data() as PharmacyProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function listAllPharmacies(): Promise<PharmacyProfile[]> {
  const path = 'pharmacies';
  try {
    const q = query(collection(db, 'pharmacies'), orderBy('firmName', 'asc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PharmacyProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getPrimaryPharmacist(slug: string): Promise<Pharmacist | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!isValidSlugFormat(cleanSlug)) return null;
  const path = `pharmacies/${cleanSlug}/pharmacists`;
  try {
    const q = query(collection(db, 'pharmacies', cleanSlug, 'pharmacists'), limit(5));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Pharmacist, 'id'>) }));
    return docs.find((p) => p.isActive) ?? docs[0];
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listMedicineStock(slug: string, maxRows = 3000): Promise<MedicineItem[]> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!isValidSlugFormat(cleanSlug)) return [];
  const path = `pharmacies/${cleanSlug}/medicine_stock`;
  try {
    const q = query(
      collection(db, 'pharmacies', cleanSlug, 'medicine_stock'),
      orderBy('brandName', 'asc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<MedicineItem, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getPharmacyAccess(slug: string): Promise<PharmacyAccess | null> {
  const cleanSlug = slug.trim().toLowerCase();
  const path = `pharmacies/${cleanSlug}/private/access`;
  try {
    const snap = await getDoc(doc(db, 'pharmacies', cleanSlug, 'private', 'access'));
    if (!snap.exists()) return null;
    return snap.data() as PharmacyAccess;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function getUserStoreMap(email: string): Promise<UserStoreMap | null> {
  const emailKey = normalizeEmail(email);
  if (!isValidEmailFormat(emailKey)) return null;
  const path = `user_store_map/${emailKey}`;
  try {
    const snap = await getDoc(doc(db, 'user_store_map', emailKey));
    if (!snap.exists()) return null;
    return snap.data() as UserStoreMap;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export interface OnboardPharmacyInput {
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
  adminEmails: string[];
}

export async function onboardNewPharmacy(input: OnboardPharmacyInput): Promise<PharmacyProfile> {
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSlugFormat(slug)) {
    throw new Error('URL slug must be 2–100 lowercase letters, numbers, or hyphens.');
  }

  const existing = await getPharmacyBySlug(slug);
  if (existing) {
    throw new Error(`Slug "/p/${slug}" is already assigned to "${existing.firmName}".`);
  }

  const cleanEmails = Array.from(
    new Set(
      input.adminEmails
        .map((e) => normalizeEmail(e))
        .filter((e) => isValidEmailFormat(e))
    )
  ).slice(0, 20);

  if (cleanEmails.length === 0) {
    throw new Error('Please provide at least one valid owner Gmail address.');
  }

  const firmName = sanitizeCell(input.firmName, 160);
  const city = sanitizeCell(input.city, 80);
  const drugLicenceNos = sanitizeCell(input.drugLicenceNos, 200);
  const licenceHolderName = sanitizeCell(input.licenceHolderName, 140);
  const licenceHolderAddress = sanitizeCell(input.licenceHolderAddress, 360);
  const premisesAddress = sanitizeCell(input.premisesAddress, 360);
  const contactPhone = sanitizeCell(input.contactPhone, 30);

  if (firmName.length < 2 || city.length < 2 || drugLicenceNos.length < 2) {
    throw new Error('Firm Name, City, and Drug Licence Number(s) are required.');
  }

  const batch = writeBatch(db);
  const pharmacyRef = doc(db, 'pharmacies', slug);
  const accessRef = doc(db, 'pharmacies', slug, 'private', 'access');

  const pharmacyPayload = {
    slug,
    firmName,
    city,
    isHospitalPharmacy: Boolean(input.isHospitalPharmacy),
    isDemo: Boolean(input.isDemo),
    drugLicenceNos,
    licenceHolderName,
    licenceHolderAddress,
    premisesAddress,
    contactPhone,
    status: 'active' as PharmacyStatus,
    skuCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  batch.set(pharmacyRef, pharmacyPayload);
  batch.set(accessRef, {
    adminEmails: cleanEmails,
    updatedAt: serverTimestamp(),
  });

  // Update each owner's user_store_map so multi-branch owners see the new branch
  for (const emailKey of cleanEmails) {
    const mapRef = doc(db, 'user_store_map', emailKey);
    const mapSnap = await getDoc(mapRef);
    const existingStores: StoreBranchRef[] = mapSnap.exists()
      ? ((mapSnap.data() as UserStoreMap).stores ?? [])
      : [];
    const nextStores = [
      ...existingStores.filter((s) => s.slug !== slug),
      { slug, firmName },
    ].slice(0, 50);

    batch.set(mapRef, {
      email: emailKey,
      stores: nextStores,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `pharmacies/${slug}`);
  }

  return (await getPharmacyBySlug(slug)) as PharmacyProfile;
}

export async function updatePharmacyStatus(slug: string, status: PharmacyStatus): Promise<void> {
  const path = `pharmacies/${slug}`;
  try {
    await updateDoc(doc(db, 'pharmacies', slug), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export interface UpdatePharmacyProfileInput {
  firmName: string;
  city: string;
  isHospitalPharmacy: boolean;
  drugLicenceNos: string;
  licenceHolderName: string;
  licenceHolderAddress: string;
  premisesAddress: string;
  contactPhone: string;
}

export async function updatePharmacyProfile(
  slug: string,
  input: UpdatePharmacyProfileInput
): Promise<void> {
  const path = `pharmacies/${slug}`;
  try {
    await updateDoc(doc(db, 'pharmacies', slug), {
      firmName: sanitizeCell(input.firmName, 160),
      city: sanitizeCell(input.city, 80),
      isHospitalPharmacy: Boolean(input.isHospitalPharmacy),
      drugLicenceNos: sanitizeCell(input.drugLicenceNos, 200),
      licenceHolderName: sanitizeCell(input.licenceHolderName, 140),
      licenceHolderAddress: sanitizeCell(input.licenceHolderAddress, 360),
      premisesAddress: sanitizeCell(input.premisesAddress, 360),
      contactPhone: sanitizeCell(input.contactPhone, 30),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function savePharmacistProfile(
  slug: string,
  input: { fullName: string; registrationNumber: string; photoDataUrl?: string; isActive: boolean }
): Promise<void> {
  const path = `pharmacies/${slug}/pharmacists/primary`;
  try {
    const payload: Record<string, unknown> = {
      fullName: sanitizeCell(input.fullName, 140),
      registrationNumber: sanitizeCell(input.registrationNumber, 80),
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    };
    if (input.photoDataUrl !== undefined) {
      payload.photoDataUrl = input.photoDataUrl;
    }
    await setDoc(doc(db, 'pharmacies', slug, 'pharmacists', 'primary'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Safely publishes a validated medicine stock batch to Firestore:
 * 1. Writes new medicine docs in chunks (<= 400 per batch) so live stock is never emptied mid-upload.
 * 2. Updates pharmacies/{slug} lastStockUpdate & skuCount and appends immutable stock_upload_logs record.
 * 3. Removes stale previous medicine docs after the new batch commits cleanly.
 */
export async function publishMedicineStock(
  slug: string,
  items: ParsedMedicineDraft[],
  meta: { filename: string; uploadedBy: string; aiAssisted: boolean }
): Promise<{ skuCount: number; inStockCount: number; outOfStockCount: number }> {
  if (items.length === 0) {
    throw new Error('Cannot publish an empty medicine stock list.');
  }

  const cleanSlug = slug.trim().toLowerCase();
  const stockColRef = collection(db, 'pharmacies', cleanSlug, 'medicine_stock');
  const existingSnap = await getDocs(query(stockColRef, limit(5000)));
  const oldIds = existingSnap.docs.map((d) => d.id);

  const runStamp = Date.now();
  let inStockCount = 0;
  let outOfStockCount = 0;

  // Step 1: Write new medicine rows in batches of <= 400
  for (let start = 0; start < items.length; start += FIRESTORE_BATCH_LIMIT) {
    const slice = items.slice(start, start + FIRESTORE_BATCH_LIMIT);
    const batch = writeBatch(db);
    slice.forEach((item, idx) => {
      if (item.stockStatus === 'In Stock') inStockCount += 1;
      else outOfStockCount += 1;

      const docId = `m_${runStamp}_${start + idx}`;
      const docPayload: Record<string, unknown> = {
        brandName: sanitizeCell(item.brandName, 180),
        genericName: sanitizeCell(item.genericName, 260),
        manufacturer: sanitizeCell(item.manufacturer, 160),
        stockStatus: item.stockStatus,
        updatedAt: serverTimestamp(),
      };
      if (item.quantity !== undefined && Number.isFinite(item.quantity)) {
        docPayload.quantity = item.quantity;
      }
      if (item.ptrPrice !== undefined && Number.isFinite(item.ptrPrice)) {
        docPayload.ptrPrice = item.ptrPrice;
      }
      if (item.ptcPrice !== undefined && Number.isFinite(item.ptcPrice)) {
        docPayload.ptcPrice = item.ptcPrice;
      }
      batch.set(doc(db, 'pharmacies', cleanSlug, 'medicine_stock', docId), docPayload);
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `pharmacies/${cleanSlug}/medicine_stock`);
    }
  }

  // Step 2: Update pharmacy metadata & append immutable audit log
  const logId = makeId('upload');
  const metaBatch = writeBatch(db);
  metaBatch.update(doc(db, 'pharmacies', cleanSlug), {
    lastStockUpdate: serverTimestamp(),
    skuCount: items.length,
    updatedAt: serverTimestamp(),
  });
  metaBatch.set(doc(db, 'pharmacies', cleanSlug, 'stock_upload_logs', logId), {
    filename: sanitizeCell(meta.filename, 200) || 'weekly-stock.csv',
    uploadedBy: normalizeEmail(meta.uploadedBy),
    skuCount: items.length,
    inStockCount,
    outOfStockCount,
    aiAssisted: Boolean(meta.aiAssisted),
    uploadedAt: serverTimestamp(),
  });

  try {
    await metaBatch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `pharmacies/${cleanSlug}/stock_upload_logs`);
  }

  // Step 3: Remove stale previous medicine docs after new data is live
  for (let start = 0; start < oldIds.length; start += FIRESTORE_BATCH_LIMIT) {
    const slice = oldIds.slice(start, start + FIRESTORE_BATCH_LIMIT);
    const deleteBatch = writeBatch(db);
    slice.forEach((oldId) => {
      deleteBatch.delete(doc(db, 'pharmacies', cleanSlug, 'medicine_stock', oldId));
    });
    try {
      await deleteBatch.commit();
    } catch (err) {
      console.warn('Stale stock cleanup warning:', err);
    }
  }

  return { skuCount: items.length, inStockCount, outOfStockCount };
}

export async function listStockUploadLogs(slug: string): Promise<StockUploadLog[]> {
  const path = `pharmacies/${slug}/stock_upload_logs`;
  try {
    const q = query(
      collection(db, 'pharmacies', slug, 'stock_upload_logs'),
      orderBy('uploadedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StockUploadLog, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listSupplierLogs(slug: string): Promise<SupplierLog[]> {
  const path = `pharmacies/${slug}/supplier_logs`;
  try {
    const q = query(
      collection(db, 'pharmacies', slug, 'supplier_logs'),
      orderBy('deliveryDate', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupplierLog, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addSupplierLog(
  slug: string,
  input: {
    supplierName: string;
    agencyName: string;
    mobileNumber: string;
    aadhaarLast4: string;
    idVerified: boolean;
    deliveryDate: string;
    notes?: string;
    loggedBy: string;
  }
): Promise<void> {
  const cleanAadhaar = input.aadhaarLast4.replace(/\D/g, '').slice(-4);
  if (!/^\d{4}$/.test(cleanAadhaar)) {
    throw new Error('Enter exactly the last 4 numeric digits of Aadhaar.');
  }
  const cleanMobile = input.mobileNumber.replace(/[^\d+\-\s]/g, '').trim();
  if (cleanMobile.length < 10) {
    throw new Error('Enter a valid 10-digit mobile number.');
  }
  const logId = makeId('sup');
  const path = `pharmacies/${slug}/supplier_logs/${logId}`;
  try {
    await setDoc(doc(db, 'pharmacies', slug, 'supplier_logs', logId), {
      supplierName: sanitizeCell(input.supplierName, 140),
      agencyName: sanitizeCell(input.agencyName, 160),
      mobileNumber: cleanMobile.slice(0, 15),
      aadhaarLast4: cleanAadhaar,
      idVerified: Boolean(input.idVerified),
      deliveryDate: sanitizeCell(input.deliveryDate, 20),
      notes: sanitizeCell(input.notes ?? '', 400),
      loggedBy: normalizeEmail(input.loggedBy),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteSupplierLog(slug: string, logId: string): Promise<void> {
  const path = `pharmacies/${slug}/supplier_logs/${logId}`;
  try {
    await deleteDoc(doc(db, 'pharmacies', slug, 'supplier_logs', logId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * One-click Demo Seeder for Super-Admin:
 * Creates sharma-medical-varanasi (Retail) and lifeline-hospital-pharmacy-lucknow (Hospital)
 * idempotently, along with their pharmacist credentials and 15 common Indian medicines each.
 */
export async function seedDemoPharmacies(superAdminEmail: string): Promise<string[]> {
  const adminEmail = normalizeEmail(superAdminEmail);
  const seeded: string[] = [];

  for (const demo of DEMO_PHARMACIES) {
    const existing = await getPharmacyBySlug(demo.slug);
    if (!existing) {
      await onboardNewPharmacy({
        slug: demo.slug,
        firmName: demo.firmName,
        city: demo.city,
        isHospitalPharmacy: demo.isHospitalPharmacy,
        isDemo: true,
        drugLicenceNos: demo.drugLicenceNos,
        licenceHolderName: demo.licenceHolderName,
        licenceHolderAddress: demo.licenceHolderAddress,
        premisesAddress: demo.premisesAddress,
        contactPhone: demo.contactPhone,
        adminEmails: [adminEmail],
      });
    }

    await savePharmacistProfile(demo.slug, demo.pharmacist);

    const existingStock = await listMedicineStock(demo.slug, 5);
    if (existingStock.length === 0) {
      await publishMedicineStock(demo.slug, demo.medicines, {
        filename: `${demo.slug}-demo-seed.csv`,
        uploadedBy: adminEmail,
        aiAssisted: false,
      });
    }

    seeded.push(demo.slug);
  }

  return seeded;
}
