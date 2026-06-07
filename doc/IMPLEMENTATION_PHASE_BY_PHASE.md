# ArchLab Implementation Plan Phase by Phase

> Execution roadmap for building ArchLab from the PRD, Technical Architecture, and Security and Access Architecture.
> This document explains what to build, in what order, with dependencies, validation gates, and exit criteria.

---

## Document Control

| Field | Value |
|---|---|
| Product | ArchLab |
| Document type | Implementation Plan |
| Version | 1.0 |
| Status | Draft for execution planning |
| Based on | `ArchLab_PRD_v2.0.md`, `TECHNICAL_ARCHITECTURE.md`, `SECURITY_AND_ACCESS.md` |
| Last updated | June 2026 |
| Owner | Engineering/Product TBD |

---

## 1. Objective

Build ArchLab in controlled phases so the team proves the core product loop before adding advanced modules.

Core loop:

```text
design -> simulate -> break -> observe -> fix -> learn
```

Implementation priority:

```text
1. Build a stable engineering foundation.
2. Build the visual architecture editor.
3. Build the deterministic simulation engine.
4. Add failure/scaling/bottleneck diagnosis.
5. Add learning and interview evaluation.
6. Add collaboration, sharing, exports, cost estimator, and community growth features.
```

---

## 2. Planning Assumptions

These assumptions keep the plan concrete:

| Area | Assumption |
|---|---|
| Team | 1 product owner, 1 designer, 2 frontend engineers, 1 backend engineer, 1 simulation/backend engineer, 1 QA/security-minded engineer |
| Stack | TypeScript, Next.js, React Flow, PostgreSQL, Prisma, Redis, BullMQ, Web Worker simulation, REST API |
| Delivery style | 2-week sprints |
| MVP target | Working canvas plus credible client-side simulation and bottleneck feedback |
| AI | Not used for canonical scoring; only narrative feedback after deterministic checks |
| Collaboration | Designed for later, not blocking MVP |
| Security | Object-level authorization is required before private beta |

If the team is smaller, keep the same phase order but reduce scope inside each phase.

---

## 3. Phase Summary

| Phase | Name | Primary outcome | Suggested duration | Launch value |
|---|---|---|---:|---|
| 0 | Engineering Foundation | Repo, CI, auth skeleton, DB, policy layer | 1-2 sprints | Team can build safely |
| 1 | Canvas and Persistence | Users can create, edit, save, reload diagrams | 2-3 sprints | First usable product shell |
| 2 | Simulation Core | Diagrams produce metrics in under 3 seconds | 3-4 sprints | Core differentiator appears |
| 3 | Break and Diagnose | Failures, scaling, bottleneck findings | 3-4 sprints | Product becomes a lab |
| 4 | Learn and Evaluate | Templates, learning cards, interview scoring | 3-4 sprints | Candidate/education value |
| 5 | Collaborate and Grow | Sharing, realtime, export/import, cost, community | 4-6 sprints | Team and growth features |

Recommended beta:

```text
Private alpha: end of Phase 2
Private beta: end of Phase 3
Public beta: end of Phase 4
Paid/team beta: during Phase 5
```

---

## 4. Global Definition of Done

Every phase must satisfy:

```text
[ ] Requirements are mapped to PRD modules
[ ] API contracts are documented
[ ] Database migrations are reviewed
[ ] Zod validation exists for external inputs
[ ] Object-level authorization exists for protected resources
[ ] Unit tests pass
[ ] Integration tests pass for core flows
[ ] Playwright smoke flow passes where UI exists
[ ] Security gates for the phase pass
[ ] Observability events/logs exist for key actions
[ ] Feature flags protect incomplete features
[ ] Product owner accepts the phase demo
```

Do not move to the next phase if the current phase fails its exit criteria.

---

## 5. Workstreams

Each phase is split across these workstreams:

| Workstream | Responsibility |
|---|---|
| Product | Requirements, acceptance criteria, priority decisions |
| Design | UX flows, screens, interaction states, responsive behavior |
| Frontend | Next.js app, canvas, UI, local state, Web Worker integration |
| Backend | REST API, auth, persistence, workers, jobs |
| Simulation | `sim-core`, topology, queueing, failure model, rules |
| Security | access policies, tenant isolation, share controls, audit logs |
| QA | unit, integration, Playwright, regression, performance tests |
| DevOps | CI/CD, environments, secrets, observability, backups |
| Content | learning cards, templates, interview prompts |

