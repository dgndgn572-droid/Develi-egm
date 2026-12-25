# Security Specification — Develi Şükrü Köse Polis Merkez Amirliği

## 1. Access Model
This application is strictly single-owner and private:
- Authorized account: `dgndgn572@gmail.com` (`request.auth.token.email == 'dgndgn572@gmail.com'` AND `request.auth.token.email_verified == true`).
- Default-deny catch-all at `/databases/{database}/documents/{document=**}`.
- Zero public reads, zero unauthenticated access, zero cross-user sharing.

## 2. Data Invariants
1. Every document in `settings`, `slots`, and `photos` must carry `ownerId == request.auth.uid`, immutable after creation.
2. `settings/{settingId}` only allows `settingId == "main"`; `mode` is restricted to `'hierarchy'` or `'free'`.
3. `slots/{slotId}` only allows `slotId` matching `^slot_[0-9]+$`; `slotNumber` is an integer/number between `1` and `173`; `freeX`/`freeY` are bounded finite numbers (`0..10000`).
4. `photos/{slotId}` only allows `slotId` matching `^slot_[0-9]+$`; `dataUrl` must start with `data:image/` and remain `<= 200000` bytes.
5. `createdAt` equals `request.time` on create and stays immutable on update; `updatedAt` equals `request.time` on create and update.
6. No shadow/unexpected keys are accepted (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).

## 3. Dirty Dozen Attack Payloads
1. Unauthenticated read of `/slots/slot_1` -> `PERMISSION_DENIED`.
2. Authenticated attacker (`other@example.com`, verified) reads `/settings/main` -> `PERMISSION_DENIED`.
3. Spoofed email (`dgndgn572@gmail.com`, `email_verified: false`) reads `/slots/slot_1` -> `PERMISSION_DENIED`.
4. Owner creates `/slots/slot_1` with `ownerId: "attacker_uid"` -> `PERMISSION_DENIED`.
5. Owner creates `/slots/slot_1` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
6. Owner updates `/slots/slot_1` changing immutable `createdAt` -> `PERMISSION_DENIED`.
7. Owner writes `/slots/slot_1` with `slotNumber: 999` (out of 1..173 range) -> `PERMISSION_DENIED`.
8. Owner writes `/slots/slot_1` with `fullName` length 500 (> 120) -> `PERMISSION_DENIED`.
9. Owner writes `/slots/invalid!id` (ID poisoning) -> `PERMISSION_DENIED`.
10. Owner writes `/photos/slot_1` with `dataUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
11. Owner writes `/photos/slot_1` with 250KB `dataUrl` (> 200000) -> `PERMISSION_DENIED`.
12. Owner writes `/settings/other` (non-singleton ID) or `mode: "hacked"` -> `PERMISSION_DENIED`.
