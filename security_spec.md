# Security Specification — Dekhil Dental Lab (Firestore Rules)

## 1. Data Invariants
- `/users/{userId}` holds private PII (`email`, `fullName`, `clinicName`, `phone`) and may only be read, created, or updated by its authenticated owner (`request.auth.uid == userId`).
- Collection listing (`allow list`) is strictly forbidden on `/users` to prevent scraping practitioner contact information.
- `/orders/{orderId}` belongs strictly to the authenticated doctor identified by `ownerId == request.auth.uid`.
- Every `allow list` on `/orders` enforces `resource.data.ownerId == request.auth.uid` on the server so no doctor can ever read another doctor's patients or orders.
- All document IDs (`userId`, `orderId`) must satisfy `^[a-zA-Z0-9_\-]+$` and `size() <= 128`.
- Every write enforces strict allowlisted keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) and wraps the full update check inside `isValid[Entity](incoming())`.
- All timestamps (`createdAt`, `updatedAt`) are strictly checked against `request.time`.
- `uid`, `ownerId`, and `createdAt` are immutable after creation.
- Order records are append-only from the client SDK (`allow update, delete: if false`).

## 2. Adversarial ("Dirty Dozen") Test Payloads
1. Unauthenticated read of `/users/doc1` → `PERMISSION_DENIED`.
2. Authenticated doctor A reading `/users/docB` (PII cross-read) → `PERMISSION_DENIED`.
3. Authenticated doctor A listing `/users` (scraping emails/phones) → `PERMISSION_DENIED`.
4. Authenticated user A creating `/users/docB` with mismatched `email` or `uid` → `PERMISSION_DENIED`.
5. Shadow field injection on `/users/{uid}` create (`{ ..., isAdmin: true }`) → `PERMISSION_DENIED`.
6. Owner spoofing on `/orders/ord1` create (`ownerId: "victimUid"`) → `PERMISSION_DENIED`.
7. Client-forged timestamp on `/orders/ord1` (`createdAt: 2020-01-01`) → `PERMISSION_DENIED`.
8. Unbounded array attack (`selectedTeeth` with 50 entries) → `PERMISSION_DENIED`.
9. Oversized string attack (`doctorName` with 5000 chars) → `PERMISSION_DENIED`.
10. Unscoped list query on `/orders` (missing `where('ownerId', '==', uid)`) → `PERMISSION_DENIED`.
11. Cross-owner read of `/orders/orderOfDoctorB` → `PERMISSION_DENIED`.
12. Tampering/deleting an existing order record (`update`/`delete` on `/orders/ord1`) → `PERMISSION_DENIED`.
