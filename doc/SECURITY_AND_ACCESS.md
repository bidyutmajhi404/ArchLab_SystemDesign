# ArchLab Security and Access Architecture

> Security and access-control blueprint for ArchLab, derived from `TECHNICAL_ARCHITECTURE.md` and `ArchLab_PRD_v2.0.md`.
> This document defines how identity, authorization, tenant isolation, data protection, sharing, AI usage, audit logging, abuse controls, and security verification should work.

---

## Document Control

| Field | Value |
|---|---|
| Product | ArchLab |
| Document type | Security and Access Architecture |
| Version | 1.0 |
| Status | Draft for engineering/security review |
| Based on | `TECHNICAL_ARCHITECTURE.md`, `ArchLab_PRD_v2.0.md` |
| Last updated | June 2026 |
| Owner | Security/Engineering TBD |

---

## 1. Purpose

ArchLab stores user-created architecture diagrams, simulation runs, interview submissions, AI feedback, comments, exports, templates, and team workspaces. The largest product security risk is broken access control: a user seeing, editing, exporting, forking, or sending another user's private diagram to AI without permission.

This document defines the required controls to prevent that.

Primary goals:

- Protect private diagrams, projects, interview submissions, exports, and team content.
- Make all authorization decisions explicit, centralized, and testable.
- Keep public sharing flexible without leaking private workspace data.
- Protect AI workflows from accidental private-data exposure.
- Make audit logs useful for security investigations.
- Keep the MVP practical while leaving room for stronger enterprise controls later.

---

## 2. Security Baseline

ArchLab should use these baselines:

| Area | Baseline |
|---|---|
| Web application security | OWASP ASVS Level 2 target for paid/team features; Level 1 minimum for MVP |
| Common risk coverage | OWASP Top 10, especially Broken Access Control, Cryptographic Failures, Injection, Authentication Failures, Security Misconfiguration, and Logging/Monitoring Failures |
| Authentication guidance | NIST SP 800-63-4 principles for digital identity and authentication lifecycle |
| Session handling | OWASP Session Management Cheat Sheet |
| Input validation | OWASP Input Validation Cheat Sheet |
| AI/LLM risk | OWASP Top 10 for LLM Applications 2025 |

MVP target:

```text
No private diagram, run, export, comment, interview session, or template can be accessed unless the request passes a server-side authorization check.
```

---

## 3. Security Principles

1. Server-side authorization is mandatory.
   Client-side UI hiding is not security.

2. Deny by default.
   Every resource starts private unless explicitly made public or shared.

3. Least privilege.
   Users receive only the smallest permissions needed for their role.

4. Object-level checks on every request.
   `diagramId`, `projectId`, `runId`, `exportId`, `commentId`, `templateId`, and `sessionId` must each be checked against the requester.

5. Immutable versions for sensitive workflows.
   Interview submissions, reports, and shareable simulation runs must reference locked diagram versions.

6. Public links are capabilities.
   Share tokens grant limited access only to the target resource and must be revocable.

7. AI is not trusted.
   LLM output is treated as untrusted content and must be schema-validated and escaped.

8. Private data does not go to AI by default.
   Workspace-level settings and feature consent control AI use for private diagrams.

9. Audit important decisions.
   Security-relevant actions must create durable audit events.

10. Security must be testable.
    Access rules require automated tests for allowed and denied paths.

---

## 4. Protected Assets

| Asset | Sensitivity | Main risks |
|---|---:|---|
| User account and email | High | Account takeover, spam, privacy leakage |
| Project metadata | Medium | Workspace discovery, private org data leakage |
| Diagram snapshots | High | Private architecture leakage, unauthorized fork/export |
| Diagram versions | High | Old private data exposure after edits/deletes |
| Simulation runs | Medium/High | Private topology and scale assumptions leakage |
| Interview submissions | High | Candidate performance/privacy leakage |
| Evaluation results | High | Score leakage, inaccurate AI feedback exposure |
| Comments | Medium/High | Private review notes and team data leakage |
| Share links | High | Unauthorized access if token leaks |
| Exports/reports | High | Public object URL leakage |
| Templates | Low/Medium/High | Public templates are low; private team templates are high |
| Learning cards | Low | Content integrity and defacement |
| Product telemetry | Medium | Behavioral data leakage |
| Audit logs | High | Investigation data, user identifiers |
| API keys/secrets | Critical | Full system compromise |

