# CaseQuill Multi-Environment Management Architecture

## 1. Strict Environment Isolation
CaseQuill separates **Development**, **Staging**, and **Production** across independent hostnames, CORS allowlists, databases, and secret stores. Credentials, OAuth clients, and Supabase projects must never be shared across environments.

| Dimension | Development | Staging | Production (Locked / Not Ready) |
| --- | --- | --- | --- |
| **Public Site** | `http://localhost:3001` | `https://staging.casequill.in` | `https://casequill.in` |
| **Clinical PWA** | `http://localhost:3000` | `https://app-staging.casequill.in` | `https://app.casequill.in` |
| **Versioned API** | `http://localhost:3000/api/v1` | `https://api-staging.casequill.in` | `https://api.casequill.in` |
| **Admin Control Plane** | `http://localhost:3000/?surface=admin` | `https://admin-staging.casequill.in` | `https://admin.casequill.in` |
| **Database** | Local in-memory API contract + browser Dexie | Dedicated Staging Supabase (`ap-south-1`, provisional D-05) | Dedicated Production Supabase (blocked until D-05 & legal sign-off) |
| **AI Assistance (Gate 0)** | Locked OFF | Locked OFF | Locked OFF |
| **Extra Mutation Guard** | Audit reason (`>= 8` chars) + MFA | Audit reason (`>= 8` chars) + MFA | Audit reason + MFA + `confirmProduction: true` + `"CONFIRM PRODUCTION CHANGE"` |

## 2. Database Migration Strategy
- `supabase/migrations/0001_initial_core_schema.sql` remains **100% untouched** as the core clinical baseline.
- `supabase/migrations/0002_admin_operations_feedback.sql` is authored as an **additive proposal only (NOT applied remotely)** pending D-13 review and staging Supabase provisioning.
- Destructive schema rollbacks are prohibited; all production changes follow forward-only versioned migrations verified in staging first.
