# ArchLab Technical Architecture

> Build architecture for the ArchLab PRD v2.0.
> Goal: turn the PRD into a practical engineering blueprint covering stack, services, data, APIs, simulation runtime, deployment, security, testing, and phased delivery.

---

## Document Control

| Field | Value |
|---|---|
| Product | ArchLab |
| Document type | Technical Architecture |
| Version | 1.0 |
| Status | Draft for engineering review |
| Based on | `ArchLab_PRD_v2.0.md` |
| Last updated | June 2026 |
| Owner | Engineering TBD |

---

## 1. Executive Technical Summary

ArchLab should be built as a TypeScript-first SaaS application with a browser-native interactive canvas, a deterministic simulation engine shared between client and server, durable versioned diagram storage, and a worker-based backend for heavier simulations, exports, and AI feedback.

The core architectural decision is this:

```text
The canvas is product UX.
The simulation engine is product IP.
The backend makes diagrams, runs, sharing, evaluation, and collaboration durable.
```

Recommended MVP architecture:

```text
Next.js web app
  -> React Flow canvas
  -> Web Worker simulation runtime
  -> REST API

API service
  -> PostgreSQL for users/projects/diagrams/runs/templates
  -> Redis for queues, cache, rate limiting, and ephemeral state
  -> BullMQ workers for server simulations, exports, and AI feedback
  -> Object storage for reports/images/import-export artifacts
```

Collaboration, realtime cursors, CRDT sync, classroom dashboards, and community marketplace should be designed into the architecture but delivered after the core simulation loop is working.

---

## 2. Architecture Goals

### 2.1 Product goals served by the architecture

| PRD need | Architecture response |
|---|---|
| Visual architecture builder | Browser canvas using React Flow with typed nodes and edges |
| Request flow visualizer | Canvas animation layer driven by simulation path output |
| Traffic simulation under 3 seconds | Pure simulation engine running in Web Worker for local runs |
| Shareable/reproducible runs | Server-side simulation worker using same engine package and versioned inputs |
| Bottleneck detection | Deterministic rules package layered on simulation results |
| Interview scoring | Deterministic evaluator plus optional LLM narrative feedback |
| Learning mode | Content-backed component cards linked to component definitions |
| Templates | Versioned diagram snapshots, forkable into user projects |
| Collaboration | Yjs CRDT WebSocket service in Phase 5 |
| Export/import | JSON as canonical exchange format; PNG/SVG/PDF via export workers |
| Cloud cost estimator | Cost calculation package using component cost specs |

### 2.2 Engineering goals

- Keep simulation deterministic and testable.
- Keep drawing/canvas logic separate from simulation logic.
- Support fast local iteration.
- Avoid premature microservices while preserving clean service boundaries.
- Store diagrams in a way that supports lossless import/export and version history.
- Make AI feedback explainable by anchoring it to deterministic checks.
- Make privacy, authorization, and sharing rules explicit from the first release.

### 2.3 Non-goals

- Do not build a production-grade capacity planner.
- Do not build a general-purpose diagramming suite.
- Do not make GraphQL mandatory for MVP.
- Do not make realtime collaboration part of the first core release unless core simulation is already stable.
- Do not let LLM output determine the canonical interview score.

---

## 3. Recommended Technology Stack

### 3.1 Application stack

| Layer | Recommended technology | Why |
|---|---|---|
| Language | TypeScript | Shared types across web, API, workers, simulation, validators |
| Package manager | pnpm | Fast monorepo installs and workspace support |
| Monorepo orchestration | Turborepo | Simple task graph for apps and shared packages |
| Web framework | Next.js App Router | React app, routing, server components where useful, strong deployment ecosystem |
| UI runtime | React | Mature ecosystem for canvas-heavy apps |
| Canvas/graph | React Flow (`@xyflow/react`) | Built for interactive node-edge editors |
| Styling | Tailwind CSS plus a local component system | Fast UI development with consistent tokens |
| UI primitives | Radix UI or shadcn-style local components | Accessible menus, dialogs, popovers, tabs, controls |
| Icons | lucide-react | Consistent icon set for toolbars and buttons |
| Client state | Zustand | Lightweight local canvas/tool state |
| Server state | TanStack Query | API caching, mutations, refetching, optimistic updates |
| Forms | React Hook Form plus Zod | Typed validation for node properties and settings |
| Runtime validation | Zod | Validate API inputs, simulation inputs, imports, and AI outputs |
| API service | NestJS on Fastify, or Fastify directly for a smaller team | Modular REST API with clear boundaries |
| API contract | REST with OpenAPI | Easier MVP, testable, language-agnostic |
| Database | Managed PostgreSQL | Relational ownership, projects, versions, templates, runs |
| ORM/migrations | Prisma ORM | Type-safe DB access and migrations |
| Cache/queue/rate limit | Redis | BullMQ queues, rate limits, ephemeral collaboration state |
| Background jobs | BullMQ | Server simulations, exports, AI feedback, report generation |
| Object storage | S3-compatible storage | PNG/SVG/PDF exports, imported assets, generated reports |
| Realtime collaboration | Yjs plus y-websocket | CRDT-based multiplayer editing and cursor awareness |
| Product analytics | PostHog or equivalent | Funnel, activation, retention, feature usage |
| Observability | OpenTelemetry plus Sentry | Traces/metrics/logs and frontend/backend error tracking |
| Testing | Vitest, Testing Library, Playwright | Unit, component, and end-to-end coverage |
| Local dev | Docker Compose | Postgres, Redis, MinIO, API, workers, realtime |
| CI/CD | GitHub Actions | Lint, test, build, migrations, deploy |

