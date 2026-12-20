# VidyaPath Security Specification

## 1. Data Invariants
- Every `/users/{userId}` document belongs to a single verified Google account (`uid == request.auth.uid && email == request.auth.token.email`).
- Only the owner (`isOwner(userId)`) or the strictly verified admin (`ad0535070@gmail.com` with `email_verified == true`) can read a `/users/{userId}` profile. Only the verified admin can list `/users`.
- Every `/studyHistory/{entryId}` and `/examResults/{resultId}` record must reference an existing `/users/{request.auth.uid}` document on creation, carry `userId == request.auth.uid`, and use `request.time` for `createdAt`.
- `studyHistory` and `examResults` documents are immutable after creation (no client updates allowed) and can only be listed/read by their owner or the verified admin.
- All IDs conform to `^[a-zA-Z0-9_\-]+$` (length <= 128). Every string and array is bounded by explicit `.size()` checks.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated read of `/users/u1`** — missing `request.auth`.
2. **Cross-user PII read**: user `u2` calls `get` on `/users/u1`.
3. **Non-admin list of `/users`**: student `u2` tries `list` on `/users`.
4. **Email spoof admin**: attacker sends token with `email: "ad0535070@gmail.com"` and `email_verified: false` to list `/users`.
5. **Shadow field on user create**: `{ ..., isAdmin: true }` injected on `/users/u1`.
6. **Email mismatch on user create**: `u1` sets `email: "ad0535070@gmail.com"` when token email is `student@example.com`.
7. **Forged client timestamp**: `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` (`request.time`).
8. **ID poisoning**: creating `/studyHistory/aaa...150chars...`.
9. **Orphaned exam result**: creating `/examResults/r1` without an existing `/users/{uid}` profile doc.
10. **Exam score tampering**: owner tries `update` on `/examResults/r1` with `totalScore: 100`.
11. **Oversized steps array**: creating `/studyHistory/s1` with 60 steps (> 40 limit) or a 10KB question string (> 2000 limit).
12. **Blanket query scraping**: student `u2` runs `list` on `/examResults` without `where('userId', '==', 'u2')`.
