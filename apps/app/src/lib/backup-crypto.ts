/**
 * Deterministic Canonical JSON & SHA-256 Digest + Versioned Backup Parser/Validator.
 * Works uniformly in browser WebCrypto and Vitest/Node without external dependencies.
 */
import {
  CaseVersionSnapshotSchema,
  LocalBackupExportV3Schema,
  LocalCaseRecordSchema,
  LocalConsentRecordSchema,
  LocalDeletedCaseSchema,
  SectionFeedbackSchema,
  type CaseVersionSnapshot,
  type LocalBackupExportV3,
  type LocalCaseRecord,
  type LocalConsentRecord,
  type LocalDeletedCase,
  type SectionFeedback,
} from '@casequill/schemas';

/**
 * Produces canonical key-sorted JSON string so identical content always hashes identically.
 */
export function canonicalJsonStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const sortedKeys = Object.keys(obj).sort();
  return `{${sortedKeys
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalJsonStringify(obj[k])}`)
    .join(',')}}`;
}

/**
 * Computes real SHA-256 hex digest using WebCrypto subtle.digest when available,
 * with a deterministic pure-JS SHA-256 implementation fallback for constrained environments.
 */
export function computeSha256HexSync(input: string): string {
  return pureJsSha256Hex(new TextEncoder().encode(input));
}

export async function computeSha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return pureJsSha256Hex(bytes);
}

function pureJsSha256Hex(data: Uint8Array): string {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

export async function computeBackupDigestPayload(payload: {
  cases: LocalCaseRecord[];
  deletedCases: LocalDeletedCase[];
  snapshots: CaseVersionSnapshot[];
}): Promise<string> {
  return computeSha256Hex(canonicalJsonStringify(payload));
}

export interface ParsedBackupPreview {
  valid: boolean;
  schemaVersion: 'casequill.local_export.v1' | 'casequill.local_export.v2' | 'casequill.local_export.v3' | 'unknown';
  integrityVerified: boolean | null; // null for legacy v1/v2 without hash
  exportedAt: string | null;
  errorMessage?: string;
  cases: LocalCaseRecord[];
  deletedCases: LocalDeletedCase[];
  snapshots: CaseVersionSnapshot[];
  consentRecords: LocalConsentRecord[];
  sectionFeedback: SectionFeedback[];
  newCaseCount: number;
  duplicateCaseCount: number;
  duplicateCaseIds: string[];
  totalSizeBytes: number;
}

export async function parseAndValidateBackupJson(
  rawJson: string,
  existingCases: LocalCaseRecord[],
): Promise<ParsedBackupPreview> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      valid: false,
      schemaVersion: 'unknown',
      integrityVerified: false,
      exportedAt: null,
      errorMessage: 'The selected file is not valid JSON.',
      cases: [],
      deletedCases: [],
      snapshots: [],
      consentRecords: [],
      sectionFeedback: [],
      newCaseCount: 0,
      duplicateCaseCount: 0,
      duplicateCaseIds: [],
      totalSizeBytes: rawJson.length,
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      valid: false,
      schemaVersion: 'unknown',
      integrityVerified: false,
      exportedAt: null,
      errorMessage: 'Backup file structure is unreadable.',
      cases: [],
      deletedCases: [],
      snapshots: [],
      consentRecords: [],
      sectionFeedback: [],
      newCaseCount: 0,
      duplicateCaseCount: 0,
      duplicateCaseIds: [],
      totalSizeBytes: rawJson.length,
    };
  }

  const obj = parsed as Record<string, unknown>;
  const existingIds = new Set(existingCases.map((c) => c.id));
  const existingRefs = new Set(existingCases.map((c) => c.caseRef));

  const analyzeDuplicates = (incomingCases: LocalCaseRecord[]) => {
    const duplicateIds: string[] = [];
    let newCount = 0;
    for (const c of incomingCases) {
      if (existingIds.has(c.id) || existingRefs.has(c.caseRef)) {
        duplicateIds.push(c.id);
      } else {
        newCount += 1;
      }
    }
    return { duplicateIds, newCount };
  };

  if (obj.schema === 'casequill.local_export.v3') {
    const res = LocalBackupExportV3Schema.safeParse(obj);
    if (!res.success) {
      return {
        valid: false,
        schemaVersion: 'casequill.local_export.v3',
        integrityVerified: false,
        exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : null,
        errorMessage: 'v3 backup failed schema validation. Some case records appear malformed.',
        cases: [],
        deletedCases: [],
        snapshots: [],
        consentRecords: [],
        sectionFeedback: [],
        newCaseCount: 0,
        duplicateCaseCount: 0,
        duplicateCaseIds: [],
        totalSizeBytes: rawJson.length,
      };
    }

    const v3: LocalBackupExportV3 = res.data;
    const expectedHash = await computeBackupDigestPayload({
      cases: v3.cases,
      deletedCases: v3.deletedCases,
      snapshots: v3.snapshots,
    });
    const integrityOk = expectedHash === v3.integritySha256;
    if (!integrityOk) {
      return {
        valid: false,
        schemaVersion: 'casequill.local_export.v3',
        integrityVerified: false,
        exportedAt: v3.exportedAt,
        errorMessage: 'Backup checksum mismatch — this file may have been altered or corrupted.',
        cases: [],
        deletedCases: [],
        snapshots: [],
        consentRecords: [],
        sectionFeedback: [],
        newCaseCount: 0,
        duplicateCaseCount: 0,
        duplicateCaseIds: [],
        totalSizeBytes: rawJson.length,
      };
    }

    const { duplicateIds, newCount } = analyzeDuplicates(v3.cases);
    return {
      valid: true,
      schemaVersion: 'casequill.local_export.v3',
      integrityVerified: true,
      exportedAt: v3.exportedAt,
      cases: v3.cases,
      deletedCases: v3.deletedCases,
      snapshots: v3.snapshots,
      consentRecords: v3.consentRecords,
      sectionFeedback: v3.sectionFeedback,
      newCaseCount: newCount,
      duplicateCaseCount: duplicateIds.length,
      duplicateCaseIds: duplicateIds,
      totalSizeBytes: rawJson.length,
    };
  }

  // Compatible with older schema versions (v1 / v2)
  const rawCases = Array.isArray(obj.cases) ? obj.cases : Array.isArray(parsed) ? parsed : null;
  if (!rawCases) {
    return {
      valid: false,
      schemaVersion: 'unknown',
      integrityVerified: false,
      exportedAt: null,
      errorMessage: 'Unrecognized CaseQuill backup format.',
      cases: [],
      deletedCases: [],
      snapshots: [],
      consentRecords: [],
      sectionFeedback: [],
      newCaseCount: 0,
      duplicateCaseCount: 0,
      duplicateCaseIds: [],
      totalSizeBytes: rawJson.length,
    };
  }

  const validCases: LocalCaseRecord[] = [];
  for (const item of rawCases) {
    const parsedCase = LocalCaseRecordSchema.safeParse(item);
    if (parsedCase.success) {
      validCases.push(parsedCase.data);
    }
  }
  if (rawCases.length > 0 && validCases.length === 0) {
    return {
      valid: false,
      schemaVersion: obj.schema === 'casequill.local_export.v2' ? 'casequill.local_export.v2' : 'casequill.local_export.v1',
      integrityVerified: false,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : null,
      errorMessage: 'No valid case records found in the legacy backup file.',
      cases: [],
      deletedCases: [],
      snapshots: [],
      consentRecords: [],
      sectionFeedback: [],
      newCaseCount: 0,
      duplicateCaseCount: 0,
      duplicateCaseIds: [],
      totalSizeBytes: rawJson.length,
    };
  }

  const validDeleted: LocalDeletedCase[] = [];
  if (Array.isArray(obj.deletedCases)) {
    for (const d of obj.deletedCases) {
      const p = LocalDeletedCaseSchema.safeParse(d);
      if (p.success) validDeleted.push(p.data);
    }
  }
  const validSnapshots: CaseVersionSnapshot[] = [];
  if (Array.isArray(obj.snapshots)) {
    for (const s of obj.snapshots) {
      const p = CaseVersionSnapshotSchema.safeParse(s);
      if (p.success) validSnapshots.push(p.data);
    }
  }
  const validConsents: LocalConsentRecord[] = [];
  if (Array.isArray(obj.consentRecords)) {
    for (const c of obj.consentRecords) {
      const p = LocalConsentRecordSchema.safeParse(c);
      if (p.success) validConsents.push(p.data);
    }
  }
  const validFeedback: SectionFeedback[] = [];
  if (Array.isArray(obj.sectionFeedback)) {
    for (const f of obj.sectionFeedback) {
      const p = SectionFeedbackSchema.safeParse(f);
      if (p.success) validFeedback.push(p.data);
    }
  }

  const { duplicateIds, newCount } = analyzeDuplicates(validCases);
  return {
    valid: true,
    schemaVersion: obj.schema === 'casequill.local_export.v2' ? 'casequill.local_export.v2' : 'casequill.local_export.v1',
    integrityVerified: null,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : null,
    cases: validCases,
    deletedCases: validDeleted,
    snapshots: validSnapshots,
    consentRecords: validConsents,
    sectionFeedback: validFeedback,
    newCaseCount: newCount,
    duplicateCaseCount: duplicateIds.length,
    duplicateCaseIds: duplicateIds,
    totalSizeBytes: rawJson.length,
  };
}