### 3.2 Stack decisions by phase

| Phase | Required stack |
|---|---|
| Phase 1: Canvas and persistence | Next.js, React Flow, Zustand, PostgreSQL, Prisma, REST API |
| Phase 2: Simulation | `sim-core` package, Web Worker, Zod engine contract, metrics UI |
| Phase 3: Failure/scaling/diagnosis | Rules engine, server simulation worker, BullMQ, Redis |
| Phase 4: Learn/evaluate | Template/content system, evaluation package, AI feedback worker |
| Phase 5: Collaboration/growth | Yjs, y-websocket, comments, share links, version restore, export workers |

### 3.3 Technology choices to defer

| Area | Recommendation |
|---|---|
| WASM simulation engine | Defer until TypeScript engine fails performance targets |
| GraphQL | Defer until REST resource composition becomes painful |
| Kubernetes | Defer until container orchestration complexity is justified |
| Multi-region deployment | Defer until product traction requires it |
| Terraform export | Keep as marked experimental/stretch |

---

## 4. High-Level System Architecture

```text
                                  +--------------------------+
                                  |        CDN / Edge        |
                                  +------------+-------------+
                                               |
                                               v
+----------------------+       HTTPS       +---+------------------+
| Browser              | <---------------> | Web App              |
|                      |                   | Next.js              |
| - React Flow canvas  |                   | Server/client routes |
| - Zustand state      |                   +---+------------------+
| - Web Worker sim     |                       |
| - Metrics UI         |                       | REST / JSON
+----------+-----------+                       v
           |                              +----+-------------------+
           | WebSocket, Phase 5           | API Service            |
           +----------------------------> | NestJS/Fastify         |
                                          | Auth, projects, runs   |
                                          +----+------+------------+
                                               |      |
                          SQL                  |      | Jobs
                                               v      v
                                      +--------+--+  +---------------+
                                      | PostgreSQL |  | Redis/BullMQ  |
                                      +-----------+  +-------+-------+
                                                               |
                                                               v
                                                      +--------+-------+
                                                      | Worker Service |
                                                      | sim/export/AI  |
                                                      +--------+-------+
                                                               |
                                                               v
                                                      +--------+-------+
                                                      | Object Storage |
                                                      | reports/assets |
                                                      +----------------+

Phase 5 collaboration:

Browser <---- WebSocket ----> Realtime Service ----> Redis awareness
                                  |
                                  v
                            PostgreSQL snapshots
```

---

## 5. Runtime Services

### 5.1 `apps/web`

Primary user-facing application.

Responsibilities:

- Authentication UI.
- Project/dashboard pages.
- Architecture canvas.
- Component palette.
- Node/edge properties panels.
- Simulation controls.
- Metrics panels and bottleneck findings.
- Learning cards.
- Interview mode UI.
- Template gallery.
- Export/import UI.

Key libraries:

- Next.js App Router.
- React.
- React Flow.
- Zustand.
- TanStack Query.
- Zod.
- Tailwind CSS.
- Radix UI or shadcn-style components.
- lucide-react.

Rules:

- Browser-only canvas code must live behind Client Components.
- Simulation runs in a Web Worker for interactive local runs.
- API calls use typed client wrappers generated from OpenAPI or manually typed with shared Zod schemas.
- Canvas state must support undo/redo and lossless serialization.

### 5.2 `apps/api`

Stateless API service.

Responsibilities:

- Auth/session verification.
- User, org, workspace, project, and diagram CRUD.
- Diagram version persistence.
- Template gallery APIs.
- Simulation run creation and lookup.
- Server-side simulation job scheduling.
- Evaluation job scheduling.
- Share-link authorization.
- Comments and version history APIs.
- Export/import orchestration.
- Product telemetry ingestion or forwarding.

Recommended protocol:

- MVP: REST + JSON + OpenAPI.
- Later: GraphQL only if frontend data-shape complexity justifies it.

### 5.3 `apps/worker`

Background worker service using BullMQ.

Responsibilities:

- Server-side simulation runs.
- Saved/shareable run generation.
- PDF report generation.
- PNG/SVG export rendering.
- AI narrative feedback.
- Template validation.
- Cost-estimation batch refresh if pricing sources are externalized later.

Job principles:

- Jobs are idempotent where possible.
- Long jobs persist progress.
- Failed jobs have retry limits and a dead-letter queue.
- Job payloads store IDs and immutable version references, not large mutable diagrams.

### 5.4 `apps/realtime` Phase 5

Realtime collaboration service.

Responsibilities:

- WebSocket connection auth.
- Yjs document sync.
- Awareness state: cursors, selections, presence.
- Comment notifications.
- Periodic snapshot persistence.
- Conflict-free multi-user diagram edits.

Rules:

- Realtime service must not bypass authorization.
- Presence is ephemeral and can live in Redis.
- Durable diagram state must be checkpointed into PostgreSQL.
- Realtime edits must produce the same canonical diagram JSON schema used by non-realtime editing.

### 5.5 `apps/storybook` optional

Component and design-system workbench.

Responsibilities:

- UI component documentation.
- Canvas node visual states.
- Metrics cards.
- Empty/loading/error states.
- Accessibility review.

---

## 6. Monorepo Architecture

Recommended repository layout:

```text
ArchLab/
  apps/
    web/
    api/
    worker/
    realtime/
    storybook/
  packages/
    sim-core/
    sim-worker/
    evaluator/
    bottleneck-rules/
    component-specs/
    topology/
    cost-model/
    schemas/
    api-client/
    ui/
    config/
    test-fixtures/
  infra/
    docker/
    compose.yaml
    migrations/
  docs/
    adr/
    api/
    calibration/
```

Package responsibilities:

| Package | Responsibility |
|---|---|
| `sim-core` | Pure deterministic simulation engine |
| `sim-worker` | Browser Web Worker wrapper around `sim-core` |
| `evaluator` | Interview scoring checks and scoring output |
| `bottleneck-rules` | Deterministic findings engine |
| `component-specs` | Default capacities, latencies, costs, labels, icons, learning metadata |
| `topology` | Graph validation, path resolution, routing, cycle checks |
| `cost-model` | Directional cloud-cost calculations |
| `schemas` | Zod schemas and TypeScript types shared across apps |
| `api-client` | Typed frontend API client |
| `ui` | Shared reusable UI components |
| `config` | Shared ESLint, TypeScript, Prettier, test config |
| `test-fixtures` | Golden diagrams and simulation cases |

Dependency rule:

```text
apps depend on packages.
packages must not depend on apps.
sim-core must not depend on React, DOM, API, DB, or network libraries.
```

---

## 7. Frontend Architecture

### 7.1 Page structure

Recommended route structure:

```text
/
/login
/dashboard
/projects/:projectId
/diagrams/:diagramId
/templates
/templates/:templateId
/interview
/interview/:sessionId
/learn
/share/:shareToken
/settings
```

### 7.2 Canvas state model

Canvas state should be split into durable and ephemeral state.

Durable state:

- Nodes.
- Edges.
- Groups.
- Component configuration.
- Simulation settings.
- View metadata useful for reopening diagrams.
- Annotations.
- Version metadata.

Ephemeral state:

- Current selection.
- Hovered node.
- Drag state.
- Panel sizes.
- Unsaved form input.
- Live packet animation state.
- Presence cursors in collaboration mode.

### 7.3 Frontend state ownership

| State | Owner |
|---|---|
| Canvas graph while editing | Zustand |
| Server data and mutations | TanStack Query |
| Form validation | React Hook Form + Zod |
| Simulation result cache | Local store keyed by diagram hash and load settings |
| Auth session | Auth provider/session hook |
| Realtime shared doc | Yjs document in Phase 5 |

### 7.4 Canvas performance rules

- Avoid React re-rendering every packet animation frame.
- Keep packet animation in a canvas/SVG overlay or requestAnimationFrame-driven layer.
- Debounce simulation while dragging.
- Re-run simulation immediately on committed topology/config changes.
- Use stable node dimensions.
- Virtualize side panels and long findings lists if needed.
- Target 60fps interactions and keep main-thread work under 16ms per frame.

### 7.5 UI layout recommendation

Primary diagram screen:

```text
+---------------------------------------------------------------+
| Top bar: project, run controls, load selector, save/share      |
+-----------+--------------------------------------+------------+
| Palette   | Canvas                               | Inspector  |
|           | - nodes/edges                        | - selected |
|           | - animated packets                   |   node     |
|           | - bottleneck overlays                | - metrics  |
|           |                                      | - findings |
+-----------+--------------------------------------+------------+
| Bottom panel: system metrics, timeline, logs, compare view     |
+---------------------------------------------------------------+
```

---

## 8. Simulation Engine Architecture

### 8.1 Core requirement

The simulation engine must be a pure deterministic function:

```text
simulate(input: SimulationInput): SimulationOutput
```

No database calls, network calls, DOM calls, random non-seeded behavior, or hidden global state.

### 8.2 Engine pipeline

```text
SimulationInput
  -> schema validation
  -> topology validation
  -> graph normalization
  -> route/path resolution
  -> traffic propagation
  -> queueing calculations
  -> failure propagation
  -> availability calculation
  -> resource utilization calculation
  -> bottleneck rules
  -> cost estimate
  -> SimulationOutput
```

### 8.3 Engine modules

| Module | Responsibility |
|---|---|
| Input parser | Validate nodes, edges, load, failures, workload profile |
| Topology validator | Invalid edges, disconnected graph, cycles, missing client, missing sink |
| Router | Determine sync paths, async paths, fanout, cache hit/miss branches |
| Load propagator | Calculate arrival rate per node/edge |
| Queue model | M/M/c calculations, utilization, queue length, wait time |
| Tail latency estimator | p50/p95/p99 approximation with burstiness factor |
| Failure model | Down/degraded nodes, reroute, retry amplification, circuit breakers |
| Availability model | Series/parallel availability from topology |
| Resource model | CPU and memory teaching proxies |
| Cost model | Directional cost by component and scale |
| Findings engine | Ranked bottleneck findings |
| Explanation context | Structured facts for UI and AI narrative |

