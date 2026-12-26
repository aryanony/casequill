# CaseQuill — Deployment Guide

## Local / Node Server
1. Run `npm install`.
2. Copy `.env.example` to `.env` (never commit secrets).
3. Run `npm run dev` (starts `server.ts` serving Vite SPA + `/api/clinical/*` + `/api/v1/*` on port `3000`).

## Vercel + Supabase Production Path
1. Apply Supabase migrations sequentially in forward order (`0001` through `0005`, review proposed `0006`, then apply `0007_medical_library_ocr_rag_governance.sql`).
2. Run `pgTAP` RLS verification against the staging project confirming cross-user isolation and `mode_c_real_patient_cds = FALSE`.
3. Configure environment secrets strictly in Vercel/Supabase secret managers (zero secrets in frontend `VITE_*` variables).
4. Build API bundle via `npm run build:api` (`api/index.mjs`) and frontend via `npm run build` (`dist/`).
5. Verify `/healthz`, `/readyz`, `/api/v1/library/books`, and `/api/v1/rag/gates` before opening staging QA.