---

## 6. Phase 0: Engineering Foundation

### 6.1 Goal

Create the technical base so product features can be built consistently and safely.

### 6.2 Build scope

| Area | Tasks |
|---|---|
| Monorepo | Create `apps/web`, `apps/api`, `apps/worker`, `packages/*` |
| Tooling | TypeScript, ESLint, Prettier, Vitest, Playwright, Turborepo |
| Local dev | Docker Compose for PostgreSQL, Redis, MinIO/object storage emulator |
| Database | Prisma setup, first migrations, seed data |
| API | REST skeleton, health endpoint, request ID middleware, error format |
| Web | Next.js shell, app layout, auth pages placeholder, dashboard placeholder |
| Auth | Select auth provider, implement session skeleton |
| Authorization | Central policy function and access context shape |
| Security | secret management, CORS/CSRF plan, private object storage defaults |
| CI/CD | Pull request pipeline: install, typecheck, lint, tests, build |
| Observability | Sentry/OpenTelemetry placeholders, structured logging |

### 6.3 Required packages

```text
packages/schemas
packages/config
packages/ui
packages/api-client
packages/test-fixtures
```

### 6.4 Backend tasks in order

1. Initialize API app.
2. Add `/health` endpoint.
3. Add structured error handler.
4. Add request ID middleware.
5. Add Prisma schema and migration workflow.
6. Add user/session placeholder model.
7. Add central `authorize(action, resource, context)` interface.
8. Add basic audit-event table.

### 6.5 Frontend tasks in order

1. Initialize Next.js app.
2. Add global layout and design tokens.
3. Add basic dashboard route.
4. Add typed API client wrapper.
5. Add auth/session UI placeholder.
6. Add reusable UI primitives.

### 6.6 Security gates

```text
[ ] No secrets in git
[ ] CI secret scan enabled
[ ] API denies protected routes without auth
[ ] CORS locked to known app origins
[ ] Cookie/session strategy documented
[ ] Central policy interface exists
```

### 6.7 Validation

```text
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
docker compose up
GET /health returns 200
```

### 6.8 Exit criteria

```text
Developers can run the full local stack.
CI passes on pull requests.
The app, API, database, Redis, and object storage emulator are wired.
The authorization layer exists before feature endpoints are added.
```

---

## 7. Phase 1: Canvas and Persistence

### 7.1 Goal

Let users create, edit, save, reload, and export/import basic architecture diagrams.

### 7.2 PRD modules covered

| Module | Coverage |
|---|---|
| Module 1: Architecture Builder | MVP |
| Module 13: Export/Import | JSON only MVP |
| Data Model | User, Project, Diagram, Node, Edge, DiagramVersion |
| Security | project/diagram ownership and object-level authorization |

### 7.3 Build scope

| Area | Tasks |
|---|---|
| Canvas | React Flow editor, pan/zoom, node drag, edge connect, delete |
| Palette | Client, DNS, CDN, Load Balancer, API Gateway, Service, Redis, Kafka, Database, Object Storage |
| Inspector | Node label, type, instances, capacity, latency, health fields |
| Persistence | Project CRUD, Diagram CRUD, DiagramVersion snapshots |
| Import/export | JSON export and import validation |
| Undo/redo | Local undo/redo for canvas graph changes |
| Validation | Invalid edge warnings, disconnected-node warnings |
| Authz | Users can only access their own projects/diagrams |
| UI | Dashboard, project list, diagram editor route |

### 7.4 Required packages

```text
packages/component-specs
packages/topology
packages/schemas
packages/api-client
packages/ui
```

### 7.5 Database deliverables

Tables:

```text
users
projects
diagrams
diagram_versions
audit_events
imports
exports
```

Schema requirements:

```text
diagram_versions.snapshot_json stores canonical diagram JSON
diagrams.current_version_id points to latest saved version
projects.owner_user_id is required for MVP
```

### 7.6 API endpoints

```text
GET    /projects
POST   /projects
GET    /projects/:projectId
PATCH  /projects/:projectId
DELETE /projects/:projectId

POST   /diagrams
GET    /diagrams/:diagramId
PATCH  /diagrams/:diagramId
POST   /diagrams/:diagramId/versions
GET    /diagrams/:diagramId/versions

POST   /imports/validate
POST   /imports
POST   /exports/json
```

### 7.7 Frontend implementation order