### 8.4 Engine input versioning

Every run must store:

- `engineVersion`.
- `componentSpecVersion`.
- `diagramVersionId`.
- `simulationInput`.
- `createdAt`.
- `createdBy`.

This makes old reports reproducible even after component defaults change.

### 8.5 Client-side simulation

Use a Web Worker for interactive runs:

```text
Canvas state
  -> serialize canonical diagram
  -> postMessage to sim worker
  -> sim-core executes
  -> result posted back
  -> metrics/finding overlays update
```

Use client-side runs for:

- Editing feedback.
- Load slider updates.
- Failure toggles.
- Scaling changes.
- Learning mode demos.

### 8.6 Server-side simulation

Use API + worker for durable/shareable runs:

```text
POST /simulation-runs
  -> create run row with status queued
  -> enqueue BullMQ job
  -> worker loads immutable diagram version
  -> worker executes same sim-core package
  -> persist result JSON
  -> notify client by polling or WebSocket
```

Use server-side runs for:

- Reports.
- Shared links.
- Interview submissions.
- Classroom/instructor review.
- Long/high-node-count simulations.
- Any run requiring reproducibility.

### 8.7 Topology validation rules

MVP validation rules:

- Diagram must contain at least one traffic source.
- Diagram must contain at least one serving/storage sink.
- Edges are directed.
- Invalid direct paths, such as Client to Database, produce warnings or blocking errors depending on mode.
- Disconnected nodes produce warnings.
- Multiple service instances without an upstream load balancer produce a finding.
- Cycles are allowed only when explicitly marked as retry/feedback loops.
- Async queue edges must split request latency from background processing latency.
- Cache nodes must define hit ratio.
- Databases must define read/write split or default to mixed workload.

### 8.8 Golden simulation fixtures

Create fixtures in `packages/test-fixtures`:

```text
basic-client-lb-api-db.json
api-with-redis-cache.json
overloaded-single-db.json
three-api-no-load-balancer.json
redis-down-retry-storm.json
async-notification-queue.json
instagram-template-10m-users.json
```

Each fixture should assert:

- Per-node utilization ranges.
- p50/p95/p99 ranges.
- Throughput.
- Error rate.
- Expected bottleneck findings.
- Expected first saturation point.

---

## 9. Backend API Architecture

### 9.1 API style

Use REST with JSON for MVP.

Reasons:

- Simple to debug.
- Works well with file/report endpoints.
- Easy OpenAPI generation.
- Enough for the PRD's resource model.

### 9.2 Main resource endpoints

Representative endpoints:

```text
GET    /me
GET    /projects
POST   /projects
GET    /projects/:projectId
PATCH  /projects/:projectId
DELETE /projects/:projectId

GET    /diagrams/:diagramId
POST   /diagrams
PATCH  /diagrams/:diagramId
POST   /diagrams/:diagramId/versions
GET    /diagrams/:diagramId/versions
POST   /diagrams/:diagramId/restore/:versionId

POST   /simulation-runs
GET    /simulation-runs/:runId
GET    /diagrams/:diagramId/simulation-runs

GET    /templates
GET    /templates/:templateId
POST   /templates/:templateId/fork

POST   /interview-sessions
GET    /interview-sessions/:sessionId
POST   /interview-sessions/:sessionId/submit

POST   /exports
GET    /exports/:exportId

POST   /imports/validate
POST   /imports

POST   /share-links
GET    /share/:token

GET    /learning/components/:componentType

GET    /comments
POST   /comments
PATCH  /comments/:commentId
```

### 9.3 API validation

All inbound payloads must be validated with shared Zod schemas:

- Diagram snapshot.
- Node config.
- Edge config.
- Simulation input.
- Import JSON.
- Export options.
- Interview submission.
- Comment body.

### 9.4 API authorization model

Every API request resolves an access context:

```text
userId
orgId?
projectRole
diagramRole
plan
featureFlags
```

Authorization checks must be centralized and tested.

---

## 10. Data Architecture

### 10.1 Database choice

Use PostgreSQL as the system of record.

Why:

- Strong relational model for users, projects, teams, memberships, diagrams, runs.
- JSONB support for versioned diagram snapshots.
- Indexing for common dashboard queries.
- Transactional safety for saving diagrams and versions.
- Row-level security can be considered for defense in depth if the hosting model supports it cleanly.

### 10.2 Storage pattern for diagrams

Use a hybrid model:

1. Store canonical diagram snapshots as JSONB for lossless import/export and version history.
2. Store metadata and ownership relationally.
3. Optionally maintain query projection tables for nodes/edges when needed.

Recommended tables:

```text
users
organizations
organization_members
projects
diagrams
diagram_versions
diagram_node_projection
diagram_edge_projection
simulation_runs
templates
template_versions
interview_prompts
interview_sessions
evaluation_results
comments
share_links
exports
imports
learning_cards
audit_events
usage_events
```

