# AushadhPraman Security Specification

## 1. Data Invariants
1. A pharmacy slug must match `^[a-z0-9\-]+$` and be between 2 and 100 characters.
2. Owner Gmail addresses (`adminEmails`) are stored exclusively inside `/pharmacies/{slug}/private/access` and `/user_store_map/{email}`, never in public pharmacy records.
3. Only the platform Super-Admin (`imohdsahilansari@gmail.com` with `email_verified == true`) can list all pharmacies, onboard/suspend pharmacies, edit `private/access`, or mutate `user_store_map`.
4. Store admins listed in `/pharmacies/{slug}/private/access` can only read private logs (`stock_upload_logs`, `supplier_logs`) and write credentials/stock for their own assigned slug.
5. `stock_upload_logs` are immutable once created (`allow update: if false`).
6. `supplier_logs` are strictly private and never readable by unauthenticated visitors or other tenants.
7. `pharmacies/{slug}` updates by store owners cannot mutate `slug`, `status`, `isDemo`, or `createdAt`.
8. All timestamps (`createdAt`, `updatedAt`, `uploadedAt`) must match `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated write to `/pharmacies/sharma-medical-varanasi`. -> DENIED
2. Store A admin attempting `get` or `list` on Store B's `/supplier_logs`. -> DENIED
3. Store A admin attempting `create` on Store B's `/medicine_stock`. -> DENIED
4. Email spoofing: user claiming `imohdsahilansari@gmail.com` with `email_verified: false`. -> DENIED
5. Shadow field injection: adding `isVerified: true` or `adminEmails: [...]` to `/pharmacies/{slug}`. -> DENIED
6. Status tampering: Store A admin changing `status` from `"suspended"` to `"active"`. -> DENIED
7. Slug poisoning: injecting a 500-char or special-char document ID into `/pharmacies/{slug}`. -> DENIED
8. Timestamp forgery: submitting a client-side past/future `createdAt` or `uploadedAt`. -> DENIED
9. Audit log tampering: attempting `update` or `delete` on `/stock_upload_logs/{id}` as store owner. -> DENIED
10. Public scraping: unauthenticated `list` on `/pharmacies` or `get` on `/pharmacies/{slug}/private/access`. -> DENIED
11. Value poisoning: setting `aadhaarLast4` to `"123456789012"` (full Aadhaar) or non-digits. -> DENIED
12. Cross-tenant `user_store_map` hijacking: store owner writing or reading another email's branch map. -> DENIED