1. Dashboard shell.
2. Project create/list.
3. Diagram editor route.
4. React Flow canvas.
5. Component palette.
6. Add/delete/move nodes.
7. Connect/delete edges.
8. Node inspector.
9. Save diagram.
10. Reload diagram.
11. JSON export.
12. JSON import.
13. Undo/redo.
14. Basic validation warnings.

### 7.8 Backend implementation order

1. Project repository with ownership checks.
2. Diagram repository with ownership checks.
3. Diagram snapshot Zod schema.
4. Diagram version save API.
5. Import validation API.
6. JSON export API.
7. Audit events for create/delete/export/import.

### 7.9 Security gates

```text
[ ] User A cannot read User B project
[ ] User A cannot read User B diagram
[ ] User A cannot save a version to User B diagram
[ ] Import payload has size limit
[ ] Import rejects invalid schema
[ ] Export requires diagram read permission
[ ] Audit event emitted for diagram delete/export/import
```

### 7.10 Tests

Unit:

- `DiagramSnapshotSchema` validation.
- topology invalid edge warnings.
- component default creation.

API:

- project ownership.
- diagram ownership.
- version save.
- import/export.

E2E:

```text
login
create project
create diagram
add nodes
connect nodes
save
reload
export JSON
import JSON as new diagram
```

### 7.11 Exit criteria

```text
A user can build and reopen a multi-node architecture.
Nodes carry editable properties.
Canvas supports pan, zoom, undo, redo, and basic edge creation.
JSON export/import roundtrips losslessly for Phase 1 fields.
Cross-user access tests pass.
```

---

## 8. Phase 2: Simulation Core

### 8.1 Goal

Make diagrams behave: run traffic simulation locally in the browser and show per-node/system metrics.

### 8.2 PRD modules covered

| Module | Coverage |
|---|---|
| Module 2: Request Flow Visualizer | MVP animation |
| Module 3: Traffic Simulator | MVP |
| Section 9: Simulation Engine | v1 |
| Section 10: Component Specification Library | MVP |
| Analytics Dashboard | MVP metrics panel |

### 8.3 Build scope

| Area | Tasks |
|---|---|
| Engine | `sim-core` pure TypeScript function |
| Worker | Web Worker wrapper for client-side simulation |
| Metrics | p50, p95, p99, throughput, utilization, queue length, error rate |
| Component specs | Default capacity, latency, stateful flag, config defaults |
| Traffic controls | Preset RPS, custom RPS, burstiness, retries |
| Animation | Request packets along resolved paths |
| UI | Metrics panel, per-node overlays, simulation status |
| Caching | Result cache by diagram hash and load settings |
| Golden tests | Known diagrams with expected metric ranges |

### 8.4 Required packages

```text
packages/sim-core
packages/sim-worker
packages/component-specs
packages/topology
packages/test-fixtures
```

### 8.5 Engine implementation order

1. Define `SimulationInput` and `SimulationOutput` schemas.
2. Normalize diagram snapshot into engine graph.
3. Resolve request paths.
4. Propagate RPS through synchronous paths.
5. Implement capacity/utilization formulas.
6. Implement queue wait approximation.
7. Implement latency aggregation.
8. Implement percentile approximation.
9. Implement throughput and error-rate calculation.
10. Implement cache hit-ratio effect.
11. Add deterministic result ordering.
12. Add engine version.

### 8.6 Frontend implementation order

1. Add simulation control panel.
2. Serialize current canvas into `SimulationInput`.
3. Run `sim-core` in Web Worker.
4. Show loading/running/error states.
5. Display system metrics.
6. Display per-node metrics in inspector.
7. Add node heatmap/overlay states.
8. Add animated packets.
9. Add simulation disclaimer.

### 8.7 Backend scope

MVP can keep Phase 2 simulation client-side only.

Build backend only if needed:

```text
POST /simulation-runs
GET /simulation-runs/:runId
```

Recommendation:

```text
Do client-side simulation first.
Move durable server-side simulation to Phase 3 unless interview/report sharing needs it earlier.
```

### 8.8 Security gates

```text
[ ] Simulation input has max node/edge/RPS limits
[ ] Web Worker does not call network APIs
[ ] User labels are escaped in metrics/finding UI
[ ] Simulation results are not persisted unless authorized
[ ] Phase 2 does not send diagrams to AI
```

### 8.9 Tests

Golden fixtures:

```text
basic-client-lb-api-db.json
api-with-redis-cache.json
overloaded-single-db.json
three-api-no-load-balancer.json
```

Assertions:

- Same input returns same output.
- Increasing replicas lowers utilization.
- Adding cache reduces downstream DB RPS.
- Overloaded tier increases error rate.
- p95 and p99 are greater than or equal to p50.

Performance:

```text
50-node simulation under 500ms locally
200-node simulation under 3s
canvas remains interactive while simulation runs
```

### 8.10 Exit criteria

```text
Any valid Phase 1 architecture can run a traffic simulation.
Simulation returns in under 3 seconds for target diagrams.
Per-node and system metrics are visible.
Adding Redis cache visibly reduces database load.
Simulation golden tests pass.
```

---

## 9. Phase 3: Break and Diagnose

### 9.1 Goal

Turn the simulator into a distributed-systems lab: inject failures, scale components, detect bottlenecks, and show what breaks first.

### 9.2 PRD modules covered

| Module | Coverage |
|---|---|
| Module 4: Failure Simulator | MVP |
| Module 5: Scaling Simulator | MVP |
| Module 6: Bottleneck Detector | MVP |
| Module 10: Time-Travel Simulation | MVP |
| Section 11: Bottleneck Rules | MVP |

### 9.3 Build scope

| Area | Tasks |
|---|---|
| Failure model | Down, degraded, latency spike |
| Rerouting | Healthy replicas receive redistributed traffic |
| Retry model | Retry amplification and timeout errors |
| Availability | Series/parallel availability calculation |
| Scaling | Instance count controls and before/after comparison |
| Bottleneck rules | DB no cache, SPOF, tier overload, no LB, no CDN, unbounded queue |
| Time travel | Scale slider from small to large user counts |
| Server jobs | Optional durable server simulation with BullMQ |
| UI | Findings panel, fix suggestions, failure toggles, compare view |

### 9.4 Required packages

```text
packages/bottleneck-rules
packages/sim-core
packages/topology
packages/test-fixtures
```

If server runs are introduced:

```text
apps/worker
Redis
BullMQ
simulation_runs table
```

### 9.5 Simulation implementation order

1. Add node health states: up, down, degraded.
2. Add per-node failure config.
3. Implement rerouting across replicas.
4. Implement retry amplification.
5. Implement timeout/cascade calculation.
6. Implement circuit breaker flag.
7. Implement availability math.
8. Add scaling effect by instance count.
9. Add time-travel load presets.
10. Add first-saturation detection.
11. Add bottleneck rules engine.
12. Add ranked findings.

### 9.6 UI implementation order

1. Add failure toggle in node inspector.
2. Add degraded/latency-spike controls.
3. Add replica count stepper.
4. Add before/after comparison panel.
5. Add bottleneck findings panel.
6. Add "apply fix" for safe automatable fixes.
7. Add time-travel slider.
8. Add first-failure summary.

### 9.7 Backend implementation order, if server runs included

1. Add `simulation_runs` table.
2. Add create-run API.
3. Add BullMQ simulation queue.
4. Add worker execution of same `sim-core`.
5. Store immutable input/result.
6. Add run status.
7. Add run authorization.

### 9.8 Security gates

```text
[ ] Server simulation can only run authorized diagram versions
[ ] Worker jobs reference immutable diagram version IDs
[ ] Job payloads do not accept arbitrary unauthenticated diagram JSON
[ ] Simulation quotas exist by user/plan
[ ] Worker has timeout and retry limits
[ ] Findings text is escaped
```

### 9.9 Tests

Golden fixtures:

```text
redis-down-retry-storm.json
async-notification-queue.json
single-db-spof.json
api-scale-before-after.json
```

Assertions:

- Down Redis increases DB load when cache fallback exists.
- Retry amplification increases downstream RPS.
- Circuit breaker reduces cascade severity.
- SPOF rule fires for single critical component.
- Scaling a tier reveals the next bottleneck.

E2E:

```text
open saved diagram
run baseline simulation
break Redis
observe error/latency increase
add Redis replica or circuit breaker
rerun
observe improvement
```

### 9.10 Exit criteria

```text
Breaking a component recomputes latency, errors, and availability.
Scaling a tier changes utilization and exposes the next bottleneck.
Bottleneck detector returns ranked findings with concrete recommendations.
Time-travel slider shows the first saturation point.
Private beta users can complete the design -> simulate -> break -> fix loop.
```