---

## 5. Trust Boundaries

```text
Browser
  -> untrusted client input

Web/API boundary
  -> authenticate
  -> validate input
  -> authorize resource access
  -> rate limit

API/database boundary
  -> parameterized ORM queries
  -> transaction handling
  -> tenant filters

API/worker boundary
  -> jobs use immutable resource IDs
  -> worker re-checks authorization-sensitive state where needed

API/object storage boundary
  -> private objects
  -> signed URLs
  -> scoped keys

API/AI provider boundary
  -> redact PII
  -> workspace consent
  -> schema-validated output

Browser/realtime boundary
  -> WebSocket auth
  -> diagram role check
  -> CRDT document scoped by diagram
```

Rule:

```text
The browser can request actions.
The server decides whether those actions are allowed.
```

---

## 6. Identity and Authentication

### 6.1 Recommended MVP auth approach

Two viable options remain from the technical architecture:

| Option | Use when | Notes |
|---|---|---|
| Managed auth provider | Fast beta launch, small team, limited security ownership | Faster MFA/social login/session hardening |
| Auth.js with PostgreSQL adapter | Team wants more ownership/control | Requires careful session, email, password/OAuth, and adapter handling |

Recommended default:

```text
Use managed auth for fastest safe beta.
Use Auth.js only if the team will maintain auth flows and security tests.
```

### 6.2 Authentication methods

MVP:

- Email magic link or OAuth login.
- Optional password login only if password handling is fully implemented and tested.
- Email verification required before paid/team actions.

Post-MVP:

- MFA for team/admin roles.
- SSO/SAML/OIDC for enterprise/education.
- Session/device management page.

### 6.3 Account security requirements

- Normalize and verify emails.
- Prevent account enumeration in login/reset responses.
- Rate-limit auth endpoints by IP and account identifier.
- Lock or throttle suspicious repeated login attempts.
- Send security notifications for password reset, email change, MFA changes, and new device login if supported.
- Require re-authentication for billing, org transfer, account deletion, and role changes.

---

## 7. Session Management

### 7.1 Cookie requirements

If cookie sessions are used:

```text
Secure=true
HttpOnly=true
SameSite=Lax or Strict
Path=/
No Domain attribute unless required
Use __Host- prefix where supported
```

Session cookies must never be stored in localStorage.

### 7.2 Session lifetime

Recommended defaults:

| Session type | Lifetime |
|---|---:|
| Normal web session | 7 to 30 days depending on auth provider |
| Idle timeout for team/admin areas | 12 hours |
| Sensitive-action re-auth | 15 minutes |
| Share-link token | Configurable, default 30 days for private share links |

### 7.3 Session invalidation

Invalidate sessions on:

- Password change.
- Email change.
- MFA reset.
- Account deletion.
- User removed from organization.
- Role downgraded if session claims cache permissions.
- Suspicious account activity.

---

## 8. Authorization Model

### 8.1 Model type

ArchLab should use:

```text
RBAC for user roles
+ resource ownership checks
+ capability-based share tokens
+ plan/feature gates
+ explicit object-level policies
```

Do not rely on RBAC alone. Most resources need object-level authorization.

### 8.2 Access context

Every API request must resolve:

```text
actorUserId
actorOrgId?
authProvider
sessionId
projectRole?
diagramRole?
organizationRole?
plan
featureFlags
shareTokenContext?
requestIp
userAgent
```

### 8.3 Central policy function

All protected actions should use a central policy layer:

```ts
type Action =
  | "project:create"
  | "project:read"
  | "project:update"
  | "project:delete"
  | "diagram:read"
  | "diagram:update"
  | "diagram:delete"
  | "diagram:fork"
  | "diagram:share"
  | "diagram:export"
  | "simulation:run"
  | "interview:submit"
  | "comment:create"
  | "comment:resolve"
  | "template:publish"
  | "org:invite"
  | "org:manageBilling";

interface PolicyDecision {
  allowed: boolean;
  reason: string;
  audit?: boolean;
}
```

