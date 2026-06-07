# ArchLab — Product Requirements Document

> **Design, Simulate, Scale, Learn.**
> A distributed-systems laboratory where architectures behave like real systems instead of static boxes and arrows.

---

## Document Control

| Field | Value |
|---|---|
| **Product** | ArchLab |
| **Document type** | Product Requirements Document (PRD) |
| **Version** | 2.0 (revised & expanded) |
| **Status** | Draft for review |
| **Owner** | Product (TBD) |
| **Contributors** | Engineering, Design, Content |
| **Last updated** | June 2026 |
| **Source** | Revises v1.0 (original PRD) |

### Revision Notes — What changed in v2.0

This version preserves the original product intent and all ten core modules, then upgrades the document to a review-ready standard. Net-new material is tagged **`[NEW]`** throughout. Major additions:

1. **A real Simulation Engine specification** grounded in queueing theory (utilization, Little's Law, Erlang-C, availability math) instead of an undefined "calculates latency/CPU." This is the product's core IP, so it now reads like a spec an engineer can build against. *(§9)*
2. **A Component Specification Library** — default capacity/latency numbers per node so the simulator has something concrete to compute from. *(§10)*
3. **A concrete Bottleneck Rules engine and a weighted Interview Scoring rubric** replacing the prose examples. *(§11, §12)*
4. **A real data model**, **a system architecture for ArchLab itself**, and **non-functional requirements**. *(§13–§15)*
5. **Three new modules**: Collaboration & Sharing, Cloud Cost Estimator, and Export/Import. *(§8)*
6. **Two new personas**, **product principles**, **competitive analysis**, **monetization**, **measurable KPIs**, a **risk register**, **dependencies/assumptions**, **open questions**, and a **glossary**. *(§4, §5, §7, §16–§23)*
7. A **phased roadmap with exit criteria** instead of an unscoped feature list. *(§17)*

---

## Table of Contents

1. Executive Summary
2. Vision, Mission & North Star
3. Problem Statement
4. Market & Competitive Landscape `[NEW]`
5. Target Users & Personas
6. Goals & Non-Goals
7. Product Principles `[NEW]`
8. Core Modules (Functional Requirements)
9. Simulation Engine — Technical Specification `[expanded]`
10. Component Specification Library `[NEW]`
11. Bottleneck Detection Rules `[expanded]`
12. Interview Evaluation Rubric `[expanded]`
13. Data Model `[expanded]`
14. ArchLab System Architecture `[NEW]`
15. Non-Functional Requirements `[NEW]`
16. Analytics & Telemetry
17. MVP Scope & Phased Roadmap `[expanded]`
18. Monetization & Pricing `[NEW]`
19. Success Metrics & KPIs `[expanded]`
20. Risks & Mitigations `[NEW]`
21. Dependencies & Assumptions `[NEW]`
22. Open Questions `[NEW]`
23. Glossary `[NEW]`
24. Appendix — Worked Example

---

## 1. Executive Summary

ArchLab is an interactive system-design platform where engineers visually build distributed systems, simulate real-world traffic, inject failures, observe bottlenecks, and learn how large-scale architectures behave under load. Existing tools (Draw.io, Excalidraw, Lucidchart, Miro) let users *draw* an architecture but never *understand* it — the diagrams are inert. ArchLab adds a simulation and evaluation layer on top of the canvas, so a design can be load-tested, broken on purpose, scored, and improved.

The wedge is **interview preparation** ("the LeetCode for System Design"), expanding into **continuous learning** for working engineers and **classroom/bootcamp** use. The defensible core is the **Simulation Engine** plus a **library of validated reference architectures** and an **AI evaluation rubric** — none of which a generic diagramming tool can easily replicate.

---

## 2. Vision, Mission & North Star

**Vision.** Every engineer should be able to *feel* how a system behaves before building it — to design, stress, and break architectures in a sandbox the way pilots train in a simulator.

**Mission.** Turn system design from a whiteboard art form into a measurable, repeatable, learnable skill.

**Positioning.** The "LeetCode for System Design": a place to practice, get scored, and improve against real-world scenarios.

**North Star Metric.** *Weekly Active Simulators* — the number of users who run at least one meaningful simulation (traffic, failure, or scaling) in a 7-day window. This captures the unique value (simulation, not drawing) better than raw sign-ups or diagrams created.

---

## 3. Problem Statement

System design is one of the highest-leverage and least-teachable engineering skills. The current toolchain forces a false choice:

- **Diagramming tools** (Draw.io, Excalidraw, Lucidchart, Miro) are great at *drawing* but treat every component as a static box. They cannot simulate traffic, test scalability, surface bottlenecks, model failures, or visualize request flow.
- **Learning resources** (books, courses, blog posts, mock-interview services) explain concepts but offer no interactive sandbox — you read about cache stampedes; you never *cause* one and watch latency spike.

As a result, learners cannot easily answer the questions that matter: *Where does this design break? What happens at 10× traffic? Is this component a single point of failure? Where should the cache go?*

**Why now.**
- System-design interviews are now standard at most mid-to-senior software roles, creating a large, motivated study population.
- Distributed systems are mainstream (microservices, queues, caches, CDNs), so the surface area learners must understand has grown.
- Browser-based, real-time, simulation-grade UIs are now feasible (WebGL/Canvas, Web Workers, WASM), making an interactive lab practical without native software.

**Jobs To Be Done.**
- *When I'm preparing for an interview,* I want to practice end-to-end designs and get objective feedback, so I can walk in confident.
- *When I'm learning a new concept,* I want to see its effect on a running system, so it sticks.
- *When I'm proposing an architecture at work,* I want to sanity-check scaling and failure behavior, so I can defend the design.

---

## 4. Market & Competitive Landscape `[NEW]`

### 4.1 Competitive matrix

| Capability | Draw.io / Lucidchart | Excalidraw | Miro | Educative / ByteByteGo (content) | Mock-interview services | **ArchLab** |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| Visual canvas | ✅ | ✅ | ✅ | ➖ | ❌ | ✅ |
| System-design component library | ➖ | ❌ | ➖ | ➖ | ❌ | ✅ |
| Animated request flow | ❌ | ❌ | ❌ | ➖ video | ❌ | ✅ |
| Traffic simulation & metrics | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Failure injection | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Automated scoring | ❌ | ❌ | ❌ | ❌ | ✅ human | ✅ AI |
| Reference architectures | ➖ | ❌ | ➖ | ✅ static | ➖ | ✅ runnable |
| Real-time collaboration | ➖ | ✅ | ✅ | ❌ | ➖ | ✅ |

> `✅` strong · `➖` partial/weak · `❌` absent

### 4.2 Differentiation

The defensible moat is **simulation + evaluation**, not the canvas. Diagramming is a commodity; a credible engine that turns a diagram into observable behavior, plus a scoring rubric trusted by candidates, is the durable advantage. Secondary moats: a growing library of **validated reference architectures** and a **community template marketplace**.

### 4.3 Market sizing (directional)

- **TAM** — Working software engineers worldwide who touch backend/distributed systems (tens of millions).
- **SAM** — Engineers actively interviewing or upskilling in system design, plus CS students and bootcamp learners (single-digit millions).
- **SOM (3-yr)** — English-language interview candidates and educators reachable via developer marketing and bootcamp/university partnerships.

*(Figures are directional; replace with sourced estimates before fundraising.)*

---

## 5. Target Users & Personas

### Persona 1 — Maya, Backend Engineer (mid-level)
- **Jobs:** practice system design, experiment with scaling, sanity-check work designs.
- **Pains:** no safe place to test "what if traffic 10×'d?"; whiteboard designs feel hand-wavy.
- **Gains:** sees scaling and failure consequences immediately; builds intuition.
- **Success:** runs simulations weekly; uses ArchLab to vet a real proposal.

### Persona 2 — Dev, Interview Candidate
- **Jobs:** design systems visually under time pressure, learn trade-offs, get scored.
- **Pains:** doesn't know if a design is "good enough"; feedback is subjective and scarce.
- **Gains:** objective rubric, repeatable practice, progress tracking.
- **Success:** completes timed interview-mode sessions; score trends upward.

### Persona 3 — Aisha, CS Student
- **Jobs:** understand core concepts (caching, replication, queues).
- **Pains:** concepts are abstract; textbooks lack interactivity.
- **Gains:** click-to-learn component cards; watch concepts affect a live system.
- **Success:** completes guided learning paths; can explain trade-offs.

### Persona 4 — Sam, Bootcamp Instructor / Educator `[NEW]`
- **Jobs:** teach system design to a cohort, assign exercises, assess work at scale.
- **Pains:** grading designs manually is slow and inconsistent; no shared sandbox.
- **Gains:** assignable scenarios, auto-scoring, a classroom dashboard.
- **Success:** runs a module on ArchLab; uses scores as a grading input.

### Persona 5 — Priya, Engineering Manager / Tech Lead `[NEW]`
- **Jobs:** document and pressure-test team architectures; align stakeholders.
- **Pains:** design docs are static; scaling/failure assumptions go unverified.
- **Gains:** runnable architecture docs; shareable failure scenarios for design reviews.
- **Success:** uses ArchLab in a design review; shares a link with the team.

---

## 6. Goals & Non-Goals

### 6.1 User goals
Build architectures visually · learn distributed systems · prepare for system-design interviews · simulate scaling scenarios · understand bottlenecks · practice failure handling.

### 6.2 Business goals
Establish ArchLab as the default interview-prep tool for system design · grow a community template library · become a reference learning platform · build a sustainable freemium business.

### 6.3 Non-Goals (explicitly out of scope) `[NEW]`
- **Not** a production-grade load-testing or capacity-planning tool (k6, Gatling, JMeter). ArchLab is a *teaching simulator*; its numbers are directional and pedagogical, not SLA-grade.
- **Not** an infrastructure-as-code generator or deployment tool. Export to IaC may come later but is not a core promise.
- **Not** a general-purpose diagramming tool competing on freeform drawing fidelity.
- **Not** an observability/APM product for live systems.

---

## 7. Product Principles `[NEW]`

These tenets resolve trade-offs when requirements conflict:

1. **Simulation over decoration.** Every visual element should mean something the engine can compute. If it can't affect a simulation, question whether it belongs.
2. **Teach by consequence.** The best learning moment is watching a bad design break. Surface cause → effect, not just verdicts.
3. **Sane defaults, deep dials.** A beginner gets a working simulation in one click; an expert can tune capacities, latencies, and failure modes.
4. **Honest about fidelity.** Always communicate that results are a teaching model. Never imply production accuracy.
5. **Shareable by default.** Designs, simulations, and scores should be linkable, embeddable, and collaborative.
6. **Fast feedback.** Simulations feel instant (<3s); the canvas feels native.

---

## 8. Core Modules (Functional Requirements)

Each module lists representative **user stories** and **acceptance criteria** (AC). Modules 1–10 are the original set, polished; Modules 11–13 are `[NEW]`.

### Module 1 — Architecture Builder
A canvas where users drag, connect, and arrange components.

**Component palette:** Client · DNS · CDN · Load Balancer · API Gateway · Service · WebSocket · Redis · Kafka · RabbitMQ · Database · Read Replica · Search Engine · Object Storage · Notification Service.

**Node actions:** add · delete · move · connect · group · duplicate · (and `[NEW]`) configure properties, lock, align/snap.

**User stories**
- As a user, I drag a Load Balancer onto the canvas and connect it to three Services.
- As a user, I duplicate a Service node to model replicas quickly.

**Acceptance criteria**
- AC1: Dragging a palette item creates a typed node with default properties from the Component Library (§10).
- AC2: Connections are directional and validated (e.g., warn on Client → Database direct links).
- AC3: Selecting a node opens a properties panel (capacity, latency, instances, health).
- AC4: Canvas supports pan/zoom, multi-select, snap-to-grid, and undo/redo.

### Module 2 — Request Flow Visualizer
Shows animated request "packets" traversing the architecture along connections (e.g., Client → DNS → CDN → LB → API → Redis → Database).

**Acceptance criteria**
- AC1: Animated packets follow defined edges at a controllable speed.
- AC2: Each hop shows per-hop latency contribution on hover.
- AC3: Cache hits/misses and failovers are visually distinct.
- AC4: Animation density scales with selected RPS without freezing the UI.

### Module 3 — Traffic Simulator
Users select a load level — 100, 1,000, 5,000, 10,000, or 100,000 RPS (and `[NEW]` a custom value) — and run a simulation.

**Engine outputs:** CPU utilization · memory utilization · queue length · latency (p50/p95/p99) · throughput · error rate. *(See §9.)*

**Acceptance criteria**
- AC1: A simulation at any preset returns results in <3s.
- AC2: Per-component metrics and a system-level summary are both shown.
- AC3: Latency is reported as a distribution (p50/p95/p99), not a single number.
- AC4: Results update live when the architecture or load changes.

### Module 4 — Failure Simulator
Users intentionally break components (Redis down, Kafka down, Database down, Service down, Load Balancer down, and `[NEW]` partial degradation / latency spike / network partition).

The engine **recalculates** latency, error rate, availability, and traffic re-routing. *(See §9.4 for the propagation model.)*

**Acceptance criteria**
- AC1: Toggling a component to "down" re-runs the simulation and updates all metrics.
- AC2: Traffic reroutes to healthy replicas where they exist; otherwise requests fail.
- AC3: Cascading effects (retry amplification, dependent-service failure) are modeled and visualized.
- AC4: System availability is recomputed from component health (§9.5).

### Module 5 — Scaling Simulator
Users add/remove replicas (e.g., 1 → 10 API servers) and see the visualization and metrics update instantly.

**Shows:** latency reduction · throughput increase · resource utilization per instance · `[NEW]` diminishing returns and the next bottleneck.

**Acceptance criteria**
- AC1: Changing instance count immediately recomputes utilization and latency for that tier.
- AC2: When scaling one tier relieves a bottleneck, the engine highlights the *new* limiting component.
- AC3: A before/after comparison view is available.

### Module 6 — Bottleneck Detector
Analyzes the architecture and current simulation to flag problems and recommend fixes (e.g., *"Database is receiving 10,000 RPS with no cache → add Redis."*). *(Rules in §11.)*

**Acceptance criteria**
- AC1: Detector returns ranked findings with severity (critical/warning/info).
- AC2: Each finding includes the rule triggered, the affected node(s), and a concrete recommendation.
- AC3: Applying a recommended fix (where automatable) is a one-click action.

### Module 7 — Architecture Templates
Prebuilt, runnable reference systems: URL Shortener · WhatsApp · Instagram · YouTube · Netflix · Uber · Trading Platform · Food Delivery · E-commerce. Users can study, run, fork, and modify them.

**Acceptance criteria**
- AC1: Each template loads as an editable, simulatable diagram.
- AC2: Templates ship with annotations explaining key design choices.
- AC3: `[NEW]` A community gallery lets users publish and fork templates (moderated).

### Module 8 — System Design Interview Mode
Presents a prompt (e.g., *"Design the Instagram feed"*), the user builds an architecture under optional time pressure, and an **Evaluation Engine** scores it across defined dimensions, producing a score (e.g., 87/100) and feedback. *(Rubric in §12.)*

**Acceptance criteria**
- AC1: A prompt presents requirements, constraints, and scale targets.
- AC2: Optional timer and "interviewer hints" are available.
- AC3: Scoring returns per-dimension points plus prioritized, actionable feedback.
- AC4: Sessions are saved to a history with score trend over time.

### Module 9 — Learning Mode
Clicking a component opens a card: what it is · when to use it · advantages · disadvantages · real-world examples. `[NEW]` Cards link to guided learning paths and to the concept's effect in a live simulation.

**Acceptance criteria**
- AC1: Every component type has a complete learning card.
- AC2: Cards are reachable both from the palette and from placed nodes.
- AC3: `[NEW]` "Try it" deep-links to a sandbox demonstrating the concept.

### Module 10 — Time-Travel Simulation
A timeline/slider scales the user base (10 → 100 → 1,000 → 10,000 → 1M → 10M users) and replays how the same architecture behaves as load grows, revealing where and when it breaks.

**Acceptance criteria**
- AC1: Moving the slider re-simulates and animates the transition between scale points.
- AC2: The UI marks the user count at which each component first saturates.
- AC3: A summary explains the first failure point and suggested next step.

### Module 11 — Collaboration & Sharing `[NEW]`
Real-time multiplayer editing, presence cursors, comments, shareable view/edit links, embeds, and version history.

**Acceptance criteria**
- AC1: Multiple users edit the same diagram with live cursors and conflict-free merging.
- AC2: Comments can be attached to nodes/edges and resolved.
- AC3: A read-only share link renders the diagram and lets viewers run simulations.
- AC4: Version history allows viewing and restoring prior states.

### Module 12 — Cloud Cost Estimator `[NEW]`
Maps the architecture and its simulated scale to a directional monthly cloud cost (compute, storage, egress), reinforcing that scaling has a price.

**Acceptance criteria**
- AC1: Each component contributes a configurable unit cost; total updates with scale.
- AC2: A breakdown by component and category is shown.
- AC3: Clearly labeled as a directional estimate, not a billing forecast.

### Module 13 — Export / Import `[NEW]`
Export diagrams and simulation reports; import to continue editing elsewhere.

**Acceptance criteria**
- AC1: Export to PNG/SVG (image), JSON (full fidelity), and PDF (report).
- AC2: JSON re-imports losslessly.
- AC3: `[NEW, stretch]` Experimental export to a Terraform-like skeleton (clearly marked non-production).

---

## 9. Simulation Engine — Technical Specification `[expanded]`

> The Simulation Engine is the heart of ArchLab and its core IP. It converts a diagram into observable behavior. The model is a **teaching-grade queueing approximation** — principled and directionally correct, not a production capacity planner. This must be communicated in-product (Principle #4).

### 9.1 Modeling philosophy

Each component is modeled as one or more **service stations** in a request path. The engine treats a tier as an **M/M/c queue** (Poisson arrivals, exponential service, `c` parallel servers) — a standard, well-understood approximation. Real traffic is bursty and non-Poisson, so the engine exposes a **burstiness factor** and presents results as ranges/percentiles, never false-precision point values.

### 9.2 Core variables

```
λ   = arrival rate at a component         (requests/sec, "RPS")
S   = mean service time per request        (seconds)
μ   = service rate per instance = 1 / S    (requests/sec)
c   = number of instances (concurrency)
ρ   = utilization = λ / (c · μ)            (must be < 1 for stability)
a   = offered load (Erlangs) = λ / μ = ρ · c
```

### 9.3 Core formulas

**Utilization (per tier).**
```
ρ = λ / (c · μ)
```
- `ρ < 0.7` → healthy · `0.7 ≤ ρ < 0.85` → warning · `0.85 ≤ ρ < 1` → hot · `ρ ≥ 1` → overloaded (queue grows unbounded → drops).

**Queue length & wait — Little's Law and Erlang-C.**

Little's Law relates the number in system `L`, arrival rate `λ`, and time in system `W`:
```
L = λ · W
```

For an M/M/c tier, the probability an arriving request must wait is the **Erlang-C** function `C(c, a)`:
```
                a^c / ( c! · (1 − ρ) )
C(c, a) = ───────────────────────────────────────────
          Σ_{k=0}^{c−1} (a^k / k!)  +  a^c / ( c! · (1 − ρ) )
```
Mean time waiting in queue, and total time at the tier:
```
W_q = C(c, a) / ( c·μ − λ )
W   = W_q + S
```
Mean queue length: `L_q = λ · W_q`.

**End-to-end latency (across the request path).**
Latency composes additively along the traversed edges:
```
Latency_total = Σ_hops ( L_network_hop + W_q_hop + S_hop )
```
- `L_network_hop` = propagation/transmission (configurable per edge; intra-region small, cross-region large).
- Percentiles: p50 ≈ analytic mean; **p95/p99** estimated from the queue's tail (heavier as `ρ → 1`) plus a configurable tail multiplier. The engine reports **p50 / p95 / p99**, never a lone average.

**Cache effect.**
A cache with hit ratio `h` shields downstream tiers:
```
λ_downstream = λ · (1 − h)
Latency_effective = h · S_cache + (1 − h) · ( S_cache + Latency_downstream )
```
This is what makes "add a cache" visibly reduce database load and tail latency.

**Throughput & error rate.**
```
Throughput_max(tier) = c · μ
```
- If `λ ≤ Throughput_max` and `W_q < timeout_budget` → ~0 load-shed errors (errors come only from injected failures).
- If `W_q > timeout_budget` → timeout errors rise.
- If `λ > Throughput_max` (ρ ≥ 1) → drop rate `≈ (λ − c·μ) / λ`; the tier sheds excess load.

### 9.4 Failure propagation model `[NEW]`

When a component is marked **down** or **degraded**:
1. **Reroute or fail.** Traffic shifts to healthy replicas (load split across survivors, raising their `λ`). With no replica/fallback, dependent requests fail.
2. **Retry amplification.** If retries are enabled (`r` attempts), surviving components see effective load up to `λ · (1 + r)` — modeling retry storms that turn a partial outage into a full one.
3. **Timeout & cascade.** A slow/down dependency consumes caller threads until timeout; callers with insufficient timeout budget or no circuit breaker degrade in turn.
4. **Circuit breakers (optional).** When enabled, a tripped breaker fast-fails to a fallback, capping cascade depth — a teachable contrast with the no-breaker case.

### 9.5 Availability model `[NEW]`

System availability is computed from component health and topology:
```
Series (request must pass through all):   A = Π A_i
Parallel / redundant (any one suffices):  A = 1 − Π (1 − A_i)
```
This lets the Failure Simulator answer "what's our availability with one Redis vs. three?" and makes redundancy's value quantitative.

### 9.6 Resource utilization (CPU / memory) `[NEW]`

Per instance, simplified linear proxies the user can tune:
```
CPU_util    ≈ ρ · cpu_cost_factor(component)
Memory_util ≈ base_memory + per_request_memory · L     (L from Little's Law)
```
These are **proxies for teaching**, surfaced with the same fidelity caveat.

### 9.7 Engine I/O contract

**Input**
```json
{
  "nodes": [
    { "id": "api-1", "type": "Service", "instances": 5,
      "serviceTimeMs": 20, "timeoutMs": 200, "health": "up" }
  ],
  "edges": [
    { "from": "lb-1", "to": "api-1", "networkLatencyMs": 1 }
  ],
  "load": { "rps": 10000, "burstiness": 1.5, "retries": 1 },
  "failures": ["redis-1"]
}
```

**Output**
```json
{
  "system": {
    "latencyMs": { "p50": 28, "p95": 140, "p99": 410 },
    "throughputRps": 9650,
    "errorRatePct": 3.5,
    "availabilityPct": 99.2,
    "estMonthlyCostUsd": 5400
  },
  "perNode": {
    "api-1": { "utilization": 0.82, "queueLen": 18, "cpu": 0.78, "errors": 1.1 }
  },
  "findings": [
    { "severity": "critical", "rule": "DB_NO_CACHE", "node": "db-1",
      "message": "Database at 10k RPS with no cache.", "fix": "ADD_CACHE" }
  ]
}
```

### 9.8 Calibration & disclaimer
Default capacities/latencies (§10) are chosen to be order-of-magnitude realistic and fully editable. The engine ships with a persistent, visible note: *"Results are a teaching model based on queueing approximations, not a production capacity plan."*

---

## 10. Component Specification Library `[NEW]`

Default per-instance characteristics seeded onto new nodes. **All values are illustrative and editable** — they exist so the engine has a concrete starting point.

| Component | Default capacity (per instance) | Added latency (mean) | Stateful? | Notes |
|---|---|---|:--:|---|
| Client | — (traffic source) | — | — | Origin of `λ` |
| DNS | very high | 10–50 ms (cached) | No | Resolution; usually not the bottleneck |
| CDN | very high | 10–30 ms | No | Offloads static/media; cache hit ratio applies |
| Load Balancer | 100k+ RPS | ~1 ms | No | Distributes load; SPOF if single |
| API Gateway | 10k–50k RPS | 2–5 ms | No | Auth, routing, rate limiting |
| Service (app) | 1k–5k RPS | 10–50 ms | No* | Work-dependent; scale horizontally |
| WebSocket | ~100k concurrent conns | low | Yes | Connection-bound, not RPS-bound |
| Redis | 100k+ ops/sec | 0.5–1 ms | Yes | Cache/store; hit ratio shields DB |
| Kafka | 100k+ msgs/sec/broker | 2–10 ms | Yes | High-throughput durable log |
| RabbitMQ | 20k–50k msgs/sec/node | ~5 ms | Yes | Flexible routing; lower throughput than Kafka |
| Database (RDBMS) | 5k–15k simple TPS | 5–20 ms | Yes | Primary write path; common bottleneck |
| Read Replica | adds read capacity | +replication lag 10–100 ms | Yes | Scales reads; eventual consistency |
| Search Engine | 1k–10k queries/sec | 20–100 ms | Yes | e.g., inverted-index search |
| Object Storage | effectively unbounded | 50–200 ms (first byte) | Yes | Blobs/media; high latency, huge scale |
| Notification Service | provider-dependent | async | — | Best modeled as async/queued |

\* Services should be stateless to scale cleanly; the Bottleneck Detector flags stateful services.

---

## 11. Bottleneck Detection Rules `[expanded]`

The detector runs a rules engine over the topology + latest simulation. Representative rules:

| ID | Trigger condition | Severity | Recommendation |
|---|---|:--:|---|
| `DB_NO_CACHE` | DB read RPS above threshold with no cache in path | Critical | Add a cache (e.g., Redis) in front of the DB |
| `SPOF` | A critical component has a single instance and no redundancy | Critical | Add replicas / standby |
| `TIER_OVERLOAD` | Any tier with `ρ ≥ 0.85` | Warning | Scale out that tier |
| `SYNC_SLOW_DEP` | Synchronous call to a slow/blocking task (e.g., inline email/notification) | Warning | Move to an async queue |
| `NO_LB` | Multiple service instances with no load balancer upstream | Warning | Add a load balancer |
| `FEED_FANOUT` | Large fan-out read on the DB for a feed/timeline | Warning | Precompute / cache the feed |
| `NO_CDN_STATIC` | Static/media served from origin without a CDN | Info | Add a CDN |
| `HOT_PARTITION` | Skewed write/read load implying a hot key/partition | Warning | Shard / rebalance keys |
| `NO_CIRCUIT_BREAKER` | Cross-service calls without breaker/timeout under failure sim | Info | Add timeouts + circuit breakers |
| `UNBOUNDED_QUEUE` | Queue length grows without backpressure | Warning | Add backpressure / rate limiting |

Findings are ranked by severity then blast radius. Where a fix is automatable (e.g., `ADD_CACHE`), the UI offers one-click application.

---

## 12. Interview Evaluation Rubric `[expanded]`

Interview Mode scores a design across weighted dimensions summing to 100. Points are awarded by checking for required patterns relative to the prompt's scale targets and by reading simulation results.

| Dimension | Weight | What earns points |
|---|:--:|---|
| Requirements & scope clarity | 10 | Functional/non-functional requirements addressed; scale assumptions stated |
| Core functional design | 20 | Correct components present and correctly connected for the use case |
| Scalability | 20 | Horizontal scaling, stateless services, sharding/partitioning where needed |
| Data layer | 15 | Appropriate storage choice, caching, replication, consistency model |
| Availability & reliability | 15 | Redundancy, no SPOF, graceful failover (validated by failure sim) |
| Asynchronicity & messaging | 10 | Queues/streams used where appropriate; decoupling of slow work |
| Observability & operability | 5 | Monitoring/logging/metrics considered |
| Cost & trade-off reasoning | 5 | Sensible cost awareness; trade-offs articulated |
| **Total** | **100** | |

**Output:** a numeric score (e.g., 87/100), per-dimension breakdown, and prioritized feedback ("Biggest gap: no redundancy on the database — single point of failure"). The AI layer generates narrative feedback; the deterministic checks anchor the score so results are consistent and explainable.

---

## 13. Data Model `[expanded]`

Core entities and key fields (relationships in notes). Storage choice is an implementation detail (§14); this is the logical model.

| Entity | Key fields | Relationships |
|---|---|---|
| **User** | `id`, `email`, `name`, `plan`, `createdAt` | has many Projects |
| **Project** | `id`, `userId`, `name`, `visibility` | has many Diagrams; belongs to User |
| **Diagram** | `id`, `projectId`, `name`, `version`, `forkedFrom` | has many Nodes, Edges, Simulations |
| **Node** | `id`, `diagramId`, `type`, `label`, `instances`, `serviceTimeMs`, `timeoutMs`, `capacity`, `health`, `x`, `y`, `config` | belongs to Diagram |
| **Edge (Connection)** | `id`, `diagramId`, `fromNodeId`, `toNodeId`, `networkLatencyMs`, `protocol` | belongs to Diagram |
| **Simulation (Run)** | `id`, `diagramId`, `inputParams`, `results`, `createdAt` | belongs to Diagram |
| **Template** | `id`, `name`, `category`, `diagramSnapshot`, `authorId`, `isOfficial` | references a Diagram snapshot |
| **EvaluationResult** | `id`, `userId`, `promptId`, `score`, `breakdown`, `feedback`, `createdAt` | belongs to User |
| **Comment** `[NEW]` | `id`, `diagramId`, `targetNodeId?`, `authorId`, `body`, `resolved` | belongs to Diagram |

```json
// Example: a Node record
{
  "id": "node_8f3",
  "diagramId": "dgm_22",
  "type": "Redis",
  "label": "Session Cache",
  "instances": 3,
  "capacity": 100000,
  "serviceTimeMs": 1,
  "health": "up",
  "config": { "cacheHitRatio": 0.9 },
  "x": 420, "y": 180
}
```

---

## 14. ArchLab System Architecture `[NEW]`

How the product itself is built (recommended, not prescriptive):

- **Client / canvas.** Web app (React). Canvas rendering via a graph/canvas layer (e.g., React Flow or a custom Canvas/WebGL renderer) for large diagrams and smooth animation.
- **Simulation runtime.** Runs **client-side in a Web Worker (optionally WASM)** for instant feedback on the active diagram; **heavy or shareable runs execute server-side** so results are reproducible and embeddable. The engine is a pure function of `(topology, load, failures)` → results, making it testable and portable across client/server.
- **Backend / API.** Stateless application service for auth, persistence, templates, and server-side simulation. REST/GraphQL.
- **Persistence.** Relational store for users/projects/diagrams (structured, relational); object storage for exported reports/images.
- **Real-time collaboration.** WebSocket/CRDT layer for multiplayer editing and presence.
- **AI layer.** An LLM powers narrative bottleneck explanations and interview feedback, constrained by the deterministic rules/rubric so scoring stays consistent and auditable.
- **Analytics.** Product-telemetry pipeline for usage metrics (§16) separate from the in-app analytics dashboard.

```
[ Browser: React canvas + Web Worker sim ]
        │  (REST/GraphQL)         │  (WebSocket: collab/presence)
        ▼                         ▼
[ App API (stateless) ] ── [ Realtime/CRDT service ]
        │
        ├── [ Relational DB ]  (users, projects, diagrams, runs)
        ├── [ Object storage ] (reports, image exports)
        ├── [ Server-side simulation worker pool ]
        └── [ AI service ]     (feedback, explanations)
```

---

## 15. Non-Functional Requirements `[NEW]`

| Category | Requirement |
|---|---|
| **Performance** | Canvas interactions <16 ms/frame (60fps target); a simulation at any preset returns in **<3 s**; first architecture buildable in **<5 min** (per success metrics). |
| **Scalability** | Support diagrams up to a defined node count (e.g., 200 nodes) without UI degradation. |
| **Reliability** | Target 99.9% app availability; simulations are deterministic for identical inputs. |
| **Security** | Authn/authz on all user data; least-privilege access; encryption in transit and at rest; standard protections (OWASP Top 10). |
| **Privacy** | Clear data-retention and deletion; GDPR-aligned handling; minimal PII. |
| **Accessibility** | WCAG 2.1 AA: keyboard-navigable canvas, sufficient contrast, screen-reader labels on nodes, no color-only signaling. |
| **Internationalization** | UI strings externalized; English at launch; structure ready for localization. |
| **Browser support** | Latest 2 versions of Chrome, Firefox, Safari, Edge; desktop-first, responsive enough for tablets. |
| **Observability (of the product)** | Centralized logging, metrics, and error tracking; simulation runs traceable for debugging. |

---

## 16. Analytics & Telemetry

Two distinct surfaces:

**A. In-app Analytics Dashboard** (a product feature, original Module 9 analytics): real-time charts for traffic, latency (p50/p95/p99), errors, availability, CPU, and memory during/after a simulation, updating live as the user changes the architecture.

**B. Product Telemetry** `[NEW]` (for the business): event tracking for activation, simulation usage, template adoption, interview-mode completion and score trends, retention, and funnel conversion — feeding the KPIs in §19. Telemetry respects the privacy requirements in §15.

---

## 17. MVP Scope & Phased Roadmap `[expanded]`

Each phase has a goal and **exit criteria** (what "done" means before moving on).

### Phase 1 — Canvas & Persistence *(Foundation)*
**Build:** drag-and-drop canvas, component library, connections, save/load architectures (User/Project/Diagram/Node/Edge).
**Exit criteria:** a user can build and re-open a multi-node architecture; nodes carry editable properties; canvas supports undo/redo, pan/zoom, snap.

### Phase 2 — Make It Move *(Core differentiator)*
**Build:** request-flow animation, Traffic Simulator, metrics panel, the Simulation Engine v1 (§9 core formulas), Component Library defaults (§10).
**Exit criteria:** any architecture runs a traffic simulation in <3 s and returns per-node + system metrics with p50/p95/p99; "add a cache" visibly changes results.

### Phase 3 — Break & Diagnose
**Build:** Failure Simulator (incl. propagation/availability), Scaling Simulator, Bottleneck Detector (§11), Time-Travel slider.
**Exit criteria:** breaking a component recomputes availability and reroutes traffic; the detector returns ranked, actionable findings; scaling a tier reveals the next bottleneck.

### Phase 4 — Learn & Evaluate
**Build:** Interview Mode + rubric (§12), reference Templates (§8 M7), Learning Mode cards, AI feedback.
**Exit criteria:** a user completes a scored interview session with explainable per-dimension feedback; ≥9 official templates load and run; every component has a learning card.

### Phase 5 — Collaborate & Grow `[NEW]`
**Build:** Collaboration & Sharing (M11), Cloud Cost Estimator (M12), Export/Import (M13), community template gallery.
**Exit criteria:** two users co-edit with live cursors; diagrams shareable via link; export/import round-trips losslessly.

---

## 18. Monetization & Pricing `[NEW]`

A freemium model that monetizes power users, teams, and institutions while keeping the learning funnel open.

| Tier | Audience | Includes | Indicative price |
|---|---|---|---|
| **Free** | Students, casual learners | Canvas, limited saved diagrams, basic simulation, learning cards, a sample of templates | $0 |
| **Pro** | Interview candidates, working engineers | Unlimited diagrams, full simulation + failure/scaling, all templates, Interview Mode with history & score trends, cost estimator | Monthly subscription |
| **Teams** | Eng teams, tech leads | Pro + collaboration, shared workspaces, private templates, admin | Per-seat |
| **Education / Campus** | Bootcamps, universities | Teams + classroom dashboard, assignments, auto-scoring, cohort analytics | Site/seat license |

Guardrails: avoid paywalling the "aha" moment (running a first simulation should be free); gate depth and volume, not the core insight.

---

## 19. Success Metrics & KPIs `[expanded]`

**North Star:** Weekly Active Simulators (defined in §2).

| Funnel stage | Metric | Target (illustrative) |
|---|---|---|
| Activation | % of new users who run their first simulation | ≥ 60% |
| Time-to-value | Median time to first runnable architecture | < 5 min |
| Engagement | Median simulations per active user per week | ≥ 3 |
| Interview adoption | % of activated users who complete ≥1 interview-mode session | ≥ 30% |
| Retention | Week-4 retention of activated users | ≥ 25% |
| Content | Community templates published / forked per month | trending up |
| Monetization | Free → Pro conversion | benchmark vs. category |

**Original product success criteria (retained):**
- Create an architecture in under 5 minutes.
- Simulate traffic in under 3 seconds.
- Understand bottlenecks visually.
- Practice a complete system-design interview end to end.

---

## 20. Risks & Mitigations `[NEW]`

| Risk | Impact | Likelihood | Mitigation |
|---|:--:|:--:|---|
| **Simulation credibility** — engine numbers seem wrong/arbitrary to expert users | High | Med | Ground in standard queueing theory (§9); show formulas & assumptions; label as a teaching model; let experts tune inputs |
| **Scope creep** — trying to be a production load tester | High | Med | Enforce Non-Goals (§6.3); keep fidelity claims honest |
| **AI eval accuracy** — scores feel inconsistent | High | Med | Anchor scoring in deterministic rubric checks; use AI only for narrative; calibrate against expert-graded designs |
| **Template/content quality** — thin or wrong reference architectures | Med | Med | Curate official templates; moderate community gallery; version and review |
| **Canvas performance** at large node counts | Med | Med | Web Worker/WASM sim; virtualization; node-count guidance (§15) |
| **Differentiation erosion** — incumbents add light simulation | Med | Low | Deepen engine + evaluation moat; build content/community network effects |
| **Monetizing too early** — paywalling the aha moment | Med | Med | Free first simulation; gate depth/volume not insight (§18) |

---

## 21. Dependencies & Assumptions `[NEW]`

**Assumptions**
- A meaningful population is actively preparing for system-design interviews and will pay for structured practice.
- Teaching-grade simulation (directionally correct) is sufficient to deliver the learning value; production accuracy is not required.
- Browser-based simulation performance is adequate for target diagram sizes.

**Dependencies**
- A canvas/graph rendering library or custom renderer.
- An LLM provider for AI feedback (with deterministic guardrails).
- A real-time/CRDT layer for collaboration (Phase 5).
- Curated reference-architecture content (a content/SME effort, not only engineering).

---

## 22. Open Questions `[NEW]`

1. **Engine fidelity dial** — how much tuning do we expose before it overwhelms beginners? Where's the default/advanced split?
2. **AI vs. deterministic balance** in scoring — what's the exact split, and how do we calibrate against human graders?
3. **Simulation locus** — client-only for MVP simplicity, or client + server from the start for shareable runs?
4. **Community moderation** — what's the review process and quality bar for user-published templates?
5. **Cost-estimator sourcing** — do we anchor to a specific cloud's pricing, a blended average, or fully user-configured rates?
6. **Mobile scope** — view/run only, or some editing?

---

## 23. Glossary `[NEW]`

| Term | Meaning |
|---|---|
| **RPS** | Requests per second — the load level applied to the system |
| **λ (lambda)** | Arrival rate (requests/sec) at a component |
| **μ (mu)** | Service rate per instance (requests/sec) = 1 / service time |
| **Utilization (ρ)** | Fraction of capacity in use = λ / (c·μ); ≥ 1 means overloaded |
| **Little's Law** | L = λ·W; relates queue size, arrival rate, and time in system |
| **M/M/c queue** | Standard queue model: Poisson arrivals, exponential service, c servers |
| **Erlang-C** | Formula for the probability an arriving request must wait |
| **Latency p50 / p95 / p99** | The 50th/95th/99th-percentile response time; tail latency matters most |
| **Throughput** | Successfully served requests per second |
| **SPOF** | Single Point Of Failure — a component whose loss takes the system down |
| **Cache hit ratio** | Fraction of requests served from cache, shielding downstream tiers |
| **Backpressure** | Mechanism to slow producers when a queue is overloaded |
| **Circuit breaker** | Pattern that fast-fails calls to a failing dependency to prevent cascades |
| **Availability** | Probability the system is operational; computed from component health + topology |

---

## 24. Appendix — Worked Example

**Scenario (the long-term vision, made concrete):** *Design Instagram → simulate 10M users → break Redis → observe failures → fix → learn.*

1. **Design.** User forks the Instagram template: Client → CDN → LB → API (×N) → Redis (feed cache) → Database (+ read replicas) → Object Storage (media) → Kafka (fan-out).
2. **Simulate 10M users.** Time-Travel slider scales load. The engine computes per-tier utilization; the DB approaches saturation on feed reads.
3. **Detector fires.** `FEED_FANOUT` + `TIER_OVERLOAD(db)` recommend precomputing/caching the feed — which the cache already partially does, so utilization is shown shielded by the Redis hit ratio.
4. **Break Redis.** Failure Simulator sets Redis down. `λ_downstream = λ·(1 − h)` collapses to full `λ` on the DB; with retries on, load amplifies; DB utilization crosses 1.0; error rate spikes; availability recomputed via the series/parallel model drops sharply.
5. **Fix.** User adds Redis replicas (parallel availability ↑) and a circuit breaker (caps cascade). Re-simulate: tail latency and error rate fall; the UI highlights the *next* bottleneck.
6. **Learn.** Learning Mode cards explain why the cache mattered and what the circuit breaker did — turning a failure into a lesson.

This loop — **design → simulate → break → observe → fix → learn** — is ArchLab in one sentence: not a diagram tool, but a distributed-systems laboratory where architectures behave like real systems.

---

*End of document — ArchLab PRD v2.0.*
