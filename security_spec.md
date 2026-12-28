# Security Specification — SYGMA Fire Command & Rescue

## 1. Data Invariants
1. Every document write requires an authenticated user with verified email (`request.auth != null && request.auth.token.email_verified == true`).
2. User PII (`email`, `phone`, `documentId`) is strictly isolated in `/users/{userId}/private/info` and readable only by the owner or verified Administrator.
3. No user can self-assign `ADMIN_GERAL` role on `/users/{userId}` creation or escalate their own role on update. Only existing verified administrators (`sygmasms@gmail.com` or doc in `/admins/{uid}`) may promote/modify roles.
4. Every corporation, incident, firefighter, and audit record validates `ownerId` / `userId` === `request.auth.uid` on create and keeps `ownerId`, `corpId`, and `createdAt` immutable on update.
5. Every `allow list` query enforces `resource.data` ownership/corporation boundaries directly in rules (zero blanket `allow list: if isSignedIn()`).
6. Closed incidents (`status == 'ENCERRADA'`) block non-admin mutations (Terminal State Locking).
7. Every document ID matches `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
8. Every string field is bounded by `.size()` checks; every array is bounded by `.size() <= MAX`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/incidents/inc-1`.
2. Unverified email (`email_verified: false`) spoof claiming `email: "sygmasms@gmail.com"` trying to write `/corporations/corp-1`.
3. Self-escalation: standard user creating `/users/{uid}` with `role: "ADMIN_GERAL"`.
4. PII scrape: User B attempting `get /users/{userA}/private/info`.
5. Shadow field injection: creating `/incidents/inc-1` with extra field `isBypassed: true`.
6. Owner spoofing: User A creating `/firefighters/ff-1` with `ownerId: "userB"`.
7. ID poisoning: creating `/incidents/<200-char-invalid-id>` with spaces/slashes.
8. Type poisoning: updating `/incidents/inc-1` with `title: 12345` or 5000-char description.
9. Terminal state mutation: non-admin updating `/incidents/inc-closed` where `existing().status == 'ENCERRADA'`.
10. Timestamp spoofing: creating `/auditLogs/log-1` with `createdAt: "1999-01-01T00:00:00Z"`.
11. Audit log tampering: attempting `update` or `delete` on `/auditLogs/log-1`.
12. Unscoped list scraping: User B listing `/incidents` without matching `corpId` / `ownerId`.