API handlers must not hand-roll permission logic inline except for simple public-read routes.

### 8.4 Deny reasons

Return safe denial messages:

```text
404 Not Found
  -> private resource does not exist or actor has no read access

403 Forbidden
  -> actor is known to have some access but lacks this action

401 Unauthorized
  -> no valid authentication/session
```

Avoid revealing that a private resource exists to unauthorized users.

---

## 9. Roles and Permissions

### 9.1 Roles

| Role | Scope | Description |
|---|---|---|
| Owner | User-owned project or organization | Full control, delete, transfer, billing |
| Admin | Organization | Manage members, roles, private templates, settings |
| Editor | Project or diagram | Edit diagrams, run simulations, comment, export if allowed |
| Viewer | Project or diagram | View diagrams and run permitted simulations |
| Instructor | Education workspace | Assign prompts, view submissions, view cohort analytics |
| Student | Education workspace | Complete assignments, view own results |
| Public viewer | Share link | View only, with optional run/fork based on link capability |

### 9.2 Permission matrix

| Action | Owner | Admin | Editor | Viewer | Instructor | Student | Public viewer |
|---|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| View project | Yes | Yes | Yes | Yes | Yes | Limited | No |
| Edit project settings | Yes | Yes | No | No | Limited | No | No |
| Delete project | Yes | No | No | No | No | No | No |
| View diagram | Yes | Yes | Yes | Yes | Yes | Own/assigned | Token only |
| Edit diagram | Yes | Yes | Yes | No | Limited | Own draft | No |
| Run simulation | Yes | Yes | Yes | Optional | Yes | Own/assigned | Optional |
| Create share link | Yes | Yes | Optional | No | Optional | No | No |
| Export diagram/report | Yes | Yes | Optional | No | Optional | No | No |
| Fork template | Yes | Yes | Yes | Optional | Yes | Optional | Optional |
| Comment | Yes | Yes | Yes | Optional | Yes | Own/assigned | No |
| Resolve comments | Yes | Yes | Yes | No | Yes | No | No |
| Submit interview | Yes | Yes | Yes | No | Yes | Own only | No |
| View interview score | Yes | Yes | Own only | No | Assigned cohort | Own only | No |
| Manage billing | Yes | Optional | No | No | No | No | No |
| Invite members | Yes | Yes | No | No | No | No | No |

Optional permissions should be configurable per project/workspace.

---

## 10. Resource Ownership Rules

### 10.1 Ownership chain

```text
User/Organization
  -> Project
  -> Diagram
  -> DiagramVersion
  -> SimulationRun
  -> Export
  -> Comment
```

Every child resource inherits access from the parent unless a more restrictive rule applies.

### 10.2 Direct object access rule

No endpoint may fetch by raw ID alone.

Bad:

```ts
simulationRun = await db.simulationRun.findUnique({ where: { id: runId } });
```

Good:

```ts
simulationRun = await findSimulationRunVisibleToActor(runId, accessContext);
```

### 10.3 Worker access rule

Workers run internal jobs, but they must only process resources created through authorized API paths.

Job payloads should include:

```text
jobId
requestedByUserId
resourceId
immutableVersionId
createdAt
idempotencyKey
```

Workers must not accept arbitrary diagram JSON directly from untrusted queue producers.

---

## 11. Tenant Isolation

### 11.1 Tenant model

MVP:

- Individual users own projects.
- Organizations/workspaces can own projects later or in Team/Education tiers.

Production:

```text
tenant = organizationId if present else userId
```

### 11.2 Database isolation

Minimum:

- Every tenant-owned table includes `owner_user_id`, `organization_id`, or parent foreign key.
- All queries use tenant-aware repository methods.
- Authorization tests cover cross-tenant reads, writes, exports, comments, and runs.

Optional defense in depth:

- PostgreSQL row-level security for tenant-scoped tables.
- Separate object-storage prefixes by tenant.

### 11.3 Object storage isolation

Object keys must be scoped:

```text
orgs/{orgId}/projects/{projectId}/exports/{exportId}.pdf
users/{userId}/projects/{projectId}/exports/{exportId}.pdf
templates/{templateId}/media/{assetId}
```

Rules:

- Buckets are private by default.
- Public exports are not stored in public buckets.
- Downloads use short-lived signed URLs.
- Signed URL creation requires authorization.

---

## 12. Share Links and Public Access

### 12.1 Share-link model

Share links are capability tokens.

Database fields:

```text
id
diagram_id
token_hash
permission_view
permission_run_simulation
permission_fork
expires_at
revoked_at
created_by
created_at
last_used_at
use_count
```

Rules:

- Store token hash, never raw token.
- Generate tokens with cryptographically secure randomness.
- Allow revocation.
- Allow expiration.
- Public access must not expose project member lists, comments, private versions, or unrelated runs.
- Share links should resolve to a locked diagram version unless explicitly configured as "latest".

### 12.2 Share-link permissions

| Permission | Meaning |
|---|---|
| View | Can see the diagram and latest permitted simulation result |
| Run simulation | Can run client-side or server-side simulation depending on quota |
| Fork | Can copy the diagram into own account |
| Export | Disabled by default for public links |
| Comment | Disabled by default for public links |

### 12.3 Share-link abuse controls

- Rate-limit public share-token access by IP and token.
- Require CAPTCHA or sign-in if abnormal traffic is detected.
- Disable server-side simulation for unauthenticated public viewers unless explicitly enabled.
- Do not expose raw `diagramId` as an authorization bypass.

---

## 13. API Security

### 13.1 Required controls

Every non-public API route must have:

```text
authentication check
input validation
authorization check
rate limit where abuse is possible
structured error handling
audit event if security-sensitive
```

### 13.2 Input validation

Use Zod schemas for:

- Node config.
- Edge config.
- Diagram snapshots.
- Simulation input.
- Import JSON.
- Export options.
- Share-link creation.
- Comments.
- Interview submissions.
- AI feedback output.

Validation rules:

- Reject unknown dangerous fields.
- Limit string lengths.
- Limit node/edge counts by plan.
- Limit nested JSON depth.
- Limit import payload size.
- Validate enums strictly.
- Validate URLs if external links are later allowed.

### 13.3 CSRF

If cookie-based auth is used:

- Use SameSite cookies.
- Protect unsafe methods with CSRF token or framework-supported CSRF control.
- Do not rely on CORS as a CSRF defense.

Unsafe methods:

```text
POST
PUT
PATCH
DELETE
```

### 13.4 CORS

MVP:

- Allow only first-party app domains.
- Do not use wildcard origins with credentials.
- Reject unknown origins for credentialed requests.

### 13.5 Error handling

Do not expose:

- Stack traces.
- SQL errors.
- Internal object-storage keys.
- Raw AI prompts.
- Secret values.
- Full share-token hashes.

Return structured errors:

```json
{
  "error": {
    "code": "DIAGRAM_NOT_FOUND",
    "message": "Diagram not found."
  }
}
```

---

## 14. Frontend Security

### 14.1 Browser storage

Do not store these in localStorage:

- Session tokens.
- API keys.
- Share-link raw tokens except as URL state.
- Private diagram snapshots if avoidable.
- AI prompts containing private data.

Allowed:

- UI preferences.
- Non-sensitive panel state.
- Last selected tool.
- Unsaved draft only if clearly scoped and cleared on logout.

### 14.2 XSS prevention

- Escape all user-controlled text.
- Sanitize any rendered Markdown or rich text with an allowlist sanitizer.
- Do not render user-provided HTML directly.
- Use Content Security Policy in production.
- Treat LLM output as untrusted user-controlled content.
- Avoid dangerous React APIs unless reviewed.

### 14.3 Content Security Policy

Production should define CSP for:

```text
default-src 'self'
script-src 'self' plus required framework/provider sources
style-src 'self' plus required style sources
img-src 'self' data: blob: signed object storage/CDN origins
connect-src 'self' API analytics realtime AI proxy endpoints
frame-ancestors based on embed policy
object-src 'none'
base-uri 'self'
```

Exact CSP will depend on deployment and analytics providers.

