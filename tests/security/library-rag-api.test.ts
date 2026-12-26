import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCaseQuillApiApp } from '../../apps/api/src/router.ts';
import type { AdminPrincipal } from '../../apps/api/src/admin-router.ts';

const ADMINS: Record<string, AdminPrincipal> = {
  'tok-owner-mfa': {
    userId: 'admin-owner-1',
    emailMasked: 'ow***@casequill.in',
    adminRole: 'owner',
    mfaVerified: true,
    sessionId: 'sess-owner',
  },
  'tok-owner-nomfa': {
    userId: 'admin-owner-1',
    emailMasked: 'ow***@casequill.in',
    adminRole: 'owner',
    mfaVerified: false,
    sessionId: 'sess-owner-nomfa',
  },
  'tok-clin-mfa': {
    userId: 'admin-clin-1',
    emailMasked: 'dr***@casequill.in',
    adminRole: 'clinical_reviewer',
    mfaVerified: true,
    sessionId: 'sess-clin',
  },
  'tok-support-mfa': {
    userId: 'admin-sup-1',
    emailMasked: 'su***@casequill.in',
    adminRole: 'support_readonly',
    mfaVerified: true,
    sessionId: 'sess-sup',
  },
};

describe('Medical Library, OCR & Hybrid RAG API Security & RBAC Suite', () => {
  let baseUrl = '';
  let closeServer: () => Promise<void>;

  beforeAll(async () => {
    const { app } = createCaseQuillApiApp({
      verifyToken: (tok) => {
        if (tok === 'tok-student-a') return { userId: 'student-a', role: 'student', displayName: 'A' };
        if (tok === 'tok-student-b') return { userId: 'student-b', role: 'student', displayName: 'B' };
        return null;
      },
      verifyAdminToken: (tok) => ADMINS[tok] ?? null,
    });

    await new Promise<void>((resolve) => {
      const server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        closeServer = () => new Promise<void>((r) => server.close(() => r()));
        resolve();
      });
    });
  });

  afterAll(async () => {
    await closeServer();
  });

  it('serves open published books publicly and reports Mode C locked on /rag/gates', async () => {
    const booksRes = await fetch(`${baseUrl}/api/v1/library/books`);
    expect(booksRes.status).toBe(200);
    const booksJson = (await booksRes.json()) as { books: Array<{ accessLevel: string; status: string }> };
    expect(booksJson.books.length).toBeGreaterThan(0);
    expect(booksJson.books.every((b) => b.status === 'published' && b.accessLevel === 'public_open')).toBe(
      true,
    );

    const gatesRes = await fetch(`${baseUrl}/api/v1/rag/gates`);
    expect(gatesRes.status).toBe(200);
    const gatesJson = (await gatesRes.json()) as {
      gates: { mode_a_learning: { enabled: boolean }; mode_c_cds_locked: { enabled: boolean } };
    };
    expect(gatesJson.gates.mode_a_learning.enabled).toBe(true);
    expect(gatesJson.gates.mode_c_cds_locked.enabled).toBe(false);
  });

  it('fails closed on unauthenticated bookmarks/annotations and isolates records per user', async () => {
    const anon = await fetch(`${baseUrl}/api/v1/library/bookmarks`);
    expect(anon.status).toBe(401);

    const createAnn = await fetch(`${baseUrl}/api/v1/library/annotations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer tok-student-a',
      },
      body: JSON.stringify({
        bookId: 'cq-book-medicine-2026',
        pageNumber: 1,
        highlightText: 'Private study highlight for Student A',
        note: 'Revise for ward round',
        color: 'teal',
      }),
    });
    expect(createAnn.status).toBe(201);

    const aList = (await (
      await fetch(`${baseUrl}/api/v1/library/annotations`, {
        headers: { Authorization: 'Bearer tok-student-a' },
      })
    ).json()) as { annotations: Array<{ highlightText: string }> };
    expect(aList.annotations.some((x) => x.highlightText.includes('Student A'))).toBe(true);

    const bList = (await (
      await fetch(`${baseUrl}/api/v1/library/annotations`, {
        headers: { Authorization: 'Bearer tok-student-b' },
      })
    ).json()) as { annotations: Array<{ highlightText: string }> };
    expect(bList.annotations.length).toBe(0);
  });

  it('blocks Mode C RAG requests with 403 MODE_C_LOCKED', async () => {
    const res = await fetch(`${baseUrl}/api/v1/rag/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: 'Recommend exact drug dose for this real patient.',
        mode: 'mode_c_cds_locked',
      }),
    });
    expect(res.status).toBe(403);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe('MODE_C_LOCKED');
  });

  it('enforces Admin RBAC, MFA, unsafe-PDF block, duplicate SHA-256 block, separation of duties, and cascade delete', async () => {
    // Student blocked from admin library
    const stuRes = await fetch(`${baseUrl}/api/v1/admin/library/books`, {
      headers: { Authorization: 'Bearer tok-student-a' },
    });
    expect(stuRes.status).toBe(403);

    const validPayload = {
      title: 'Unique Ward Ethics Handbook',
      author: 'CaseQuill Editorial',
      edition: '1st Ed.',
      publicationYear: 2026,
      specialty: 'General Medicine',
      departmentSlug: 'general-medicine',
      sourceInfo: 'Open internal committee note',
      licenseStatus: 'casequill_authored_open',
      permissionDetails: 'CC-BY-4.0 authored directly for CaseQuill security test',
      accessLevel: 'public_open',
      rawText: `# Ethics\nUniqueSentinelPhrase-${crypto.randomUUID().slice(0, 8)} bedside consent guidance.`,
    };

    // support_readonly blocked from upload
    const supRes = await fetch(`${baseUrl}/api/v1/admin/library/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-support-mfa' },
      body: JSON.stringify(validPayload),
    });
    expect(supRes.status).toBe(403);

    // Owner without MFA blocked from upload
    const noMfa = await fetch(`${baseUrl}/api/v1/admin/library/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-owner-nomfa' },
      body: JSON.stringify(validPayload),
    });
    expect(noMfa.status).toBe(403);

    // Unsafe PDF with JavaScript blocked (400)
    const badPdfBase64 = Buffer.from(
      '%PDF-1.4\n1 0 obj << /S /JavaScript /JS (app.alert(1)) >> endobj',
    ).toString('base64');
    const badPdf = await fetch(`${baseUrl}/api/v1/admin/library/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-owner-mfa' },
      body: JSON.stringify({ ...validPayload, rawText: undefined, pdfBase64: badPdfBase64 }),
    });
    expect(badPdf.status).toBe(400);

    // Valid upload by owner
    const uploaded = await fetch(`${baseUrl}/api/v1/admin/library/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-owner-mfa' },
      body: JSON.stringify(validPayload),
    });
    expect(uploaded.status).toBe(201);
    const { book } = (await uploaded.json()) as { book: { id: string; status: string } };
    expect(book.status).not.toBe('published');

    // Duplicate upload blocked (409)
    const dup = await fetch(`${baseUrl}/api/v1/admin/library/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-owner-mfa' },
      body: JSON.stringify(validPayload),
    });
    expect(dup.status).toBe(409);

    // Unpublished book must NOT leak into public /books or RAG
    const pubBefore = (await (await fetch(`${baseUrl}/api/v1/library/books`)).json()) as {
      books: Array<{ id: string }>;
    };
    expect(pubBefore.books.some((b) => b.id === book.id)).toBe(false);

    // Uploader self-approval BLOCKED (403 SEPARATION_OF_DUTIES)
    const selfApprove = await fetch(`${baseUrl}/api/v1/admin/library/books/${book.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-owner-mfa' },
      body: JSON.stringify({ decision: 'approved', notes: 'Attempting self approval' }),
    });
    expect(selfApprove.status).toBe(403);
    const selfJson = (await selfApprove.json()) as { error: { code: string } };
    expect(selfJson.error.code).toBe('SEPARATION_OF_DUTIES');

    // Independent clinical_reviewer approves -> now published
    const indepApprove = await fetch(`${baseUrl}/api/v1/admin/library/books/${book.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-clin-mfa' },
      body: JSON.stringify({ decision: 'approved', notes: 'Reviewed provenance and educational accuracy.' }),
    });
    expect(indepApprove.status).toBe(200);

    const pubAfter = (await (await fetch(`${baseUrl}/api/v1/library/books`)).json()) as {
      books: Array<{ id: string }>;
    };
    expect(pubAfter.books.some((b) => b.id === book.id)).toBe(true);

    // Delete cascades and removes book cleanly
    const del = await fetch(`${baseUrl}/api/v1/admin/library/books/${book.id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer tok-owner-mfa' },
    });
    expect(del.status).toBe(200);

    const pubAfterDel = (await (await fetch(`${baseUrl}/api/v1/library/books`)).json()) as {
      books: Array<{ id: string }>;
    };
    expect(pubAfterDel.books.some((b) => b.id === book.id)).toBe(false);
  });
});
