# CaseQuill — Staging Load & Abuse Resilience Test Report (Stage 8)

**Date:** 2026-12-16  
**Local Express `/api/v1` Concurrency Benchmark:** `PASS` (`tests/load/api-concurrency.test.ts`, 3/3 passed)  
**Remote Staging Supabase + Hosted API Load Test:** `BLOCKED` (awaiting deployed staging Supabase + staging API host)

---

## 1. Local Express `/api/v1` Measured Benchmark Results

Executed via `npm run test:load` (`vitest run tests/load/api-concurrency.test.ts`) against an ephemeral single-process local Node.js/Express `/api/v1` instance using 100% synthetic data:

### 1.1 50 Simultaneous Synthetic Users (`Promise.all`)
Each of 50 simultaneous accounts executed: `POST /api/v1/cases` -> `PUT /api/v1/cases/:id/facts/exam.vital_bp` -> `POST /api/v1/cases/:id/outputs/compose` -> `GET /api/v1/cases` + cross-user isolation probe.

| Metric | Measured Result |
| --- | --- |
| Concurrent Synthetic Users | `50` |
| Total Timed Core Write/Compose Operations | `150` |
| Success Rate | `100%` (`150 / 150`) |
| Cross-User Data Leaks | `0` |
| Lost Acknowledged Writes | `0` |
| p50 Latency | `52.29 ms` |
| p95 Latency | `1097.19 ms` (event-loop queueing under simultaneous 50-user spike in single-thread Node container) |
| p99 Latency | `1142.19 ms` |
| Max Latency | `1152.20 ms` |

### 1.2 100-Request Single-Account Burst & Rate Limiting
Configured per-account sliding-window limit (`rateLimitMax: 45` / 60s) against `GET /api/v1/cases` after 4 prior calls on `load-token-user-50`:

| Metric | Measured Result |
| --- | --- |
| Burst Requests | `100` |
| HTTP `200 OK` | `41` |
| HTTP `429 RATE_LIMITED` | `59` |
| HTTP `5xx` Server Errors | `0` |

### 1.3 Operational & Input Abuse Resilience

| Probe | Expected | Measured | Status |
| --- | --- | --- | --- |
| `GET /healthz` | `200 { status: "ok" }` | `200` | `PASS` |
| `GET /readyz` (healthy DB) | `200 { status: "ready" }` | `200` | `PASS` |
| `GET /readyz` (simulated DB outage) | `503` | `503` | `PASS` |
| `GET /api/v1/status` | `200` with `aiPolicy.enabled: false` | `200` | `PASS` |
| Malformed JSON body | `400 MALFORMED_JSON` | `400` | `PASS` |
| Oversized payload (~300 KB > 256 KB cap) | `413 PAYLOAD_TOO_LARGE` | `413` | `PASS` |
| Maintenance mode write guard | `503` on writes, `200` on reads | `503` / `200` | `PASS` |

---

## 2. Explicit Scope Boundary

The numbers above measure **local Node.js/Express application contract concurrency** in memory — NOT remote PostgreSQL connection pooling, Supabase Auth latency, TLS termination, or CDN edge routing. Remote staging load testing against deployed `https://api-staging.casequill.in` + staging Supabase remains **`BLOCKED`** until staging infrastructure is provisioned.