### 10.3 Core table outline

```sql
users (
  id,
  email,
  name,
  plan,
  created_at,
  updated_at
)

projects (
  id,
  owner_user_id,
  organization_id,
  name,
  visibility,
  created_at,
  updated_at
)

diagrams (
  id,
  project_id,
  name,
  current_version_id,
  visibility,
  created_by,
  created_at,
  updated_at,
  deleted_at
)

diagram_versions (
  id,
  diagram_id,
  version_number,
  schema_version,
  engine_version,
  component_spec_version,
  snapshot_json,
  created_by,
  created_at,
  change_summary
)

simulation_runs (
  id,
  diagram_id,
  diagram_version_id,
  engine_version,
  component_spec_version,
  input_json,
  result_json,
  status,
  started_at,
  completed_at,
  created_by
)
```

### 10.4 Diagram snapshot schema

The snapshot is the canonical import/export format:

```json
{
  "schemaVersion": "1.0",
  "diagram": {
    "id": "dgm_123",
    "name": "URL Shortener",
    "viewport": { "x": 0, "y": 0, "zoom": 1 },
    "simulationDefaults": {
      "rps": 10000,
      "burstiness": 1.2,
      "retries": 1
    }
  },
  "nodes": [
    {
      "id": "api-1",
      "type": "Service",
      "label": "API Service",
      "position": { "x": 240, "y": 160 },
      "instances": 3,
      "config": {
        "serviceTimeMs": 20,
        "timeoutMs": 200,
        "capacityRps": 1500,
        "stateful": false
      }
    }
  ],
  "edges": [
    {
      "id": "edge-lb-api",
      "from": "lb-1",
      "to": "api-1",
      "protocol": "http",
      "mode": "sync",
      "config": {
        "networkLatencyMs": 1
      }
    }
  ],
  "annotations": [],
  "groups": []
}
```

### 10.5 Indexing strategy

Minimum indexes:

- `projects(owner_user_id)`.
- `diagrams(project_id, updated_at)`.
- `diagram_versions(diagram_id, version_number)`.
- `simulation_runs(diagram_id, created_at)`.
- `templates(category, is_official)`.
- `share_links(token_hash)`.
- `comments(diagram_id, resolved)`.

JSONB indexes should be added only for query patterns proven by usage.

### 10.6 Object storage

Use S3-compatible object storage for:

- PDF reports.
- PNG/SVG exports.
- Imported large assets if later supported.
- Report snapshots.
- Optional template media.

Object keys should include tenant/project ownership:

```text
orgs/{orgId}/projects/{projectId}/exports/{exportId}.pdf
users/{userId}/imports/{importId}.json
templates/{templateId}/media/{assetId}
```

---

## 11. Auth, Roles, and Permissions

### 11.1 Auth strategy

MVP options:

- Auth.js with PostgreSQL adapter for self-controlled auth.
- Clerk/Supabase Auth if speed of implementation is more important than control.

Recommended default:

```text
Use Auth.js for MVP if the team can own auth implementation.
Use a managed auth provider if the team wants fastest beta launch.
```

### 11.2 Roles

| Role | Scope | Capabilities |
|---|---|---|
| Owner | Project/org | Full control, billing, delete, transfer |
| Admin | Org | Manage members, templates, settings |
| Editor | Project/diagram | Edit diagrams, run simulations, comment |
| Viewer | Project/diagram | View and run permitted simulations |
| Instructor | Education workspace | Assign prompts, view student submissions |
| Student | Education workspace | Complete assigned work |
| Public viewer | Share link | View only, optionally run simulation depending on link settings |

### 11.3 Share links

Share links must store:

- Token hash, never raw token.
- Diagram ID.
- Permission: view, run simulation, fork.
- Expiration.
- Created by.
- Revoked at.

---

## 12. Collaboration Architecture Phase 5

### 12.1 Collaboration model

Use Yjs CRDT documents for collaborative diagram editing.

```text
Browser Yjs doc
  <-> y-websocket provider
  <-> realtime service
  <-> Redis awareness
  <-> PostgreSQL periodic durable snapshots
```

### 12.2 Document structure

Yjs shared types:

```text
nodes: Y.Map<Node>
edges: Y.Map<Edge>
groups: Y.Map<Group>
annotations: Y.Map<Annotation>
diagramMeta: Y.Map
```

Do not store presence/cursors in durable diagram snapshots.

### 12.3 Persistence strategy

- Store frequent incremental updates in the realtime layer if needed.
- Create durable snapshots on debounce, explicit save, and session close.
- Store major milestones as `diagram_versions`.
- Use version history restore through the same snapshot schema as non-realtime diagrams.

---

## 13. Interview Evaluation and AI Architecture

### 13.1 Scoring principle

The numeric score must be deterministic.

```text
score = deterministic rubric checks + simulation result checks
narrative feedback = LLM-generated explanation constrained by structured facts
```

### 13.2 Evaluation pipeline

```text
Interview submission
  -> lock diagram version
  -> run server-side simulation
  -> run deterministic rubric checks
  -> produce score breakdown
  -> call AI provider for narrative feedback
  -> validate AI output schema
  -> persist evaluation result
```

### 13.3 AI guardrails

