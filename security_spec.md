# Security Specification — UNE VIE SANS FIN (Firestore)

## 1. Data Invariants
1. A `Character` document at `/characters/{uid}` can only be read, created, or modified by the authenticated, email-verified user whose `request.auth.uid == uid`, and `data.uid` must equal `request.auth.uid`.
2. Life-mode health invariant: in `eternal` mode `needs.health` is strictly bounded `[5, 100]`; in `mortal` mode `needs.health` is bounded `[0, 100]` to allow real mortality and lineage inheritance.
3. Subcollections (`/characters/{uid}/transactions`, `/characters/{uid}/relationships`, `/characters/{uid}/children`) require the parent `/characters/{uid}` document to exist on single-document operations and enforce `uid == request.auth.uid` on all reads, list queries, and writes.
4. Public multiplayer `/presence/{uid}` contains zero PII (no email, phone, or address), can only be written by `request.auth.uid == uid`, and list queries require `resource.data.isOnline == true`.
5. Global `/chatMessages/{messageId}` is append-only (`update`/`delete` forbidden), requires `channel == 'global'`, requires an existing `/characters/{request.auth.uid}`, and enforces `createdAt == request.time`.
6. Peer-to-peer `/socialInvites/{inviteId}` validates `fromUid == request.auth.uid != toUid`, verifies recipient presence exists on creation, locks terminal states (`declined`, `completed`), and restricts state transitions (`pending -> accepted/declined` by `toUid`, `accepted -> completed` by `fromUid`).
7. Private messages `/privateMessages/{msgId}` are strictly scoped to `fromUid` and `toUid` on both `get` and `list`, and are immutable after creation.
8. Shared map pins `/locationShares/{shareId}` require `fromUid == request.auth.uid`, bound coordinates to `[-100, 100]`, and restrict private shares to recipient `toUid`.
9. WebRTC signaling `/callSignals/{callId}` and subcollection `/callSignals/{callId}/candidates/{candId}` are strictly restricted to `callerUid` and `calleeUid`, enforce valid state transitions (`ringing -> accepted/declined/ended`, `accepted -> ended`), and lock terminal states (`declined`, `ended`).

## 2. "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Character Create**: `{ ...validCharacter, isAdmin: true }` -> Rejected by `keys().hasOnly(...)`.
2. **Identity Spoofing on Character Create**: `{ ...validCharacter, uid: "victim_uid" }` at `/characters/attacker_uid` -> Rejected by `uid == request.auth.uid`.
3. **Eternal Immortality Bypass (`health: 0` in eternal mode)**: `{ ...validCharacter, lifeMode: "eternal", needs: { ...validNeeds, health: 0 } }` -> Rejected by `n.health >= 5`.
4. **Unverified Email Write**: Request with `request.auth.token.email_verified == false` -> Rejected by `isVerifiedUser()`.
5. **Client Timestamp Forgery**: `{ ...validChatMessage, createdAt: "2020-01-01T00:00:00Z" }` -> Rejected by `createdAt == request.time`.
6. **Document ID Poisoning**: Creating `/chatMessages/../../../../etc/passwd` or 500-char ID -> Rejected by `isValidId()`.
7. **Denial-of-Wallet Oversized String**: `{ ...validChatMessage, message: "A".repeat(5000) }` -> Rejected by `message.size() <= 240`.
8. **Cross-Player Character Tampering**: Attacker updating `/characters/victim_uid` -> Rejected by `isOwner(uid)`.
9. **Private Message Eavesdropping**: Third party reading or listing `/privateMessages/{msgId}` -> Rejected by participant check.
10. **Invite State Shortcutting**: Sender (`fromUid`) transitioning invite directly from `pending` to `accepted` -> Rejected by recipient-only transition guard.
11. **Call Signal Hijacking / Terminal Tampering**: Non-participant reading `/callSignals/{callId}` or reopening an `ended` call -> Rejected by participant check and terminal lock.
12. **Blanket List Scraping**: Listing `/characters/{victim_uid}/transactions` without `where('uid', '==', auth.uid)` or as non-owner -> Rejected by `allow list`.
