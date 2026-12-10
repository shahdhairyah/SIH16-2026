# BHU-NEXA Security & Governance Controls

## 1. Authentication & Least-Privilege RBAC
- All authenticated API requests require a verified Firebase ID token sent via `Authorization: Bearer <token>` and validated server-side with `firebase-admin`.
- Newly registered accounts always default to the `citizen` role. Privilege elevation is restricted strictly to `national_super_admin` via audited admin endpoints.
- Server-side `requireRoles([...])` middleware enforces role boundaries on every sensitive workflow transition, award declaration, compensation disbursement, R&R mutation, and governance endpoint.

## 2. Data Privacy & PII Minimization
- Public endpoints (`/api/public/overview`, `/api/public/track`, `/api/public/verify-document/:code`) return aggregated or non-confidential metadata only—never landowner phone numbers, bank details, or private legal files.
- Landowner tables store masked contact/bank representations for demonstration purposes.
- Before invoking Gemini in `/server/ai.ts`, sensitive 12-digit ID-like sequences, 10-digit phone numbers, and bank account digit patterns are automatically redacted.

## 3. Financial Integrity & Auditability
- Compensation disbursement endpoints enforce remaining-balance checks (`amountInr <= totalAssessedInr - disbursedInr`) to prevent accidental over-disbursement or duplicate payouts.
- Critical mutations write append-only records to `audit_logs` capturing actor UID, email, role, action, entity reference, and timestamp.

## 4. Responsible AI Guardrails
- `@google/genai` runs exclusively on the backend (`GEMINI_API_KEY` is never exposed to client bundles).
- AI routes enforce request rate limiting (`25 req / 60s`), Zod input validation, and untrusted-document prompt boundaries.
- AI outputs are explicitly labeled as non-binding decision-support drafts requiring authorized officer verification.
