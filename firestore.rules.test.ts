// Verification specification for the Dirty Dozen security payloads against firestore.rules.
// Validates structural invariants and expected PERMISSION_DENIED outcomes.

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  { id: 1, name: 'Shadow Field Injection on Character', collection: '/characters/{uid}', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Identity Spoofing on Character', collection: '/characters/{uid}', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Health Zero Eternal Immortality Bypass', collection: '/characters/{uid}', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified Email Token Write', collection: '/presence/{uid}', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Client Timestamp Forgery', collection: '/chatMessages/{id}', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Document ID Poisoning', collection: '/chatMessages/{id}', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Oversized Chat Message Payload', collection: '/chatMessages/{id}', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Cross-Player Character Update', collection: '/characters/{victim}', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Private Message Eavesdropping', collection: '/privateMessages/{id}', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Social Invite State Shortcutting', collection: '/socialInvites/{id}', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Call Signal Hijacking / Terminal Tamper', collection: '/callSignals/{id}', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Cross-Owner Transaction List Scrape', collection: '/characters/{victim}/transactions', operation: 'list', expected: 'PERMISSION_DENIED' },
];