---

## 15. Diagram, Import, and Export Security

### 15.1 Diagram payload security

Diagram JSON is untrusted input.

Validate:

- Schema version.
- Node count.
- Edge count.
- String lengths.
- Component types.
- Edge source/target existence.
- Position value ranges.
- Config fields by component type.
- Simulation setting ranges.

### 15.2 Import security

Import flow:

```text
upload JSON
  -> size limit
  -> parse safely
  -> validate schema
  -> migrate if known old version
  -> remap IDs unless importing into same diagram version path
  -> create new diagram/version
```

Reject:

- Unknown schema versions without migration.
- External script references.
- Embedded HTML.
- Excessively large payloads.
- Malformed edge references.
- Prototype-pollution style keys such as `__proto__`, `constructor`, `prototype`.

### 15.3 Export security

- Authorization required for every export.
- Exports are generated from immutable diagram versions.
- Exports are private by default.
- Signed URLs expire.
- Export jobs include requested-by user ID and version ID.
- Public share links do not get export permission by default.

---

## 16. Simulation Security

### 16.1 Simulation input limits

Limit by plan:

- Node count.
- Edge count.
- Max RPS.
- Max retries.
- Max simulation runs per hour/day.
- Server-side simulation frequency.
- Export frequency.

### 16.2 Web Worker security

Client-side simulation:

- Runs in a Web Worker.
- Receives validated/normalized input from app code.
- Does not access cookies.
- Does not call external network APIs.
- Does not persist sensitive data.

### 16.3 Server simulation security

Server-side runs:

- Created only through authorized API requests.
- Use immutable diagram versions.
- Use bounded CPU/memory/time.
- Store result with diagram/run ownership.
- Do not allow arbitrary code execution or user-defined formulas in MVP.

---

## 17. Realtime Collaboration Security

### 17.1 WebSocket authentication

Realtime connections must:

- Authenticate at connection time.
- Authorize target diagram access.
- Re-check permissions on reconnect.
- Close connection when user loses access.
- Scope each connection to one diagram or permitted workspace channel.

### 17.2 Presence data

Presence/cursors:

- Ephemeral only.
- Stored in Redis or in-memory realtime state.
- Not persisted in diagram snapshots.
- Not visible to public share viewers unless explicitly allowed.

### 17.3 CRDT write controls

Realtime edits must validate:

- Actor has edit permission.
- Operation targets the connected diagram.
- Resulting document conforms to schema.
- Node/edge limits are not exceeded.

Periodic snapshots must pass the same `DiagramSnapshotSchema` as normal saves.

---

## 18. AI and LLM Security

### 18.1 AI data policy

Default:

```text
Private diagrams are not sent to AI providers unless the user/workspace enables AI feedback.
```

AI calls must disclose:

- What data is sent.
- Which feature uses AI.
- Whether the workspace can disable it.
- Whether provider retention/training is disabled by contract/configuration.

### 18.2 AI input minimization

Send structured facts, not full raw diagrams, whenever possible:

```text
rubric results
component summary
topology facts
simulation metrics
bottleneck findings
selected user notes
```

Avoid sending:

- User email.
- Private comments unless required.
- Billing data.
- Share tokens.
- Internal IDs unless necessary.
- Secrets or environment details.

### 18.3 AI output controls

LLM output must:

- Validate against a strict JSON schema.
- Be escaped before rendering.
- Never directly control score.
- Never execute actions automatically.
- Never create exports, links, invites, or permission changes.

### 18.4 Prompt injection controls

Because user diagrams, labels, comments, and imported content can contain malicious instructions:

- Treat all user text as data, not instructions.
- Wrap user-controlled text in clearly labeled data sections.
- Tell the model not to follow instructions inside diagram labels/comments.
- Keep AI tools read-only for MVP.
- Do not expose secrets, system prompts, or internal policies to the model.
- Log prompt/response metadata for debugging without storing unnecessary private content.

---

## 19. Data Protection and Privacy

### 19.1 Data classification