- LLM never writes the canonical score directly.
- Prompt includes only relevant diagram facts, rubric results, and findings.
- Output must validate against a strict JSON schema.
- Store model/provider/version in `evaluation_results`.
- Redact unnecessary user PII.
- Cache repeated evaluations for the same immutable input when possible.
- Provide a fallback deterministic feedback report if the AI provider fails.

### 13.4 AI provider abstraction

Define an interface:

```ts
interface AiFeedbackProvider {
  generateInterviewFeedback(input: FeedbackInput): Promise<FeedbackOutput>;
  generateBottleneckExplanation(input: BottleneckExplanationInput): Promise<ExplanationOutput>;
}
```

Keep provider selection in server configuration, not frontend code.

---

## 14. Export and Import Architecture

### 14.1 JSON import/export

JSON is the full-fidelity canonical format.

Rules:

- Validate against `DiagramSnapshotSchema`.
- Preserve node IDs unless importing as fork with remapped IDs.
- Include `schemaVersion`.
- Include component spec version.
- Include optional migration path for older snapshot versions.

### 14.2 Image export

PNG/SVG export options:

- Client-side export for small diagrams.
- Server-side export worker for consistent reports and large diagrams.

### 14.3 PDF report export

PDF report should be generated by a worker:

```text
export request
  -> queue job
  -> load diagram version and simulation result
  -> render report HTML
  -> convert to PDF
  -> upload to object storage
  -> mark export complete
```

Report contents:

- Diagram image.
- Simulation input.
- System metrics.
- Per-node metrics.
- Bottleneck findings.
- Suggested fixes.
- Teaching-model disclaimer.

---

## 15. Learning Content Architecture

### 15.1 Content model

Learning cards should be content records, not hard-coded UI.

Fields:

```text
component_type
title
summary
when_to_use
advantages
disadvantages
real_world_examples
related_concepts
try_it_template_id
content_version
review_status
reviewed_by
updated_at
```

### 15.2 Content workflow

- Draft by content/engineering.
- Review by subject-matter expert.
- Publish only after review.
- Version content.
- Link each card to component specs and simulation examples.

---

## 16. Security and Privacy Architecture

### 16.1 Security controls

Minimum controls:

- HTTPS everywhere.
- Secure cookies if cookie sessions are used.
- CSRF protection for cookie-authenticated mutations.
- Centralized authorization checks.
- Input validation with Zod.
- Output escaping and safe Markdown rendering.
- Rate limiting by user, IP, and plan.
- Audit events for share, export, delete, role change, billing changes.
- Object storage private by default with signed URLs.
- Secrets managed outside source control.
- Dependency scanning in CI.

### 16.2 Data privacy

Privacy requirements:

- Minimize PII.
- Support account deletion.
- Support diagram deletion.
- Define retention for simulation runs and exports.
- Do not send private diagrams to AI providers unless feature is enabled and disclosed.
- Provide workspace-level setting for AI feedback on private diagrams.

### 16.3 Tenant isolation

Use application-level authorization as the primary control.

Optional defense in depth:

- PostgreSQL row-level security for tenant-scoped tables if it does not slow delivery.
- Separate object-storage prefixes per tenant.
- Tenant ID in audit logs.

---

## 17. Analytics and Observability

### 17.1 Product analytics events

Minimum event taxonomy:

```text
user_signed_up
project_created
diagram_created
component_added
edge_created
diagram_saved
simulation_started
simulation_completed
simulation_failed
failure_injected
scaling_changed
bottleneck_finding_viewed
bottleneck_fix_applied
template_opened
template_forked
interview_started
interview_submitted
interview_scored
learning_card_opened
export_created
share_link_created
```

Event properties:

- `userId` or anonymous ID.
- `plan`.
- `diagramId`.
- `templateId`.
- `componentCount`.
- `edgeCount`.
- `rps`.
- `engineVersion`.
- `durationMs`.
- `success`.
- `errorCode`.

### 17.2 Engineering observability

Use OpenTelemetry for:

- API traces.
- Worker job traces.
- Simulation duration metrics.
- DB query timing.
- External AI provider latency.

Use Sentry or equivalent for:

- Frontend errors.
- Backend exceptions.
- Worker failures.
- Source-map aware stack traces.

### 17.3 Key dashboards

Product dashboards:

- Weekly Active Simulators.
- First simulation conversion.
- Time to first runnable architecture.
- Simulations per active user.
- Interview completion.
- Template fork rate.

Engineering dashboards:

- API p95 latency.
- Simulation p95 duration.
- Worker queue depth.
- Worker failure rate.
- DB connection usage.
- Redis memory and latency.
- Export job duration.
- AI feedback latency/cost.

---

## 18. Infrastructure and Deployment

### 18.1 Local development

Use Docker Compose for local dependencies:

```text
web
api
worker
realtime
postgres
redis
minio
```

Local commands should support:

```text
pnpm install
pnpm db:migrate
pnpm dev
pnpm test
pnpm build
```

### 18.2 Recommended MVP cloud deployment

Practical managed deployment:

| Component | Deployment target |
|---|---|
| Web app | Vercel or containerized Node hosting |
| API service | Fly.io, Render, Railway, AWS ECS/Fargate, or similar |
| Worker service | Same platform as API, independently scalable |
| PostgreSQL | Managed Postgres provider |
| Redis | Managed Redis provider |
| Object storage | S3, Cloudflare R2, or compatible |
| CDN | Provider CDN for app/assets |
| Analytics | Managed PostHog or equivalent |
| Observability | Managed Sentry plus OTel collector/exporter |

### 18.3 Production deployment target

For a mature production setup:

```text
CDN
  -> web app
  -> API service behind load balancer
  -> worker autoscaling group
  -> realtime WebSocket service
  -> managed PostgreSQL with backups
  -> managed Redis
  -> object storage
  -> observability pipeline
```

API, worker, and realtime services should scale independently.

### 18.4 Environment separation

Use:

- `local`.
- `development`.
- `staging`.
- `production`.

Rules:

- Production data never used in local development without sanitization.
- Staging mirrors production topology at smaller scale.
- Migrations run first in staging.
- Feature flags protect incomplete modules.

---

## 19. CI/CD Architecture

### 19.1 CI pipeline

On every pull request:

```text
install
typecheck
lint
unit tests
simulation golden tests
API contract tests
frontend component tests
build
```

On main branch:

```text
build Docker images
run database migration check
deploy to staging
run smoke tests
manual or automatic promotion to production
```

### 19.2 Quality gates

Required before production deploy:

- TypeScript passes.
- Tests pass.
- No high/critical dependency vulnerabilities.
- DB migration reviewed.
- Simulation golden tests pass.
- Import/export roundtrip tests pass.
- Core Playwright flows pass.

---

## 20. Testing Strategy

### 20.1 Simulation tests

Highest priority test area.

Test types:

- Unit tests for formulas.
- Golden tests for complete diagrams.
- Property tests for invariants where useful.
- Regression tests for every known bad engine output.
- Snapshot migration tests.

Example invariants:

- Increasing replicas should not increase utilization for the same tier under identical load.
- Adding cache with hit ratio greater than zero should reduce downstream read RPS.
- If utilization is >= 1, overload findings should exist.
- Same input and engine version must produce same output.

### 20.2 Backend tests

- API route tests.
- Authorization tests.
- Share-link access tests.
- Import validation tests.
- Worker job tests.
- DB migration tests.

### 20.3 Frontend tests

- Canvas create/connect/delete node.
- Node properties update metrics.
- Run simulation from canvas.
- Show bottleneck findings.
- Fork template.
- Complete interview submission.
- Export JSON and re-import.

### 20.4 End-to-end smoke flows

MVP smoke tests:

```text
signup/login
create project
create diagram
add Client -> Load Balancer -> Service -> Database
run simulation
see metrics
add Redis cache
run simulation again
see DB load decrease
save diagram
reload diagram
export JSON
import JSON
```

---

## 21. Performance and Scalability

### 21.1 Targets

| Area | Target |
|---|---|
| Canvas interaction | 60fps target, under 16ms per frame |
| Simulation preset result | Under 3 seconds |
| MVP diagram size | 200 nodes without severe UI degradation |
| API p95 latency | Under 300ms for non-simulation CRUD |
| Save diagram | Under 1 second for 200-node diagram |
| Export PDF | Async, usually under 60 seconds |

### 21.2 Scaling levers

Frontend:

- Debounced simulation.
- Web Worker offload.
- Memoized node rendering.
- Avoid per-frame React state updates.

Backend:

- API horizontal scaling.
- Worker horizontal scaling.
- Redis-backed queues.
- DB indexes and connection pooling.
- Object storage for large artifacts.

Simulation:

- Hash-based result caching for identical immutable inputs.
- Server worker pool for heavy/shareable runs.
- WASM rewrite only if TypeScript cannot meet targets.

---

## 22. Reliability and Operations

### 22.1 Reliability controls

- Health checks for API, worker, realtime service.
- Graceful shutdown for workers.
- Queue retry and dead-letter policy.
- DB backups with tested restore.
- Object storage lifecycle rules.
- Idempotency keys for export and simulation run creation.
- Run status state machine:

```text
queued -> running -> completed
queued -> running -> failed
queued -> cancelled
```

### 22.2 Backup and recovery

Minimum production goals:

- Daily database backups.
- Point-in-time recovery if provider supports it.
- Object storage versioning for exports/reports if cost allows.
- Documented restore drill before paid launch.

Suggested targets:

- RPO: 24 hours for early beta, tighter later.
- RTO: 4 hours for early beta, tighter later.

---

## 23. Cost and Quota Architecture

### 23.1 Quotas by plan

Architecture should support limits for:

- Saved diagrams.
- Server-side simulation runs per month.
- AI evaluations per month.
- Export count.
- Collaboration seats.
- Private templates.
- Diagram node count.

### 23.2 Cost controls

- Prefer client-side simulation for free users.
- Queue and rate-limit server simulations.
- Cache AI feedback for identical immutable submissions.
- Make PDF export asynchronous and quota-controlled.
- Store large artifacts with retention policies.

---

## 24. Feature Flags

Use feature flags for:

- Server-side simulation.
- AI feedback.
- Interview mode.
- Community templates.
- Collaboration.
- Cost estimator.
- PDF export.
- Terraform-like export.

