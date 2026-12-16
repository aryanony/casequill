# Subprocessor Register (Phase 1 — Local Prototype)

> **Current Phase 1 Data Flow:** Zero user case content is transmitted to any external subprocessor. All prototype data remains in the user's local browser IndexedDB.

| Provider | Purpose | Receives Case Content? | Region | DPA / Review Status | Phase Enabled |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Supabase** *(planned)* | Managed PostgreSQL + Auth + RLS | Yes (once remote sync enabled) | TBD (Decision D-05) | Not provisioned / Review pending | Phase 2–3 |
| **Vercel / Cloudflare** *(planned)* | Web hosting for `apps/site` & `apps/app` | Transport only for API/app | TBD (Decision D-05) | Review pending | Phase 5 |
| **Commercial AI Provider** *(deferred)* | Optional wording polish only (max 2 providers) | **No — Disabled (Gate 0)** | TBD | Blocked pending Gate 1 DPA & zero-retention review | Phase 6 (only if approved) |
| **Payment Gateway (Razorpay / Cashfree)** *(deferred)* | Future paid plans | **No** | India | Blocked pending willingness-to-pay & legal/GST review | Post-MVP |