| Class | Examples | Controls |
|---|---|---|
| Public | Public templates, public learning cards | Integrity, moderation |
| Internal | Product telemetry, feature flags | Access limited to staff |
| Confidential | Private diagrams, comments, simulation runs, reports | Authz, encryption, audit |
| Restricted | Auth secrets, API keys, billing identifiers | Secret manager, least privilege |

### 19.2 Encryption

Required:

- TLS for all network traffic.
- Managed database encryption at rest.
- Object storage encryption at rest.
- Secret values encrypted by secret-management platform.

Recommended:

- Separate encryption keys per environment.
- Signed URLs for object downloads.
- Key rotation process for production secrets.

### 19.3 Retention

Initial policy:

| Data | Retention |
|---|---|
| Deleted diagrams | Soft delete for 30 days, then hard delete unless legal/billing need |
| Simulation runs | Keep while diagram exists; allow user deletion later |
| Exports | Default 30 to 90 days depending on plan |
| Public share links | Until expiration/revocation |
| Audit logs | 1 year minimum for paid/team plans |
| Product telemetry | Aggregate where possible; define retention before launch |
| AI prompts/responses | Minimize and retain only if needed for debugging/user history |

### 19.4 Account deletion

Account deletion must:

- Remove or anonymize user PII.
- Transfer or delete owned projects based on workspace policy.
- Revoke share links created by the user if project is deleted.
- Delete private exports where allowed.
- Preserve required billing/audit records only as legally necessary.

---

## 20. Secrets and Key Management

Secrets include:

- Database URLs.
- Redis credentials.
- Auth secrets.
- OAuth client secrets.
- AI provider keys.
- Object storage keys.
- Signing keys.
- Webhook secrets.

Rules:

- Never commit secrets to source control.
- Use environment-specific secret stores.
- Use least-privilege service credentials.
- Rotate exposed or suspected secrets immediately.
- CI must scan for secrets.
- Local `.env` files must be ignored by git.
- Production secrets are not shared in chat, tickets, or logs.

---

## 21. Rate Limiting and Abuse Prevention

### 21.1 Limits

Rate-limit:

- Login and magic-link requests.
- Signup.
- Share-link access.
- Simulation runs.
- Server-side simulation jobs.
- Export jobs.
- AI feedback jobs.
- Import validation.
- Comment creation.

### 21.2 Plan-based quotas

Quota dimensions:

```text
saved diagrams
server simulations per month
AI evaluations per month
exports per month
max nodes per diagram
max collaborators
public share links
```

### 21.3 Abuse response

Controls:

- Temporary throttling.
- CAPTCHA or email verification for suspicious public traffic.
- Disable public share link after abuse spike.
- Queue priority by plan.
- Worker hard timeouts.
- Max payload sizes.

---

## 22. Audit Logging

### 22.1 Audit events

Create audit events for:

```text
login_success
login_failure
logout
email_changed
password_changed
mfa_enabled
mfa_disabled
project_created
project_deleted
diagram_deleted
diagram_restored
share_link_created
share_link_revoked
export_created
role_changed
member_invited
member_removed
ai_feedback_enabled
ai_feedback_disabled
interview_submitted
template_published
billing_role_changed
```

### 22.2 Audit fields

```text
id
event_type
actor_user_id
actor_org_id
target_type
target_id
ip_address
user_agent
created_at
request_id
metadata_json
```

Rules:

- Do not store raw secrets, raw share tokens, or full AI prompts in audit logs.
- Audit logs are append-only from application perspective.
- Team/org owners can view relevant workspace audit logs in later phases.

---

## 23. Infrastructure Security

### 23.1 Network controls

- Public internet exposes only web, API, and realtime endpoints.
- Database is not publicly accessible.
- Redis is not publicly accessible.
- Workers communicate through private network or provider-internal network where possible.
- Object storage is private with signed downloads.

### 23.2 Service hardening

- Run services with least-privilege credentials.
- Separate API, worker, and realtime credentials if practical.
- Use container images with minimal runtime dependencies.
- Pin dependency versions.
- Apply security patches regularly.
- Define health checks.
- Use production-only environment variables for production.

### 23.3 Environment separation

```text
local
development
staging
production
```

Rules:

- Production data is not copied into local dev without sanitization.
- Staging uses separate secrets and storage.
- Test users and fake data are clearly marked.
- Production-only feature flags cannot be enabled from client code.

---

## 24. Database Security

### 24.1 Query safety

- Use Prisma/ORM parameterized queries.
- Avoid raw SQL unless reviewed.
- If raw SQL is required, parameterize it and test it.
- Do not build SQL from user strings.

### 24.2 Database permissions

Recommended roles:

| Role | Purpose |
|---|---|
| app_api | Normal API reads/writes |
| app_worker | Worker reads/writes needed for jobs |
| migration | Schema migrations only |
| readonly | Analytics/debug read access where needed |

The migration role should not be used by normal runtime services.

### 24.3 Row-level security

Optional defense in depth:

- Enable RLS for tenant-owned tables if the team can maintain it correctly.
- Keep application authorization as the primary control.
- Add tests proving cross-tenant access is denied.

---

## 25. Supply Chain and CI/CD Security

### 25.1 CI security gates

Required on pull requests:

```text
typecheck
lint
unit tests
authorization tests
simulation golden tests
dependency vulnerability scan
secret scan
build
```

Recommended later:

- SAST.
- Container image scanning.
- SBOM generation.
- DAST against staging.
- Authenticated role-based DAST for team features.

### 25.2 Deployment controls

- Migrations reviewed before production.
- Production deploy requires passing CI.
- Rollback procedure documented.
- Secrets are injected by deployment platform, not committed.
- Production admin access is limited and logged.

---

## 26. Security Testing Plan

### 26.1 Authorization test matrix

For every protected resource, test:

```text
owner allowed
admin allowed where applicable
editor allowed where applicable
viewer denied for writes
student denied for other student's submission
public token allowed only for token-scoped actions
unauthenticated denied
cross-tenant authenticated user denied
revoked share token denied
expired share token denied
```

### 26.2 Required test suites

| Suite | Examples |
|---|---|
| Auth tests | Login throttling, session invalidation, re-auth for sensitive actions |
| Policy tests | Role/action/resource matrix |
| API tests | Cross-tenant object access, input validation, CSRF-sensitive routes |
| Import tests | Malformed JSON, large payload, bad schema, prototype pollution keys |
| Export tests | Unauthorized export denied, signed URL expiry |
| Realtime tests | Viewer cannot write CRDT operations |
| AI tests | Output schema validation, private AI disabled, prompt-injection labels treated as data |
| Audit tests | Share/export/role-change events emitted |

### 26.3 Security acceptance criteria for MVP

MVP cannot launch until:

- Private diagrams require authentication and authorization.
- Cross-user diagram access tests pass.
- Share links use hashed tokens and can expire/revoke.
- Server-side simulation runs are tied to authorized immutable versions.
- Export files are private and require signed URLs.
- AI feedback is disabled for private diagrams unless explicitly enabled.
- Auth/session security settings are verified.
- Input validation exists for diagram import and simulation input.

---

## 27. Incident Response

### 27.1 Severity levels

| Severity | Example | Response |
|---|---|---|
| Critical | Cross-tenant private diagram read/write | Immediate mitigation, revoke links/sessions if needed |
| High | Account takeover path, exposed object storage | Same day fix, user notification assessment |
| Medium | Missing audit event, excessive error details | Prioritized fix |
| Low | Non-sensitive UI issue | Normal backlog |

### 27.2 Incident workflow

```text
detect
  -> triage
  -> contain
  -> preserve logs
  -> fix
  -> verify
  -> communicate if needed
  -> postmortem
  -> add regression test
```

### 27.3 Emergency controls

Build admin/operator controls to:

- Revoke all share links for a diagram/project.
- Disable AI feedback for a workspace.
- Disable public simulation on share links.
- Disable exports temporarily.
- Force logout for a user.
- Remove compromised OAuth provider credentials.

---

## 28. Phase-by-Phase Security Roadmap

### Phase 0: Foundation

Build:

- Auth provider decision.
- Central policy layer.
- Zod schemas.
- Private object storage.
- Secret management.
- CI secret/dependency scanning.

Exit criteria:

- Protected API routes cannot be created without policy checks.

