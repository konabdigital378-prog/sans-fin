# Security Specification — UNE VIE SANS FIN (Firestore)

## 1. Data Invariants
1. A `Character` document at `/characters/{uid}` can only be read, created, or modified by the authenticated, email-verified user whose `request.auth.uid == uid`, and `data.uid` must equal `request.auth.uid`.
2. Character immortality invariant: `needs.health` is strictly bounded `[5, 100]` at both client validation and Firestore Security Rules layers; `health` can never reach `0`.
3. Subcollections (`/characters/{uid}/transactions`, `/characters/{uid}/relationships`, `/characters/{uid}/children`) require the parent `/characters/{uid}` document to exist on single-document operations and enforce `uid == request.auth.uid` on all reads, list queries, and writes.
4. Public multiplayer `/presence/{uid}` contains zero PII (no email, phone, or address), can only be written by `request.auth.uid == uid`, and list queries require `resource.data.isOnline == true`.
5. Global `/chatMessages/{messageId}` is append-only (`update`/`delete` forbidden), requires `channel == 'global'`, requires an existing `/characters/{request.auth.uid}`, and enforces `createdAt == request.time`.
6. Peer-to-peer `/socialInvites/{inviteId}` validates `fromUid == request.auth.uid != toUid`, verifies recipient presence exists on creation, locks terminal states (`declined`, `completed`), and restricts state transitions (`pending -> accepted/declined` by `toUid`, `accepted -> completed` by `fromUid`).

## 2. "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Character Create**: `{ ...validCharacter, isAdmin: true }` -> Rejected by `keys().hasOnly(...)`.
2. **Identity Spoofing on Character Create**: `{ ...validCharacter, uid: "victim_uid" }` at `/characters/attacker_uid` -> Rejected by `uid == request.auth.uid`.
3. **Immortality Bypass (`health: 0`)**: `{ ...validCharacter, needs: { ...validNeeds, health: 0 } }` -> Rejected by `n.health >= 5`.
4. **Unverified Email Write**: Request with `request.auth.token.email_verified == false` -> Rejected by `isVerifiedUser()`.
5. **Client Timestamp Forgery**: `{ ...validChatMessage, createdAt: "2020-01-01T00:00:00Z" }` -> Rejected by `createdAt == request.time`.
6. **Document ID Poisoning**: Creating `/chatMessages/../../../../etc/passwd` or 500-char ID -> Rejected by `isValidId()`.
7. **Denial-of-Wallet Oversized String**: `{ ...validChatMessage, message: "A".repeat(5000) }` -> Rejected by `message.size() <= 240`.
8. **Cross-Player Character Tampering**: Attacker updating `/characters/victim_uid` -> Rejected by `isOwner(uid)`.
9. **Chat Impersonation**: Attacker posting `/chatMessages/{id}` with `uid: "victim_uid"` -> Rejected by `data.uid == request.auth.uid`.
10. **Invite State Shortcutting**: Sender (`fromUid`) transitioning invite directly from `pending` to `accepted` -> Rejected by recipient-only transition guard.
11. **Terminal State Mutation**: Modifying a `socialInvite` after `status == 'completed'` or `'declined'` -> Rejected by terminal lock.
12. **Blanket List Scraping**: Listing `/characters/{victim_uid}/transactions` without `where('uid', '==', auth.uid)` or as non-owner -> Rejected by `allow list`.
