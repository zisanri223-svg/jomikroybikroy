# Security Specification — Kishoreganj Land Buy & Sell

## 1. Data Invariants

1. **Direct-Owner Listings (`/properties/{propertyId}`)**:
   - Public users may `get` or `list` only documents where `published == true`.
   - Only verified admins (`request.auth.token.email_verified == true` and either bootstrapped owner email `zisanri223@gmail.com` or existing doc in `/admins/{uid}`) may create, edit, publish/unpublish, mark sold/restore, or delete properties.
   - `createdBy` must equal `request.auth.uid` on create and is immutable on update.
   - `createdAt` must equal `request.time` on create and is immutable on update; `updatedAt` must equal `request.time` on create and update.
   - No mouza name, dag number, or map coordinates exist in the schema.
   - `photos` array is bounded to at most 12 entries.

2. **Public Site Config (`/siteConfig/public`)**:
   - Public users may `get` only document ID `public` (no `list`).
   - Only verified admins may create or update `public`.

3. **Admin Registry (`/admins/{adminId}`)**:
   - Users may `get` only their own doc (`/admins/{request.auth.uid}`) to confirm authorization.
   - Only the bootstrapped verified owner may create, update, or delete admin docs. Self-assignment is impossible.

4. **Buyer Visit Requests (`/visitRequests/{requestId}`)**:
   - Unauthenticated or authenticated buyers may `create` a request ONLY if:
     - `propertyId` references an existing published property.
     - `status` is strictly `'pending'`.
     - `createdAt` and `updatedAt` equal `request.time`.
     - All string lengths, phone regex, and preferredTime enums are valid.
   - Buyer PII (`visitorName`, `phone`, `message`) is strictly isolated: NO public or non-admin `get`, `list`, `update`, or `delete` is permitted.
   - Verified admins may `get`, `list`, `update` (only `status` and `updatedAt`), and `delete`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Property Create**: `POST /properties/p1` with no auth -> `PERMISSION_DENIED`.
2. **Non-Admin Draft Read**: `GET /properties/draft1` where `published: false` as non-admin -> `PERMISSION_DENIED`.
3. **Public Broad List Query**: `LIST /properties` without `published == true` filter as public user -> `PERMISSION_DENIED`.
4. **Shadow Field on Property**: Admin creates property with extra field `isVerified: true` -> `PERMISSION_DENIED` (`hasOnly`).
5. **Email Spoofing**: Token with `email: "zisanri223@gmail.com"` and `email_verified: false` attempts admin write -> `PERMISSION_DENIED`.
6. **Self-Assigned Admin**: Regular signed-in user writes `/admins/{ownUid}` with `role: "owner"` -> `PERMISSION_DENIED`.
7. **PII Leak on Visit Requests**: Unauthenticated or non-admin calls `GET /visitRequests/r1` or `LIST /visitRequests` -> `PERMISSION_DENIED`.
8. **Orphaned Visit Request**: Buyer submits `/visitRequests/r2` with nonexistent or unpublished `propertyId` -> `PERMISSION_DENIED`.
9. **State Shortcutting on Visit Request**: Buyer creates `/visitRequests/r3` with `status: "completed"` -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: Payload with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
11. **ID Poisoning**: Creating document with 200-char or special-character ID `bad!id$%` -> `PERMISSION_DENIED`.
12. **Value Poisoning / Oversized Array**: Property update with `photos` array of 50 items or 1MB `descriptionBn` string -> `PERMISSION_DENIED`.