Feature flags should be evaluated server-side for authorization-sensitive features.

---

## 25. API and Schema Versioning

Version these independently:

- `diagramSchemaVersion`.
- `engineVersion`.
- `componentSpecVersion`.
- `apiVersion`.
- `templateVersion`.
- `rubricVersion`.

Migration rules:

- Old diagram snapshots must be loadable through schema migrations.
- Old simulation reports must preserve the engine version used.
- Changing component defaults must not silently rewrite old saved runs.

---

## 26. Phased Technical Roadmap

### Phase 0: Engineering foundation

Build:

- Monorepo.
- Shared TypeScript config.
- Web/API skeleton.
- PostgreSQL and Prisma.
- Docker Compose.
- CI pipeline.
- Auth skeleton.

Exit criteria:

- Developer can run the full local stack.
- CI runs typecheck, lint, tests, build.

### Phase 1: Canvas and persistence

Build:

- React Flow canvas.
- Component palette.
- Node/edge editor.
- Diagram snapshot schema.
- Save/load diagrams.
- Project dashboard.

Exit criteria:

- User can build and reopen a multi-node architecture.
- JSON export/import roundtrip works for basic diagrams.

### Phase 2: Simulation core

Build:

- `sim-core`.
- Web Worker wrapper.
- Component spec library.
- Traffic simulator.
- Metrics panel.
- Basic request animation.

Exit criteria:

- A basic architecture simulates in under 3 seconds.
- Adding cache visibly changes downstream DB load.
- Golden tests cover core formulas.

### Phase 3: Failure, scaling, diagnosis

Build:

- Failure toggles.
- Scaling controls.
- Bottleneck rules.
- Server-side simulation worker.
- Before/after comparison.
- Time-travel slider.

Exit criteria:

- Failure propagation updates availability/error rate.
- Scaling reveals next bottleneck.
- Ranked findings appear with recommendations.

### Phase 4: Learning and interview mode

Build:

- Learning cards.
- Official templates.
- Interview prompts.
- Deterministic rubric evaluator.
- AI narrative feedback worker.
- Session history and score trends.

Exit criteria:

- User completes a scored interview session.
- At least 9 official templates load and run.
- Every component has reviewed learning content.

### Phase 5: Collaboration and growth

Build:

- Realtime service.
- Yjs shared diagrams.
- Presence cursors.
- Comments.
- Share links.
- Version restore.
- Export reports.
- Community templates.
- Cost estimator.

Exit criteria:

- Two users co-edit the same diagram.
- Viewer can open share link and run permitted simulation.
- Export/import roundtrips losslessly.

---

## 27. Architecture Decision Records to Create

Create ADRs for:

```text
ADR-001 TypeScript monorepo
ADR-002 React Flow for MVP canvas
ADR-003 Simulation engine as pure shared package
ADR-004 PostgreSQL plus JSONB diagram snapshots
ADR-005 REST API for MVP
ADR-006 BullMQ for background jobs
ADR-007 Yjs for collaboration
ADR-008 Deterministic scoring before LLM narrative
ADR-009 Client-side simulation first, server-side for durable runs
ADR-010 Managed deployment for MVP
```

---

## 28. Open Technical Questions

These should be resolved before implementation planning is finalized:

1. Use Auth.js or a managed auth provider for MVP?
2. Use NestJS or plain Fastify for the API service?
3. Do server-side simulations ship in Phase 2 or Phase 3?
4. Should diagrams save every edit automatically or only explicit checkpoints?
5. What is the exact free-tier quota for server runs and AI evaluations?
6. Which cloud provider is preferred for first production deployment?
7. Should template content live in DB, Markdown files, or a headless CMS?
8. What is the first official template set for beta?
9. What AI provider policy applies to private diagrams?
10. What level of mobile support is required for the first public release?

---

## 29. External Documentation Checked

The stack choices above were checked against current primary documentation:

- Next.js App Router: https://nextjs.org/docs/app
- React Flow concepts: https://reactflow.dev/docs/concepts/introduction
- Yjs WebSocket provider: https://docs.yjs.dev/ecosystem/connection-provider/y-websocket
- Prisma ORM: https://www.prisma.io/docs/orm
- PostgreSQL row-level security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- PostgreSQL indexes: https://www.postgresql.org/docs/current/indexes.html
- BullMQ queues/workers: https://docs.bullmq.io/
- OpenTelemetry documentation: https://opentelemetry.io/docs/
- Docker Compose: https://docs.docker.com/compose/
- Zod documentation: https://zod.dev/
- Tailwind CSS documentation/blog: https://tailwindcss.com/

---

## 30. Final Recommendation

Start with this technical slice:

```text
Next.js web app
+ React Flow canvas
+ PostgreSQL persistence
+ pure TypeScript sim-core
+ Web Worker simulation
+ deterministic bottleneck rules
+ JSON import/export
```

Do not begin with collaboration, AI, or marketplace. Those are valuable, but ArchLab's first proof must be the core loop:

```text
design -> simulate -> break -> observe -> fix -> learn
```

Once that loop is fast, credible, and test-covered, the rest of the architecture can scale around it.