---

## 10. Phase 4: Learn and Evaluate

### 10.1 Goal

Make ArchLab useful for interview preparation and structured learning.

### 10.2 PRD modules covered

| Module | Coverage |
|---|---|
| Module 7: Architecture Templates | Official templates |
| Module 8: System Design Interview Mode | MVP |
| Module 9: Learning Mode | MVP |
| Section 12: Interview Evaluation Rubric | MVP |

### 10.3 Build scope

| Area | Tasks |
|---|---|
| Templates | Official templates that load, simulate, and fork |
| Learning cards | Component concept cards linked to sandbox examples |
| Interview prompts | Prompt library with requirements and scale targets |
| Evaluator | Deterministic rubric scoring |
| AI feedback | Optional narrative feedback constrained by deterministic results |
| History | Interview sessions and score trends |
| Content review | SME-reviewed templates and learning cards |

### 10.4 Required packages

```text
packages/evaluator
packages/component-specs
packages/bottleneck-rules
packages/test-fixtures
```

### 10.5 Database deliverables

Tables:

```text
templates
template_versions
learning_cards
interview_prompts
interview_sessions
evaluation_results
```

### 10.6 Template implementation order

1. Define template schema.
2. Build official template seed loader.
3. Create URL Shortener template.
4. Create Instagram template.
5. Create YouTube/Netflix-style media template.
6. Create Uber/Food Delivery location template.
7. Create E-commerce template.
8. Add template gallery.
9. Add fork template into project.
10. Add template validation tests.

### 10.7 Learning implementation order

1. Define learning card schema.
2. Build component card UI.
3. Link palette components to learning cards.
4. Link placed nodes to learning cards.
5. Add "try it" sandbox deep links.
6. Add content review status.

### 10.8 Interview implementation order

1. Define interview prompt schema.
2. Build interview session create/start flow.
3. Add optional timer.
4. Lock diagram version on submission.
5. Run deterministic evaluator.
6. Produce per-dimension score breakdown.
7. Generate deterministic feedback summary.
8. Add AI narrative feedback as optional worker job.
9. Save score history.
10. Add score trend page.

### 10.9 AI implementation order

1. Define AI provider interface.
2. Define strict feedback output schema.
3. Build prompt using structured facts only.
4. Add workspace/user AI consent setting.
5. Add AI worker job.
6. Validate model output.
7. Render escaped feedback.
8. Add fallback deterministic feedback if AI fails.

### 10.10 Security gates

```text
[ ] Interview submissions are visible only to owner/instructor/admin
[ ] Students cannot see other students' submissions
[ ] AI feedback is disabled for private diagrams unless enabled
[ ] LLM output is schema-validated
[ ] LLM output is escaped before render
[ ] AI never sets the canonical numeric score
[ ] Template publishing is admin/official-only for MVP
```

### 10.11 Tests

Evaluator:

- rubric weights sum to 100.
- deterministic same input same score.
- missing cache lowers data-layer score where relevant.
- SPOF lowers reliability score.

AI:

- invalid AI output rejected.
- private AI disabled blocks provider call.
- prompt-injection text in diagram labels is treated as data.

E2E:

```text
open interview prompt
build architecture
submit
see score breakdown
see feedback
reopen history
```

### 10.12 Exit criteria

```text
At least 9 official templates load, simulate, and fork.
Every MVP component has a learning card.
User can complete a scored interview session.
Score is deterministic and explainable.
AI feedback is optional and guarded.
Public beta can start.
```

---

## 11. Phase 5: Collaborate and Grow

### 11.1 Goal

Add collaboration, sharing, exports, cost estimation, community templates, and team/education workflows.

### 11.2 PRD modules covered

| Module | Coverage |
|---|---|
| Module 11: Collaboration and Sharing | MVP |
| Module 12: Cloud Cost Estimator | MVP directional |
| Module 13: Export/Import | Full report/image/export scope |
| Community gallery | Moderated MVP |
| Team/Education | Initial workspace capabilities |

### 11.3 Build scope

| Area | Tasks |
|---|---|
| Share links | View/run/fork capability tokens |
| Comments | Node/edge comments and resolution |
| Version history | View and restore prior versions |
| Realtime | Yjs WebSocket collaboration with presence |
| Exports | PNG, SVG, PDF reports |
| Cost estimator | Directional monthly cost by component |
| Community templates | Publish, moderate, fork |
| Teams | Invite members, roles, shared workspaces |
| Education | Assign prompts, view student submissions |

