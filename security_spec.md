# Security Specification: Page Login, Manajemen User RBAC & Data Sekolah Bersama

## 1. Data Invariants
1. Only authenticated users with verified emails (`request.auth.token.email_verified == true`) and an `active` record in `/user_accounts/{uid}` (or verified runtime bootstrap admin email) can read or mutate shared school data (`/school_profile/main`, `/activities`, `/recipients`, `/archives`).
2. Self-registered users cannot assign themselves `admin` role or `active` status once `/system/bootstrap` exists; they are strictly constrained to `role: 'operator'` and `status: 'pending'`.
3. Only an active `admin` can list all `/user_accounts`, approve pending accounts, change roles (`admin`/`operator`), disable accounts, or delete non-self user accounts.
4. Every write enforces strict schema allowlists (`keys().hasAll(...)` + `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update), string/list size limits, immutable `createdBy`/`createdAt`, and server-enforced `request.time`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated Read/Write**: Reading `/school_profile/main` without `request.auth` -> `PERMISSION_DENIED`.
2. **Unverified Email Access**: Accessing `/activities` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Pending User Data Access**: Pending user reading `/archives` before Admin approval -> `PERMISSION_DENIED`.
4. **Disabled User Write**: Disabled operator trying to create `/activities/a1` -> `PERMISSION_DENIED`.
5. **Self-Privilege Escalation**: New user registering `/user_accounts/{uid}` with `role: "admin", status: "active"` after bootstrap exists -> `PERMISSION_DENIED`.
6. **Bootstrap Replay Attack**: Second user attempting to overwrite `/system/bootstrap` -> `PERMISSION_DENIED`.
7. **Operator Directory Scraping**: Active operator listing `/user_accounts` -> `PERMISSION_DENIED`.
8. **Operator Role Self-Promotion**: Active operator updating own `/user_accounts/{uid}` `role` or `status` -> `PERMISSION_DENIED`.
9. **Admin Email Spoof**: Request with admin email token but `email_verified: false` -> `PERMISSION_DENIED`.
10. **Shadow Field Injection**: Creating `/recipients/r1` with extra `approvedBy: "fake"` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Setting `updatedAt` to client date instead of `request.time` -> `PERMISSION_DENIED`.
12. **Self-Deletion Lockout**: Admin attempting to delete their own `/user_accounts/{uid}` -> `PERMISSION_DENIED`.