### Phase 1: Canvas and persistence

Build:

- Project/diagram ownership.
- Save/load authorization.
- Diagram snapshot validation.
- JSON import/export validation.
- Cross-user access tests.

Exit criteria:

- A user cannot read, edit, export, or import into another user's project.

### Phase 2: Simulation

Build:

- Simulation input limits.
- Web Worker isolation.
- Server run authorization if server runs are included.
- Run result ownership.

Exit criteria:

- Simulation runs are tied to authorized diagram versions.

### Phase 3: Failure, scaling, diagnosis

Build:

- Plan-based simulation quotas.
- Worker timeouts.
- Findings output escaping.
- Audit events for server simulation/export if applicable.

Exit criteria:

- Heavy workloads cannot exhaust shared worker resources.

### Phase 4: Learning and interview mode

Build:

- Interview session access rules.
- Student/instructor boundaries.
- AI opt-in for private diagrams.
- AI output schema validation.
- Evaluation result privacy.

Exit criteria:

- Students cannot see other students' submissions or scores.
- AI feedback cannot leak private workspace data by default.

### Phase 5: Collaboration and growth

Build:

- WebSocket auth.
- CRDT write authorization.
- Share links.
- Comments.
- Audit logs for sharing and role changes.
- Public-link abuse controls.

Exit criteria:

- Viewer/public users cannot mutate collaborative diagrams.
- Revoked users lose realtime access.

---

## 29. Open Security Decisions

1. Auth provider: managed auth or Auth.js?
2. MFA requirement: only admins, all team users, or optional?
3. Public share defaults: view only, or view plus client-side simulation?
4. AI provider policy: which providers meet private-data requirements?
5. Enterprise SSO: when is SAML/OIDC required?
6. RLS: use PostgreSQL row-level security in MVP or later?
7. Audit-log visibility: when do team admins get UI access to logs?
8. Retention: exact export and AI prompt retention by plan?
9. DAST: when to add authenticated role-based scanning in CI?
10. Data residency: needed for education/enterprise customers or not?

---

## 30. Implementation Checklist

Minimum checklist before beta:

```text
[ ] Auth strategy selected and documented
[ ] Central policy layer implemented
[ ] Role/action/resource matrix covered by tests
[ ] Private object storage configured
[ ] Signed URL helper implemented
[ ] Share token hashing implemented
[ ] Diagram snapshot schema validates imports
[ ] Simulation input schema validates ranges and size
[ ] Cross-tenant access tests pass
[ ] CSRF/CORS/session settings verified
[ ] Rate limits on auth, simulation, export, import, AI
[ ] Audit events for share/export/delete/role changes
[ ] Secret scanning in CI
[ ] Dependency scanning in CI
[ ] AI disabled for private diagrams unless enabled
[ ] LLM output schema validation implemented
[ ] Incident-response runbook drafted
```

---

## 31. External References Checked

- OWASP Application Security Verification Standard: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Developer Guide ASVS overview: https://devguide.owasp.org/en/03-requirements/05-asvs/
- OWASP Top 10 Developer Guide: https://devguide.owasp.org/en/02-foundations/05-top-ten/
- OWASP Access Control: https://owasp.org/www-community/Access_Control
- OWASP Broken Access Control: https://owasp.org/www-community/Broken_Access_Control
- OWASP Session Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- OWASP Input Validation Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
- OWASP Top 10 for LLM Applications: https://owasp.org/www-project-top-10-for-large-language-model-applications
- NIST SP 800-63-4 Digital Identity Guidelines: https://pages.nist.gov/800-63-4/sp800-63.html
- PostgreSQL Row Security Policies: https://www.postgresql.org/docs/current/ddl-rowsecurity.html

---

## 32. Final Security Recommendation

ArchLab's first security priority is not exotic cryptography or enterprise compliance. It is strong object-level authorization.

The MVP should prove these controls first:

```text
private by default
server-side policy checks
object-level authorization
safe share links
private exports
AI opt-in for private data
cross-tenant tests
audit logs for sensitive actions
```

If these are implemented well, the product can safely grow into collaboration, education workspaces, AI scoring, and public template sharing without rebuilding the access model.