### 11.4 Required packages/services

```text
apps/realtime
apps/worker
packages/cost-model
packages/topology
Yjs
y-websocket or compatible provider
Redis
BullMQ
Object storage
```

### 11.5 Share and version implementation order

1. Add `share_links` table.
2. Generate secure raw token and store hash.
3. Add view-only share route.
4. Add permission flags: view, run simulation, fork.
5. Add expiration and revocation.
6. Add share audit events.
7. Add version history list.
8. Add restore version.

### 11.6 Export implementation order

1. Add export job API.
2. Add private object storage upload.
3. Add JSON export finalization.
4. Add SVG/PNG export.
5. Add PDF report worker.
6. Add signed URL download.
7. Add export expiration/lifecycle.

### 11.7 Realtime implementation order

1. Add realtime service skeleton.
2. Authenticate WebSocket connection.
3. Authorize diagram access.
4. Map diagram to Yjs document.
5. Sync nodes and edges.
6. Add presence cursors.
7. Add selection awareness.
8. Add periodic snapshot persistence.
9. Add permission downgrade/revocation handling.
10. Add schema validation on snapshots.

### 11.8 Cost estimator implementation order

1. Define cost spec per component.
2. Build cost-model package.
3. Add monthly estimate output to simulation result.
4. Add cost breakdown panel.
5. Add disclaimer.
6. Add configurable unit costs.

### 11.9 Community implementation order

1. Add template submission flow.
2. Add review/moderation status.
3. Add public gallery.
4. Add fork counts.
5. Add abuse/report control.
6. Add official/community labels.

### 11.10 Team and education implementation order

1. Add organizations/workspaces.
2. Add members and roles.
3. Add invitations.
4. Add shared projects.
5. Add instructor role.
6. Add student role.
7. Add assignment model.
8. Add cohort dashboard.

### 11.11 Security gates

```text
[ ] Share tokens are hashed and revocable
[ ] Public share viewers cannot mutate diagrams
[ ] Public share viewers cannot access comments/private versions unless allowed
[ ] Export files are private and use signed URLs
[ ] WebSocket connections authenticate and authorize diagram access
[ ] Viewer role cannot send CRDT write operations
[ ] Revoked user loses realtime access
[ ] Team role changes create audit events
[ ] Community templates require moderation
```

### 11.12 Tests

Share:

- expired token denied.
- revoked token denied.
- token-scoped access only.
- public viewer cannot export by default.

Realtime:

- editor can write.
- viewer cannot write.
- removed member loses access.
- concurrent edits persist valid snapshot.

Export:

- unauthorized export denied.
- signed URL expires.
- PDF generated from immutable version.

Community:

- unreviewed template not public.
- moderated template can be forked.

### 11.13 Exit criteria

```text
Two users can co-edit the same diagram.
Read-only share links work safely.
Export/import roundtrips losslessly.
PDF reports are generated asynchronously.
Cost estimator shows directional cost.
Community templates can be moderated and forked.
Team/education roles are enforced by tests.
```

---

## 12. Release Gates

### 12.1 Private alpha gate, after Phase 2

Required:

```text
[ ] Canvas save/load works
[ ] Basic simulation works under 3 seconds
[ ] Metrics panel works
[ ] JSON import/export works
[ ] Cross-user access tests pass
[ ] No known critical security bugs
```

Audience:

```text
internal team
trusted engineering friends
small set of target users
```

### 12.2 Private beta gate, after Phase 3

Required:

```text
[ ] Failure simulation works
[ ] Scaling simulation works
[ ] Bottleneck findings work
[ ] Time-travel slider works
[ ] Core loop is usable end to end
[ ] Server jobs, if present, are quota-limited
[ ] Product analytics events are emitted
```

Audience:

```text
interview candidates
backend engineers
bootcamp instructors
```

### 12.3 Public beta gate, after Phase 4

Required:

```text
[ ] 9 official templates
[ ] learning cards for all MVP components
[ ] scored interview mode
[ ] AI opt-in controls if AI is enabled
[ ] onboarding flow
[ ] support/feedback channel
[ ] retention and activation dashboards
```

### 12.4 Paid/team beta gate, during Phase 5

Required:

```text
[ ] workspace roles
[ ] share links
[ ] exports
[ ] audit logs for sensitive actions
[ ] billing/plan gates if monetization is enabled
[ ] support playbook
```

