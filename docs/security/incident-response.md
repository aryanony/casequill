# Security & Privacy Incident Response Runbook

**Status:** Pre-launch operational runbook (requires owner assignment prior to production launch).

## 1. Severity Classification
- **SEV-1 (Critical):** Suspected unauthorized cross-user access, credential/service-role key exposure, or inadvertent storage/leakage of identifiable patient data.
- **SEV-2 (High):** Service worker caching sensitive responses, authentication bypass, or unexpected external transmission of clinical draft text.
- **SEV-3 (Medium):** Rate-limit bypass, non-sensitive metadata exposure, or dependency vulnerability with known exploit path.

## 2. Immediate Containment Steps
1. Preserve request IDs (`X-Request-Id`) and non-payload audit metadata (`audit_events`); never copy clinical text into incident tickets.
2. Rotate compromised secrets immediately (Supabase anon/service-role keys, JWT secrets, deployment tokens).
3. If an AI provider were ever enabled post-MVP, execute `docs/operations/provider-kill-switch.md` immediately.
4. For client-side caching defects, bump `CACHE_NAME` in `public/sw.js` and deploy an invalidating worker.

## 3. Notification & Legal Escalation
- Notify legal counsel (`D-02` / `D-06`) for DPDP Act / CERT-In breach assessment timelines (within 6 hours for reportable cyber incidents under CERT-In directions once operating publicly in India).
- Communicate plainly to affected users with concrete remediation steps (e.g., sign out, clear local browser storage).

## 4. Post-Incident Review
- Add an automated regression test in `tests/security/` before closing the incident ticket.
- Document root cause, blast radius, and preventive control changes without storing sensitive payloads.