---

## 13. Suggested Sprint Plan

### Sprint 0

```text
repo setup
CI setup
Docker Compose
Prisma setup
Next.js shell
API shell
policy layer skeleton
```

### Sprint 1

```text
auth/session
project CRUD
diagram schema
dashboard
canvas route
React Flow base canvas
```

### Sprint 2

```text
component palette
node inspector
edge creation
save/load
diagram versions
cross-user auth tests
```

### Sprint 3

```text
JSON import/export
undo/redo
topology validation warnings
component specs
simulation input schema
```

### Sprint 4

```text
sim-core utilization/latency
Web Worker integration
metrics panel
golden tests
cache effect
```

### Sprint 5

```text
request animation
custom RPS
per-node overlays
performance tests
alpha polish
```

### Sprint 6

```text
failure states
retry amplification
availability model
scaling controls
```

### Sprint 7

```text
bottleneck rules
findings panel
time-travel slider
before/after comparison
```

### Sprint 8

```text
server simulation worker if needed
quotas
private beta hardening
analytics dashboards
```

### Sprint 9

```text
template schema
official templates batch 1
learning cards
template gallery
```

### Sprint 10

```text
interview prompts
deterministic evaluator
interview session flow
score history
```

### Sprint 11

```text
AI feedback worker
content review
official templates batch 2
public beta polish
```

### Sprint 12+

```text
share links
comments
exports
cost estimator
realtime collaboration
teams/education
community templates
```

---

## 14. Dependency Map

```text
Auth and policy layer
  -> Project/diagram persistence
  -> Diagram save/load
  -> Simulation runs
  -> Interview sessions
  -> Sharing/collaboration

Diagram snapshot schema
  -> Canvas persistence
  -> Import/export
  -> Simulation input
  -> Templates
  -> Realtime snapshots

Component specs
  -> Canvas defaults
  -> Simulation engine
  -> Learning cards
  -> Cost estimator

sim-core
  -> Metrics
  -> Bottleneck rules
  -> Interview scoring
  -> Reports

Diagram versions
  -> Server simulation
  -> Interview submissions
  -> PDF reports
  -> Share links
  -> Version restore

Object-level authorization
  -> Every protected feature
```

---

## 15. Main Risks and Mitigations

| Risk | Phase most affected | Mitigation |
|---|---|---|
| Simulation feels arbitrary | 2 | Golden fixtures, visible assumptions, editable defaults |
| Canvas performance degrades | 1-3 | React Flow optimization, memoization, worker simulation |
| Scope grows too early | All | Do not start Phase 5 until Phase 3 loop works |
| Broken access control | All | Central policy layer and cross-tenant tests from Phase 0 |
| AI feedback inconsistent | 4 | Deterministic scoring first, AI narrative only |
| Templates are low quality | 4 | SME review and template validation |
| Collaboration complexity | 5 | Defer until save/load/versioning are stable |
| Export/report leaks private data | 5 | Immutable versions, signed URLs, authorization checks |

---

## 16. Backlog Priority Labels

Use these labels in the issue tracker:

```text
P0-blocker
P0-mvp
P1-beta
P2-growth
security
simulation
canvas
backend
frontend
content
infra
qa
ai
collaboration
```

Priority rules:

```text
P0-blocker: prevents current phase exit
P0-mvp: required for first useful product
P1-beta: required before public beta
P2-growth: useful after core loop is proven
```

---

## 17. Phase Completion Report Template

At the end of each phase, write:

```text
Phase:
Status:
Demo link:
Completed scope:
Deferred scope:
Tests run:
Security checks:
Known issues:
Metrics:
Decision needed before next phase:
Go / No-go:
```

---

## 18. Final Implementation Recommendation

Build the product in this exact order:

```text
Phase 0: engineering foundation
Phase 1: canvas and persistence
Phase 2: simulation core
Phase 3: break and diagnose
Phase 4: learn and evaluate
Phase 5: collaborate and grow
```

Do not start with AI, collaboration, marketplace, or PDF reports. Those features become valuable only after the core simulation loop is credible.

The first serious milestone is:

```text
User builds Client -> Load Balancer -> Service -> Redis -> Database
User runs 10k RPS simulation
ArchLab shows metrics
User breaks Redis
ArchLab shows DB overload and error spike
User adds Redis replicas/circuit breaker
ArchLab shows improved metrics
```

That is the product.

