# Game Studio OS

> Independent, evidence-driven game production infrastructure.

![Version](https://img.shields.io/badge/version-2.3.0-blue) ![Node](https://img.shields.io/badge/Node.js-20%2B-green) ![Core](https://img.shields.io/badge/core-53%20passing-green) ![Browser](https://img.shields.io/badge/browser-blocked-orange)

## Predictive AI & Event-Driven Runtime

A local, zero-npm-runtime-dependency development preview with a dungeon reference game and a headless survival simulation.

```sh
npm test
npm run play
npm run arena -- 100
npm run quality
npm run verify
```

Create a project: `node src/cli.mjs init my-game`.

```mermaid
flowchart TD
  K[Runtime scheduler] --> D[Ember Vault]
  K --> A[Survival Arena]
  A --> P[Shared discrete motion model]
  P --> AI[Predictive policy]
  AI --> A
  A --> S[Damage ledger]
  A --> E[Event journal]
  S --> I[Reconciliation invariants]
  E --> I
  I --> Q[Quality gates]
```

## Release evidence

| Check | Result |
|---|---|
| Core tests | 53 passed |
| Control gates | 29 passed, 1 blocked |
| Arena | 300 runs, identical input replay comparison |
| Survival | All three policies lost all 100 runs each |
| Browser | BLOCKED; quality exits nonzero |
| Human playtesting | Not run |

See [quality report](evidence/report.json) and [Arena experiment](evidence/arena.json). Older reports are historical, not fresh release evidence.

## New runtime contracts

- `predictive.mjs`: evaluates three constant actions over a rolling 30-tick horizon; minimizes contacts, then delays first contact, then maximizes clearance. Uses the same discrete motion functions as Arena. No global optimality or continuous collision guarantee.
- `events.mjs`: synchronous run-local journal, sequential IDs, nondecreasing ticks, bounded capacity, isolated record copies, unsubscribe, listener error reporting, reentrant publish rejection. Not a durable queue or atomic transaction system.
- `arena.mjs`: optional scenario `{playerX:5,hazards:[4.93,4.93]}` as third argument; fixed speed and damage remain unchanged. Damage and terminal events reconciled each tick. Hazard removal events are recorded but not fully reconciled.

## Repository map

| Path | Purpose |
|---|---|
| `templates/web/` | Runtime, compiler, services and reference games |
| `src/` | CLI, experiments, control gates |
| `tests/` | Contract and regression tests |
| `evidence/` | Executed reports |
| `agents/`, `knowledge/`, `docs/`, `provenance/` | Production guidance and knowledge mapping |

## Limits and next steps

Arena is one-dimensional and headless. Predictive policy has not solved survival; use a finite-horizon reachability solver before changing balance. Event journal is integrated only in Arena, and observer failures are returned to the publisher but not persisted. No atomic rollback, continuous collision detection, full ECS migration, or browser attestation. Verification reruns core tests locally, not an independent trusted CI attestation.

## v2.3 — Gameplay solvability

`npm run plan -- 20` runs bounded reachability search on 20 seeds. The planner uses the same discrete movement/contact functions as Arena, exact floating-point position keys and a BigInt mask of removed hazards. At each depth, equal position and removal mask imply equal future transitions and health. Width 128 and 200,000 expansions are defaults. A successful witness is replayed in the actual runtime. Exhaustion is UNSOLVABLE only if no width pruning occurred; budget exhaustion or pruned exhaustion is UNKNOWN. These classifications apply only to actions -1, 0, +1, not arbitrary fractional inputs.

| Duration (ticks) | Solvable | Unsolvable | Unknown |
|---:|---:|---:|---:|
|60|20|0|0|
|100|20|0|0|
|150|5|12|3|
|200|0|13|7|
|300|0|13|7|

Evidence: `evidence/planner.json` and `evidence/duration-sweep.json` contain per-seed results and successful action sequences. Earlier reports are historical. 56 core tests passed; browser remains blocked. Search uses full scenario knowledge, not human reaction constraints. No claim of continuous-action impossibility or human playability. Default game balance unchanged.

## v2.4 — Human-Centric Gameplay Assurance

Run `npm run robustness` to reproduce the 80 constrained planning cases and 2,000 perturbation replays. The original 300-tick default remains unchanged. Experiments use 100 ticks, seeds 0–19, a three-tick initial wait, and action blocks of 1, 3, 6 or 12 ticks. All 80 cases have verified witnesses. The 90% sample solvability gate passes for each block length; this is an experimental gate, not a release gate.

| Perturbation | Wins / replays |
|---|---:|
| None | 400 / 400 |
| Additional delay 3 ticks | 400 / 400 |
| Additional delay 6 ticks | 400 / 400 |
| 5% independent action error | 388 / 400 |
| Initial position jitter ±0.2 | 400 / 400 |

The perturbations are separate, not combined. Deterministic baseline and delay repetitions are not independent observations. The planner uses fixed action blocks and includes the previous action in the state key. It does not model human cognition or online recovery. Historical evidence files are retained from prior versions. Browser assurance remains blocked; human testing is not run. 59 core tests pass, 35 of 36 control gates pass.

## v2.5 — Adaptive content admission

![Core tests](https://img.shields.io/badge/core_tests-62_passed-brightgreen) ![Browser](https://img.shields.io/badge/browser-blocked-orange)

```mermaid
flowchart LR
 A[Seeded scenario] --> B[Candidate duration]
 B --> C[Constrained planner]
 C --> D[Runtime replay and combined perturbations]
 D --> E{Admission threshold met?}
 E -->|Yes| F[Accepted witness and evidence]
 E -->|No| B
```

Run `npm run adaptive` to regenerate `evidence/adaptive.json`. The offline calibrator tries descending durations 300, 200, 150, 100, 60, requiring a replayed witness and at least 90% success over 20 combined perturbation trials (3 ticks delay, 5% action error, ±0.2 position jitter). Planning uses hold 6 and initial delay 3. The original runtime defaults remain unchanged. Twenty seeds yielded 20 admitted scenarios: 3 at 150 ticks and 17 at 100 ticks, over 77 candidate attempts. These are in-sample admission results, not human playability estimates or independent validation. UNKNOWN never qualifies as a witness. `verifyRecovery` replays a supplied prefix and suffix; it does not search for recovery paths. No online difficulty adjustment or general PCG integration is implemented. Browser assurance remains blocked. Earlier evidence files are historical.

## v2.6 — Holdout validation and checkpoint recovery

```mermaid
flowchart LR
 A[Calibration] --> B[Content SHA-256 identity]
 B --> C[Disjoint perturbation trials]
 C --> D[Wilson interval gate]
 B --> E[Checkpoint recovery search]
 E --> F[Runtime witness replay]
```

Run `npm run validation` to regenerate `evidence/validation.json`. Twenty calibrated scenarios are evaluated on 100 new perturbation seeds each, without feeding holdout results back into calibration. Results: 1,973/2,000 wins, 17 PASS and 3 INCONCLUSIVE at a 90% Wilson lower-bound threshold. Wilson intervals assume independent Bernoulli observations; deterministic PRNG trials do not establish that assumption or human success probabilities. The same map seeds are used, so this is not unseen-map validation. SHA-256 identifies serialized content, not a signed or immutable registry. Recovery searches from the actual state after 30 idle inputs; all 20 scenarios yielded replayed witnesses. Recovery allows unrestricted discrete actions and does not enforce the original hold constraint. No browser or human validation is claimed. 65 core tests passed; browser blocked. Historical evidence remains version-specific.

## v2.7 — Cross-game assurance

Two built-in adapters expose creation, stepping and snapshots for Arena and Ember Vault. `candidate` generates a witness using the existing Arena planner or dungeon policies; `witness` replays it through the actual runtime. A failed dungeon policy is UNKNOWN, never a proof of impossibility. `pareto` retains non-dominated candidates and ties for explicit min/max objectives.

```sh
npm run cross
npm run quality
npm run verify
```

The cross experiment uses seeds 1000–1019, Arena duration 100, and four dungeon policies with default runtime configuration. All 100 witnesses succeeded and replayed identically. See `evidence/cross.json`. These are new benchmark seeds, not a sealed external holdout. The Pareto comparison minimizes ticks and maximizes remaining HP; it does not optimize game design parameters or measure human enjoyment. Arena still uses its specialized planner; recovery, perturbation and statistical validation are not yet generalized. Browser assurance remains blocked. Historical evidence files describe earlier releases.

## v2.8 — Design compilation and parameter search

The new `templates/web/design.mjs` compiles version-2 design contracts into validated Arena or Dungeon runtime configurations. It enumerates bounded Cartesian parameter spaces, verifies candidate witnesses, replays delayed inputs with random neutral-action substitution, and selects feasible Pareto candidates.

```sh
npm run design
npm test
npm run quality
npm run verify
```

| Benchmark (seeds 2000–2004) | Arena | Dungeon |
|---|---:|---:|
| Candidates | 15 | 20 |
| Accepted | 12 | 0 |
| Pareto candidates | 9 | 0 |
| Perturbation replays | 96 | 160 |
| Successful replays | 95 | 0 |

Arena durations: 60, 100, 150. Dungeon speed: 3, 4; damage: 1, 2. Eight trials per solvable candidate, delay 3 ticks, neutral-action substitution probability 0.05, empirical admission threshold 0.75. Dungeon replay horizon is original witness length plus delay; failure to finish within this horizon is not proof of death or unrecoverability. No independent holdout for this search, no general JSON Schema validator, no durable content registry, no human playtesting. Core tests: 71 passed; browser blocked. Historical sections and reports describe their original versions.

## v2.9 — Closed-loop gameplay intelligence

`npm run feedback` executes paired open/closed controllers with common dropout schedules and equal horizons. The closed controller reuses live-state dungeon decisions and Arena predictive control. Initial delay is not per-command latency.

| Game | Controller | Runs | Won | Lost | Timeout |
|---|---|---:|---:|---:|---:|
| Arena | Open | 32 | 32 | 0 | 0 |
| Arena | Closed | 32 | 32 | 0 | 0 |
| Dungeon | Open | 40 | 0 | 3 | 37 |
| Dungeon | Closed | 40 | 40 | 0 | 0 |

Eight planned Arena pairs excluded because no baseline witness was established. All executed sequences replayed against actual runtime. Seeds 3000–3004; eight trials per seed; 5% dropout, three initial neutral ticks; horizon 100 Arena / 1200 dungeon. Closed control has full state access and no action-hold constraint. No human or independent statistical validation. This benchmark is not wired into design admission. No general online search or stall detector is implemented.

```mermaid
flowchart LR
  S[Runtime state] --> C[Live controller]
  C --> D[Seeded dropout]
  D --> R[Runtime step]
  R --> S
  R --> E[Replay evidence]
```

## v3.0 — Integrated design assurance

```mermaid
flowchart LR
  IR[Design IR] --> C[Compiler]
  C --> W[Baseline witness]
  W --> F[Closed-loop calibration]
  F --> P[Pareto filter]
  P --> I[Content identity]
  I --> H[Holdout replay]
  H --> G[Statistical content gate]
  G --> R[Release blocked pending browser and human evidence]
```

Run `npm run pipeline` to regenerate `evidence/pipeline.json`. The Node API exports `pipeline(plan)`, `validatePlan(plan)`, `sourceIdentity()` and `verifyPipeline(report)` from `src/pipeline.mjs`. The verifier recomputes the entire experiment, not just its digest.

| Benchmark | Result |
|---|---:|
| Design candidates | 21 |
| Calibration runs | 168/168 wins |
| Frozen Pareto candidates | 10 |
| Holdout runs | 400/400 wins |
| Content gates | 6/6 pass |
| Core tests | 77/77 pass |
| Engineering controls | 53/54 pass; browser blocked |

Calibration seeds 10000–10007 and holdout seeds 2000000000–2000000039 are disjoint, reused across candidates for paired comparison. Map seeds 4000–4002 are shared between stages. The 90% gate uses the nominal two-sided 95% Wilson lower bound; 40/40 yields about 91.24%. These are deterministic simulated runs, not independent human samples. No multiple-comparison adjustment. The release gate is deliberately always BLOCKED in this implementation; browser and human evidence integration is not implemented. The digest is not a signature, and the source identity covers web MJS modules only. No persistent registry, general schema validator, asset pipeline or hard CPU/memory budget is supplied by this increment. Earlier reports remain historical.

## v3.1 — Asset production and reproducible builds

Generate six original SVG markers and four synthesized PCM WAV effects, validate inventory hashes, dependencies and a 64 KiB asset budget, then package the web runtime.

```sh
npm run build
python -m http.server 8000 --directory dist
```

Open `http://localhost:8000`. Build destinations must not already exist; use `npm run build -- dist-next` for another build. `dist/build-manifest.json` records SHA-256 hashes of packaged files. The development UI retains geometric and oscillator fallbacks. Asset license metadata requires project-owner review; no license grant is implied. Browser rendering and playback remain unverified. Animation, atlas packing, atomic build publication and signed manifests are future work. Historical pipeline evidence predates the UI changes and must be regenerated before release.

## v3.2 — Presentation Runtime

> Development preview: 83 core tests pass; browser evidence remains blocked.

| Module | Implementation |
|---|---|
| Presentation | Ten state-driven frames in a 160 × 64 SVG atlas |
| Audio | Four reusable voices, event priorities and preemption |
| Build verification | Exact file inventory and SHA-256 comparison; symlinks rejected |

```mermaid
flowchart LR
  Runtime --> Presentation --> Atlas
  Runtime --> Events --> VoicePool
  Assets --> Build --> Verify
```

```sh
npm test
npm run verify:build
npm run build -- dist-next
npm run verify:build -- dist-next
python -m http.server 8000 --directory dist
```

The atlas uses static state poses, not time-based animation clips. Movement pose is based on input intent, not measured displacement. Audio tests use mock objects; actual browser playback and rendering remain unverified. Build verification checks consistency with a local manifest, not authenticity. Historical pipeline reports predate the presentation changes. Project license remains undecided.

## v3.3 — Temporal Animation & Game Feel

The presentation clock follows gameplay ticks rather than wall time. Actual displacement selects the looping walk clip; combat phase age drives pose scaling. Hitstop freezes presentation progression. Restart and restore reset presentation state. A bounded 64-entry effect queue expires effects after 15 gameplay ticks; overflow evicts the oldest effect. A master sound slider updates existing and future voices.

```mermaid
flowchart LR
  A[Authoritative runtime] --> B[Gameplay clock and displacement]
  B --> C[Clip sampler and combat pose]
  A --> D[Bounded effects]
  A --> E[Voice pool and volume]
  C --> F[Canvas]
  D --> F
```

| Control | Result |
|---|---|
| TIME-001 | Clip timing and looping |
| TIME-002 | Gameplay clock and hitstop |
| FEEL-001 | Effect capacity and volume |

86 core tests passed; 62 of 63 controls passed. Browser verification remains blocked. Build verification covers 41 files. Walk animation reuses two existing poses; combat scaling is not a skeletal animation system. Effects are bounded but not allocation-free. Volume is per voice, not a DSP mixer. Camera, render layering and visual regression remain pending. Historical reports are retained, not regenerated. No license selected.

Run `npm test`, `npm run verify:build`, `npm run quality`, and `npm run verify`. Build to a fresh directory using `npm run build -- dist-next`.

## v3.4 — Spatial Presentation

Camera follow, bounded zoom, inverse coordinate transforms, viewport tile culling and stable entity depth ordering are now integrated into the Web UI.

```mermaid
flowchart TD
  A[World state] --> B[Camera]
  B --> C[Visible tiles]
  B --> D[Entity culling]
  D --> E[Layer and depth sort]
  C --> F[Canvas]
  E --> F
```

| Control | Result |
|---|---|
| CAM-001 Camera bounds and inverse transforms | PASS |
| RENDER-001 Stable layer depth and edge culling | PASS |
| RENDER-002 Tile culling stays within map | PASS |
| WEB-001 Browser execution | BLOCKED |

89 core tests passed; local rerun reproduced assertions. 42 build files verified. Use the Zoom slider (1–3x) to follow the player. `npm run verify:build` checks the included dist directory. Historical experiment reports have not been regenerated. Camera is immediate, not smoothed; VFX are not culled by the command queue. No measured rendering speedup or browser visual assurance is claimed. License remains owner review required.

## v3.5 — Performance instrumentation

```mermaid
flowchart LR
 A[Simulation] --> C[FrameMeter]
 B[Canvas submission and HUD] --> C
 C --> D[Rolling percentiles]
 D --> E[Budget evaluator]
 F[Headless stress runner] --> G[Performance evidence]
```

- `npm run performance`: 20 seeded dungeon simulations and three synthetic spatial workloads, with raw workload counts and percentile summaries in `evidence/performance.json`.
- `window.studioMetrics()`: rolling 600-frame CPU and frame-interval summaries; resets on restart/restore.
- `budgetGate(summary, {'frameMs.p95':16.67}, 120)`: PASS, FAIL or BLOCKED. This evaluator is not yet wired into the release CLI.
- Headless timings exclude Canvas, GPU, policy computation and stress-input allocation. Heap profiling and actual browser measurements remain unverified.
- 92 core tests passed; 68 of 69 controls passed, browser blocked. 43 build files verified. Historical experiment evidence is retained, not regenerated.

## v3.6 — Spatial acceleration and object reuse

| Capability | Result |
|---|---|
| Spatial index | Experimental; insert/update/remove, conservative bounds, deduplication |
| Differential validation | 450 paired queries including warmup; 100 dynamic update queries |
| Performance | Indexed query slower at all three tested sizes; linear rendering retained |
| Effects pool | Preallocated objects, in-place expiration, existing UI integration |
| Core tests | 95 passed; 71 controls passed, browser blocked |
| Build | 44 files verified |

```sh
npm run acceleration
npm run quality
npm run verify
npm run verify:build
```

The paired benchmark includes indexed result cloning, excludes dynamic update cost and actual rendering. The initial benchmark exposed a floating-point boundary omission; conservative cell padding corrected the observed discrepancy. This is not proof of correctness for all numeric inputs. The index is not enabled in the game. Effects reuse particle objects but arrays and other runtime allocations remain. No heap or GC benchmark, chunk cache, collision broad phase, or production performance gate is implemented. Historical evidence is retained and not current-source attestation. Browser verification remains blocked. License selection remains with the project owner.

## v3.7 — Data-oriented query laboratory

> Experimental module; the shipped game retains its existing render path.

- Fixed-capacity Float64 SoA storage, generation-checked handles, numeric grid keys, epoch-based candidate deduplication and reusable caller-owned ID output.
- `npm run data-benchmark`: six workloads, 30 warmups and 120 measured queries each; exact ordered IDs compared with the object baseline.
- Selection requires at least 10% median query improvement and no P95 regression against SoA linear scan. Missing evidence blocks selection. All six measured workloads retained linear selection.

| Entities | Updates/iteration | Object P50 ms | SoA P50 ms | Index P50 ms |
|---:|---:|---:|---:|---:|
|500|0|0.006149|0.017013|0.030644|
|500|5|0.006158|0.004936|0.007521|
|5000|0|0.060938|0.049128|0.065561|
|5000|50|0.062422|0.049678|0.099123|
|20000|0|0.263098|0.200106|0.257895|
|20000|200|0.271467|0.201584|0.270429|

```mermaid
flowchart LR
 A[Entity Store] --> B[SoA scan]
 A --> C[Numeric grid]
 B --> D[Ordered IDs]
 C --> D
 D --> E[Differential comparison]
 E --> F[Measured query selection]
```

Both SoA modes maintain the same index; update timing is separately reported, not an independent end-to-end comparison. Object baseline timing includes ID mapping. Typed-array bytes exclude Maps, Sets, arrays and heap overhead. Query selection is an offline experimental decision, not live adaptive switching or a release gate. No browser, GC or device performance claim. Historical reports remain historical. See `evidence/data-benchmark.json`.

## v3.8 — Incremental spatial maintenance

Run `npm run end-to-end` to reproduce the three-backend comparison. The independent linear store disables index maintenance; the indexed store changes only membership differences. All backends produce owned ordered ID arrays. Six workloads, 120 measured iterations and 30 warmups each, compare update plus query costs with rotating execution order. Build cost is measured separately and amortized over measured iterations for admission. All six indexed workloads were rejected in the recorded run. No production query migration was made.

101 core tests passed; 77/78 controls passed; browser blocked. Build verification passed for 45 files. Historical reports are retained, not regenerated. Heap/GC isolation and browser performance remain unverified. Membership change counts include initial insertions, not removals. The benchmark uses synthetic workloads and one process, not independent device trials.

## v3.9 — Allocation-efficient spatial runtime

- Cached cell bounds skip key-list construction when membership is unchanged; queries enumerate numeric cell keys directly.
- `npm run memory` executes 27 fresh Node processes: three backends, three populations, three repeats. Each worker runs 30 warmup and 120 measured iterations, eight queries per iteration and 1% moving entities. SHA-256 digests of ordered results must match within each group.
- `evidence/memory.json` records build time, latency distribution, process memory snapshots, sampled heap peak, observed GC count/duration and update key-list builds.
- Memory is process-wide, not retained-object attribution; sampled peak is not a continuous maximum. GC observer delivery is asynchronous. Timing excludes hashing and memory sampling, but instrumentation can affect subsequent iterations.
- Existing game rendering remains unchanged. Dense buckets, formal memory budgets, browser performance and unified release admission remain unimplemented. Historical reports are retained, not revalidated against this version.
- 104 core tests passed; browser blocked; 45 build files verified. No additional runtime dependencies.

```sh
npm run memory
npm run quality
npm run verify
npm run verify:build
```

## v4.0 — Unified Release Governance

`npm run release` regenerates core, design and memory evidence, replays six design reports, verifies the distribution against the source templates, and evaluates a source-bound release contract. The release exits nonzero unless every gate passes.

```mermaid
flowchart LR
  A[Release contract] --> B[Fresh execution]
  B --> C[Source and artifact hashes]
  C --> D[Quality gates]
  D --> E[Release decision]
```

The experimental contract applies to the object-scan benchmark only: P95 <= 8 ms per workload iteration, sampled heap <= 64 MiB, observed GC <= 200 ms per worker. Evidence age limit: 24 hours. These are provisional local thresholds, not device-qualified production targets. The runner deletes the three prior reports before regeneration. Local hashes are not signatures or trusted attestations. Browser execution remains blocked and human playtesting is not attested; release is BLOCKED. Other historical reports are retained for reference, not admitted by this release runner.

## v4.1 — Trusted evidence foundation

Ed25519 detached attestations, canonical JSON, strict gate inventory, artifact hashes, externally supplied runner key, contract digest and challenge. `npm run verify:attestation -- envelope.json policy.json expected.json core.json design.json memory.json build-inventory.json` verifies the signed statement and returns nonzero for BLOCKED/FAIL. The caller must independently provision policy, expected source and a fresh challenge; challenge consumption is not implemented. The verifier trusts signed gate judgments, not the underlying semantics. No private key is shipped. CI workflow runs core tests and build checks only; it is not a protected signing runner and has not been executed here. Local release remains separate and cannot establish trusted production readiness. Historical evidence is not current unless regenerated.

## v4.2 — Evidence lifecycle

```mermaid
flowchart LR
  A[Issue challenge] --> B[Collect fresh release reports]
  B --> C[Derive gates and sign]
  C --> D[Verify signature and rederive gates]
  D --> E[Atomic receipt creation]
  E --> F[PASS / FAIL / BLOCKED]
```

Run `npm run release` (nonzero is expected while browser/human gates are blocked), then `npm run lifecycle:demo`. The demonstration uses ephemeral local keys and a temporary registry; it is not independent CI attestation. `src/lifecycle.mjs` provides the persistent registry and authorization API. Four competing processes are tested for exactly one successful receipt creation. A validly signed false human PASS and repeated consumption were rejected in the local integration demonstration.

Registry ownership must be external to the candidate. Atomic hard-link creation requires a filesystem supporting hard links; directory durability, distributed locking, crash recovery and permission isolation are not certified. Core TAP is parsed, design reports replayed, memory budgets recomputed and build inventory checked. Core logs and memory measurements still depend on runner honesty; freshness checks in the lifecycle verifier cover the core timestamp only. Browser and human gates remain blocked. The original standalone signature verifier is not an authorization endpoint. No private keys are shipped. Historical reports outside the release flow are not refreshed.

## v4.3 — Reviewed execution boundary

`npm run runner` refuses execution by default (BLOCKED). `npm run runner -- --reviewed-local` runs reviewed code in a temporary source copy with an allowlisted environment, timeout and output cap, captures exit status and log hashes, and checks source inventory before/after. This is **not a security sandbox**: same-user filesystem/network access, child processes, transient mutations and resource exhaustion remain possible. No private key is supplied to the child. Never run untrusted candidates with this adapter. Production remains blocked until an independently administered isolation and signing service exists.

Local verification: 116 core tests passed, browser blocked, 45 build files verified. The first test run exposed missing empty snapshot directories; fixed and rerun. Historical design/memory reports are not fresh v4.3 evidence; prior release/lifecycle reports removed. No production attestation generated.

## v4.4 — OCI sandbox planning and qualification boundary

`npm run sandbox` probes Docker and Podman executable availability and writes `evidence/sandbox.json`. It deliberately exits nonzero: no qualified OS isolation adapter is deployed. `src/sandbox.mjs` exports `plan()` for digest-pinned OCI argument construction and `verifyHarness()` for externally supplied harness file digest checks. It does not launch containers. The proposed mounts are read-only, network disabled, capabilities dropped, non-root UID, memory/CPU/PID limits and bounded tmpfs. These are configuration intentions, not verified enforcement. The harness must be independently supplied and protected; a single file digest is not a complete harness dependency inventory. Never execute unreviewed code using the local runner. No automatic fallback is provided. Historical design and memory reports are not fresh v4.4 evidence.

Qualification still requires a trusted OCI host, pinned image, protected harness, actual write/network/limit/timeout fault tests, process cleanup and external evidence collection. Do not treat executable availability as sandbox qualification.

## v4.5 — Independent reference model and mutation campaign

Run `npm run mutation` to execute ten single-source mutations in a disposable local copy against the two oracle tests. The scalar reference model imports no game runtime helpers. The differential test covers 200 seeded Arena scenarios and terminal ticks; the damage test covers 500 health/amount combinations. The baseline must pass before mutations run. The report includes original/mutated hashes, oracle/test hashes, TAP logs and classifications. The score uses all attempted mutants, including inconclusive ones; no equivalence exclusions are made.

Actual campaign: 9 killed, 1 survived (inclusive contact boundary), 0 inconclusive. This is a targeted mutation score, not whole-project coverage. The oracle tests share the same local trust domain, and are not a protected external harness. The campaign is not yet a release gate. Browser and OCI qualification remain blocked; historical design/performance reports were not refreshed. No production authorization is implied.

## v4.6 — Geometry Oracle & Counterexample Reduction

| Verification | Result |
|---|---|
| Core tests | 125 passed |
| Targeted mutation campaign | 12/12 killed |
| Planar sweep differential | 2,000 seeded cases |
| Sector/circle differential | 2,000 seeded cases |
| Sweep translation invariance | 2,000 cases |
| Browser qualification | BLOCKED |

The independent sweep oracle partitions a segment at rectangle boundary crossings and tests open intervals. The sector oracle projects onto radial segments in world coordinates. The contact contract explicitly excludes equality at 0.15. `reduceSequence` produces a deletion-minimal failing sequence for a deterministic predicate, not a globally shortest counterexample. The reducer is tested with a synthetic predicate; automatic failure capture and a persistent regression corpus remain future work.

```sh
npm run mutation
npm run quality
npm run verify
npm run verify:build
```

Mutation results are scoped to five oracle tests and twelve manually selected changes. Runtime source was not changed. No new design or memory campaign was executed; historical reports are not current release evidence. Production release remains unqualified.

## v4.7 — Stateful gameplay assurance

`npm run stateful` executes 20 deterministic mixed-roster tactical runs and audits each tick against clock, transaction, attack and enemy telegraph invariants. `src/stateful.mjs` exposes trace, capture and corpus replay. The regression fixture in `tests/` records an injected gameplay-clock fault, reduced from three inputs to one. It is not a discovered production defect. `npm test` also checks save/restore continuation. The auditor is an invariant checker, not a complete independent dungeon simulator. Corpus capture is explicit; the campaign reports failures but does not automatically persist them. Existing historical design/memory reports are not fresh release evidence. Browser and OCI qualification remain blocked.

## v4.8 — Resource Economy

The browser-compatible `templates/web/economy.mjs` exports an in-memory integer resource ledger with mint, burn, transfer and atomic crafting. Account capacity and per-account resource caps are enforced before commit. Successful transaction IDs are idempotent; conflicting retries are rejected. The caller is responsible for authorization. No durable storage, multiplayer security, reward integration or market pricing is provided.

```js
import { Economy } from './templates/web/economy.mjs';
const e = new Economy({resources:[{id:'gold',cap:100}],accounts:[{id:'player',capacity:100}]});
e.execute({id:'reward-1',kind:'mint',account:'player',resource:'gold',amount:10});
console.log(e.balance('player','gold'));
```

Run `npm run economy` for three focused tests including 2,000 seeded commands (1,423 committed, 577 rejected), rollback checks and independent BigInt ledger reconciliation. The oracle checks committed ledger consistency, not completeness of acceptance decisions. Historical evidence files are retained for reference and are not fresh v4.8 release evidence. The economy module is packaged but not wired into either reference game's gameplay. Full release remains unqualified.

## v4.9 — Rewards and reachable resource growth

Run `npm run rewards` for eligibility, ledger replay, deterministic loot, level thresholds and bounded recipe search. `Rewards.qualify` is a trusted caller operation; it is not authentication. Reward IDs are reserved by convention only. Eligibility must be re-established after restore. `restoreEconomy` reconstructs a snapshot in memory, not durable storage or authenticated persistence. `searchExploit` returns a reachable inventory dominating the initial inventory, not proof of infinite growth or a general arbitrage solver. Capacity limits still apply. Loot is deterministic, not cryptographically secure. No UI integration or new economy mutation campaign in this version.

## v5.0 — Integrated campaign

Run `npm run campaign` for the headless integration tests. Serve `dist` using `python -m http.server 8000 --directory dist` and open `/campaign.html`. The original game remains available at `/index.html`.

The campaign coordinates dungeon ticks, death-triggered ore and XP, post-victory forging (2 ore, one permanent blade), and successive seeded dungeons. The blade increases damage from 1 to 2 on subsequent stages. A draft economy is committed only after all reward legs succeed. Save/restore replays the complete command history and compares the resulting snapshot. This is local, synchronous and not tamper-authenticated. The campaign uses a simplified separate Canvas UI; browser execution, human playtesting, long-run performance, and durable storage remain unverified. History is capped at 100,000 commands and stages at 100. No multiplayer authority or economic mutation campaign is claimed. Historical experiment reports are not fresh v5.0 evidence.

## v5.1 — Longitudinal balance assurance

`npm run longitudinal` runs a paired six-stage experiment on seeds 0–3, with tactical navigation held constant and either saving ore or forging once when eligible. All 48 stages completed; save took 13,632 ticks and forge 12,708 ticks (6.78% less). Final mean ore was 13.5 versus 11.5. Every stage was audited and every complete campaign replayed. See `evidence/longitudinal.json` for per-stage outcomes, HP, kills, ore, XP and damage. These are overlapping map sequences, not independent human trials. Timeout is distinct from loss. The initial larger experiment exceeded the execution budget; no result is claimed for it.

`Campaign.worldView()` returns a detached world without copying the economy ledger. The browser loop uses it for status checks. No performance improvement is claimed without a benchmark. Fixed the duplicate CAM-001 control registration by retaining the camera control and assigning CAMPAIGN-001 to the existing campaign test. 139 tests passed, 115/116 controls passed (browser blocked), local core rerun and 50-file build verification passed. Historical evidence is not fresh release evidence. No new equipment tree, recurring sinks, fault injection, checkpoint storage or human balance validation in this version.

```sh
npm run longitudinal
npm run quality
npm run verify
npm run verify:build
```

## v5.2 — Strategic equipment economy

Five purchasable items: edge (2 ore, damage 2), tempo (4 ore, requires edge, windup 8), armor (2 ore, HP 6), fortify (4 ore, requires armor, HP 7), ration (2 ore, +2 HP for next dungeon only). Purchases are restricted to won stages; permanent purchases are unique. Legacy forge remains available. Old snapshot shape is accepted only after exact replay comparison.

```sh
npm run strategy
npm run quality
npm run verify
npm run verify:build
```

Actual paired experiment: three seeds, four policies, five stages each; all 60 stages won, all 12 campaigns replayed. Save/offense/defense/supply ticks: 8678/8108/8678/8678. Final mean ore: 11.33/5.33/5.33/3.33. Final mean HP: 5/5/7/7. No survival benefit demonstrated; supply is inferior to permanent defense on these observed endpoints. Small deterministic sample, not human playtesting. Browser blocked; historical evidence not refreshed. No production release claim.

## v5.3 — Encounter pressure assurance

`new Campaign(seed, profile)` supports `classic` (default, unchanged), `attrition`, and `burst`. The latter two use validated three-enemy rosters and persist the profile in replay snapshots. Run `npm run pressure` for the paired matrix (two seeds, two profiles, four policies, three stages). Evidence: `evidence/pressure.json`. All 48 stages completed and all 16 campaign replays matched. Offense reduced ticks and improved final HP relative to saving in both profiles. This is a small deterministic experiment, not a human balance study. Roster speeds are fixed in these profiles; the classic stage speed curve does not apply. No browser profile selector, adaptive consumable policy, fault injection, or independent holdout is implemented. Historical evidence is not fresh release evidence.

## v5.4 — Directional Guard

Opt-in `new Campaign(42, 'burst', true)` accepts `guard: true` in tick input. Idle guard blocks attacks within a 120-degree forward sector, costs 25 stamina per successful block, and prevents one HP of damage. Stamina regenerates one point per non-guard gameplay tick, capped at 100. Guard suppresses buffered attacks; movement remains available. Fully blocked attacks emit guard and enemy_miss events. Default campaigns are unchanged.

Run `npm run defense` for 12 paired actual dungeon runs, ledger audits and full replay checks. See `evidence/defense.json`. This is a headless experiment, not human balance validation. Browser guard controls, dodge, parry, defense equipment integration and fault injection remain pending.

## v5.5 — Optional counterplay controller

`new Campaign(42, 'burst', true, true)` enables dodge and parry inputs. Dodge costs 35 stamina, protects for six gameplay ticks and recovers for twelve. Parry costs 20, protects against frontal hits for three ticks, and consumes its window on success; recovery lasts fifteen ticks. Dodge takes priority over parry; active/recovery actions suppress attack and guard. These are timing windows, not a displacement dash or counterattack. Existing default modes retain their original event names. Counterplay mode emits `enemy_countered` and `enemy_blocked` separately. Browser input, full unified attack migration, equipment modifiers and mutation coverage remain pending. Historical evidence is not refreshed by this upgrade.

Run `node --test tests/actions.test.mjs` and `npm run quality`.

## v5.6 — Swept dodge and action assurance

Opt in with `new Campaign(42, 'burst', true, true, true)` or runtime `dodgePhysics:true` with counterplay enabled. Dodge locks the initial facing and attempts 0.2 world units per gameplay tick for six ticks using existing swept collision. Old configurations retain their behavior. `dodge_start` and `dodge_move` expose actual movement. No riposte or browser controls added.

Run `node --test tests/action-physics.test.mjs` for 30,000 absolute-deadline action comparisons and 30 seeded physics/replay traces. The deadline oracle covers the isolated action controller, not the full combat system. Historical evidence is retained but not regenerated unless explicitly run.

## v5.7 — Action transaction ledger

Opt-in `actionLedger: true` requires counterplay. Campaign constructor accepts a sixth boolean argument. Each run has sequential dodge/parry IDs, start/end records, and reason-coded stamina deltas. Terminal cleanup closes pending counterplay actions. `src/action-audit.mjs` reconstructs resource balances and action IDs; it is not a complete combat oracle or durable transaction store.

```js
const campaign = new Campaign(42, 'burst', true, true, true, true);
```

Validation: `node --test tests/action-ledger.test.mjs`, `npm run quality`, `npm run verify:build`. 30 seeded traces × 140 submitted inputs, terminal cleanup and replay, tamper rejection and Campaign restore. 151 core tests passed, 127/128 gates passed, browser blocked, 55 build files verified. Historical evidence is retained, not regenerated. Riposte, attack/guard identity unification, durable atomicity and mutation testing remain open.

## v5.8 — Combat Transaction Integrity

- Fixed delayed action debit acceptance in the independent ledger audit.
- Removed positional control lookup from EVD-002.
- Added INT-001/002 regression and resource boundary tests.
- `npm run mutation:combat` executes twelve single-site production mutations in temporary copies against nine targeted tests. Reports include source hashes, test hashes, exit codes and TAP logs. Baseline must pass; execution errors are not credited as detected faults.
- Observed: 12 killed, 0 survived, 0 inconclusive; 153 core tests passed, 129/130 controls passed, 55 build files verified. Browser blocked by administrator policy.
- Scope: selected mutations only, not exhaustive fault coverage. No riposte, durable transaction atomicity or full event reconciliation added. Historical evidence is retained for reference, not refreshed release evidence.

## v5.9 — Combat event reconciliation

`src/combat-reconcile.mjs` independently projects authoritative roster combat events into HP balances, unique damage identities, enemy attack outcomes and pending transactions, and cross-checks guard debits against the action ledger. This is an offline audit, not a replacement runtime or a proof of collision correctness. Existing save formats are unchanged.

Run `node --test tests/combat-reconcile.test.mjs` for eight seeded combat traces with exact replay and three tamper cases. Riposte, atomic persistence and cross-system production mutations remain future work.

## v6.0 — Transactional Gameplay Kernel

Optional Node.js coordinator (`src/gameplay-transaction.mjs`) stages Campaign commands by replaying the committed snapshot, validates economy and supported combat profiles, and commits the draft and receipt registry only after successful verification. Request IDs are scoped to the coordinator instance; identical retries return detached receipts, conflicting IDs and stale versions are rejected. Four pre-commit fault points are available for tests. The control registry now rejects duplicate IDs at compilation.

```js
import { GameplayTransaction } from './src/gameplay-transaction.mjs';
const game = new GameplayTransaction();
game.execute({id:'first',expectedVersion:0,command:{kind:'tick',input:{right:true}}});
```

Run `node --test tests/gameplay-transaction.test.mjs` for targeted verification. This is synchronous in-memory staging, not durable ACID persistence. Full history replay per command is expensive and unbenchmarked; browser gameplay still uses the original Campaign API. Receipt restoration, crash recovery, riposte and cross-domain causal reward verification remain future work. Historical evidence is not fresh release evidence.

## v6.1 — Persistent transaction journal

Node-only `Journal(dir)` wraps the default Campaign transaction coordinator. Each successful command publishes a numbered JSON record using a synced temporary file, exclusive hard link and directory fsync. Recovery replays records and verifies sequence, hash chain and state digest. Retry receipts survive restart. Use a dedicated directory on a local filesystem supporting hard links and directory fsync. A failed publication requires reopening. Orphan dot-files are ignored. This is not a database, and deletion of the final suffix cannot be detected without an external trusted head. No checkpoint or incremental replay optimization yet; the current implementation is deliberately expensive. Fault injection kills the current process; use only in isolated test workers.

```js
import {Journal} from './src/journal.mjs';
const game = new Journal('./save-journal');
game.execute({id:'first',expectedVersion:0,command:{kind:'tick',input:{right:true}}});
```

Run `node --test tests/journal.test.mjs` for restart, corruption, missing middle record and real SIGKILL tests. Historical evidence is not fresh release evidence.

## v6.2 — Incremental state fork

Campaign.fork and GameplayTransaction.fork isolate current state without replaying gameplay history. Journal uses the fork and indexed receipt lookup; existing record format and full replay recovery remain unchanged. Economy ledger reconstruction, history cloning, hashing and full audits still scale with state size. No checkpoint or compaction is implemented.

Run `node --test tests/state-fork.test.mjs` and `node src/journal-benchmark.mjs`. Benchmark evidence is in `evidence/journal-benchmark.json` (single local run, idle ticks, no comparative baseline). Browser and production release remain unverified.

## v6.3 — Persistent checkpoints

`Journal.checkpoint()` publishes a schema-1 snapshot via temporary file, file fsync, rename and directory fsync. Recovery validates the entire retained hash chain, binds the checkpoint to the corresponding committed state digest and receipt sequence, hydrates the state, then executes only the tail. `new Journal(dir,{checkpoint:false})` explicitly selects full replay for independent comparison or recovery from a damaged checkpoint. No automatic fallback, pruning or multi-writer guarantee. Hydration is for locally verified snapshots, not untrusted imports. Checkpoint creation is explicit, not periodic.

```sh
node --test tests/checkpoint.test.mjs
node src/checkpoint-benchmark.mjs
npm run quality
npm run verify:build
```

Linux / Node 22.16.0: 164 core tests passed, 140 controls passed, browser blocked, 55 build files verified. Five paired recovery measurements per workload (100/300/600 idle commands, tail 10) are in `evidence/checkpoint-benchmark.json`. All recovered states matched full replay. Two actual SIGKILL checkpoint publication tests passed. Prefix scanning, receipt storage and economic ledger reconstruction remain history-dependent. No power-loss or Windows filesystem qualification. Historical evidence is not fresh release evidence.

## v6.4 — Offline journal segmentation

`compact(dir, {limit: 256})` from `src/segments.mjs` packs consecutive loose records into immutable, checksummed JSON segments. Stop **all** writers before maintenance. The segment is synced and published before loose records are retired. Recovery accepts identical overlapping loose copies after interruption, rejects conflicts and overlapping segments, and validates the full record chain. Checkpoints and full replay remain supported. No history is discarded. A stale writer check is not a concurrent-writer lock; concurrent compaction is unsupported. The current implementation scans the journal on new writes, so this is a correctness-first prototype, not a throughput optimization. Hidden temporary files from killed processes may remain. No external trusted head or power-loss guarantee.

```js
import {compact} from './src/segments.mjs';
compact('./save-journal', {limit: 256});
```

Run `node --test tests/segments.test.mjs` for compaction equivalence, corruption, stale writers and three actual SIGKILL interruption points.

## v6.5 — Cooperative storage authority and persistence policy

`Journal.execute`, `Journal.checkpoint` and `compact` acquire the same atomic directory lock (`.writer-lock`). Contention fails immediately. A killed writer leaves the lock behind; an operator must stop and verify all writers are dead before removing the empty lock directory. Never remove a live lock. Read-only recovery is not synchronized with active compaction; quiesce writers for recovery. This is a cooperative local filesystem protocol, not a distributed lease or fencing system.

```js
import { PersistencePolicy } from './src/persistence-policy.mjs';
const store = new PersistencePolicy('./save', {interval:100, limit:256, retain:20});
const result = store.execute({id:'first',expectedVersion:0,command:{kind:'tick',input:{}}});
```

Maintenance runs after successful new commits at the configured interval. Maintenance failure is reported separately from the committed receipt; retries do not repeat maintenance. Checkpoint and compaction each acquire their own lock, not a combined atomic transaction. Full inventory scans remain; no manifest fast path, batching, storage budget, fencing or automatic stale-lock recovery is claimed. Historical crash tests now explicitly remove the abandoned lock after confirming the child was killed. Run `node --test tests/storage-policy.test.mjs` for new controls. Historical performance evidence is not current-version benchmarking.

## v6.6 — Recoverable Storage Authority (Linux)

Storage operations and Journal construction now share a nonblocking kernel advisory flock on `.authority.lock`. The inherited file descriptor retains ownership after the flock utility exits; process death closes the descriptor. Never delete the lock inode. Requires Linux, `/usr/bin/flock` (util-linux), and a local filesystem supporting flock. No new npm dependencies. Stop all older writers before upgrading; a legacy `.writer-lock` blocks access until an administrator verifies quiescence and removes it. This is not distributed fencing. Full inventory scanning remains; recovery manifest and fast commit are deferred. Callbacks must be synchronous. Historical benchmarks are not current-version measurements.

Validation: 169 core tests passed, browser blocked, 55 build files verified. Existing seven publication/compaction SIGKILL scenarios now recover without manual lock removal; AUTH-001 additionally verifies kernel lock release, read exclusion and legacy lock rejection.

## v6.7 — Recovery Manifest

A local `.head.json` records the committed version and digest. Startup validates the entire journal and reconciles a lagging manifest; a manifest ahead of the journal is rejected. Normal new commits and checkpoints compare the manifest instead of scanning historical records. The record is synced before manifest publication; existing SIGKILL tests exercise recovery from the gap. All cooperating writers must use v6.7; offline migration only. The manifest is not an external trust anchor. Historical corruption is checked on reopen, not on every commit. Linux flock remains required. No claim of constant-time total commit or measured speedup is made.

## v6.8 — Atomic simulation batches

Journal and GameplayTransaction accept `{id, expectedVersion, command:{kind:'tickBatch',inputs:[{}, {right:true}]}}`. Each batch contains 1–120 ordinary tick inputs, executes in an isolated draft and commits one receipt/version. Campaign history retains individual ticks. Invalid input or terminal-state suffix rejects the entire batch. Kill rewards remain inside the same draft. Callers must flush before separate business commands; no automatic buffer or timer is supplied. Old single-tick requests remain supported. Checkpoint head validation now actually uses the manifest rather than scanning inventory. Linux flock remains required. Run `node --test tests/batch.test.mjs` and `node src/batch-benchmark.mjs` for evidence. The benchmark is idle-only, not a real-time gameplay latency guarantee.

## v6.9 — Simulation Coordinator

`src/simulation-coordinator.mjs` provides a synchronous caller-driven input buffer (default 30 inputs, 500 ms). Call `input(input)` each simulation step and `poll()` from the host loop; `flush()` commits explicitly. Reward ledger changes and terminal transitions force immediate batch publication. `business(id, command)` flushes dependencies before executing forge, buy or advance. `snapshot()` distinguishes speculative and durable state. Failed commits block admission until `recover()` reopens the journal, checks any ambiguous receipt and discards volatile inputs. Recovery is not automatic retry. Use unique business IDs. Linux flock remains required. No background timer, asynchronous worker, frame latency guarantee or independent reward oracle is provided. COORD-001/002 cover count/time triggers, stale writer recovery, actual combat rewards and terminal barriers. Historical benchmark reports are not v6.9 measurements.

## v7.0 — Asynchronous persistence transport

Node.js worker_threads owns Journal execution. `AsyncPersistence(dir,{limit:4})` exposes `ready()`, `execute(request)`, `snapshot()`, `pending`, `close()` and `abort()`. FIFO includes one in-flight request; callers supply expectedVersion and stable request IDs. Await acknowledgement before treating a business command as durable. On failure, abort, reopen and retry the identical request or inspect receipts. Abort may leave a committed request. No automatic retry or timeout. Full snapshots cross the worker boundary. This is a transport foundation, not an integration with the synchronous SimulationCoordinator or browser runtime. Linux flock remains required. No frame latency or production durability claim.

```js
import {AsyncPersistence} from './src/async-persistence.mjs';
const store = new AsyncPersistence('./save-journal');
try {
  const state = await store.ready();
  await store.execute({id:'example',expectedVersion:state.version,command:{kind:'tickBatch',inputs:[{},{}]}});
} finally { await store.close(); }
```

Run `node --test tests/async-persistence.test.mjs` for worker ordering, queue bounds, abort/reopen and stale writer recovery.

## v7.1 — Async Simulation Runtime

`AsyncSimulation` integrates speculative Campaign execution with the native persistence worker. Await `ready()` before input. `input()` and `poll()` return null when buffered or a promise when a durability barrier triggers. Await that promise before accepting more inputs. `business(id, command)` flushes dependencies first; `close()` flushes remaining inputs. `recover()` reopens the worker, reconciles the outstanding request and discards volatile inputs. `abort()` abandons volatile state.

```js
import {AsyncSimulation} from './src/async-simulation.mjs';
const runtime = new AsyncSimulation('./save-journal');
await runtime.ready();
await runtime.input({right:true});
await runtime.close();
```

Single in-flight batch, caller-driven clock, Linux storage authority. No automatic restart, timeout, byte budget, browser integration or frame-rate guarantee. Reward detection uses existing economy state, not an independent oracle. Run `node --test tests/async-simulation.test.mjs` for real worker combat and stale-writer recovery tests. Historical evidence files are retained and are not new release evidence.

## v7.2 — State replication and worker reliability

Default Worker acknowledgements now carry an append-only history/receipt delta plus the current remaining campaign fields and SHA-256 of the reconstructed snapshot. `incremental:false` retains full snapshot transport for comparison. Startup/reopen still transfers a full snapshot. `deadlineMs` (default 30000) covers startup and each dispatched request, not queue residence. Timeout rejects outstanding requests and initiates worker termination; await abort before reopening. `maxQueueBytes` (default 1048576) bounds queued request JSON bytes, not actual heap or structured-clone wire size. `receivedBytes` counts JSON-encoded incoming messages.

Validation: REP-001 compared 20 ten-input idle batches using two real workers, with exact snapshot equality and digest tamper rejection. JSON message totals: 54,629 incremental vs 128,684 full (57.55% reduction, includes startup). REP-002 checks byte rejection and startup timeout. Existing combat and recovery tests pass with default incremental transport. 180 core tests, 156 PASS gates, browser BLOCKED, 55 build files verified. See evidence/replication.log and evidence/report.json.

Limitations: full world/economy still transmitted; full history hashing, prefix comparison and state cloning remain. No independent reward oracle, in-flight timeout fault injection, frame latency benchmark, automatic restart, response byte cap or cross-platform lock adapter. Historical reports are not fresh v7.2 evidence. Full release and mutation campaigns not rerun. Linux flock remains required. No production readiness claim.

## v7.3 — Bounded history foundation

- `src/history-commitment.mjs`: bounded recent-history projection and domain-separated SHA-256 chain. The encoding is JSON.stringify, not canonical JSON; use JSON-compatible records with stable property order. The projection is not wired into Campaign or Journal and does not replace their authoritative history.
- Compaction reconciles the durable head under the storage lock before retiring loose records, preventing a stale writer from missing an archived unpublished head.
- `node --test tests/history-commitment.test.mjs`: two targeted tests passed, including 120,000 synthetic records with 64 retained and an independent hash reference, plus manifest lag/compaction regression.
- Full quality run attempted but timed out in this environment; historical evidence is not current release evidence. Campaign's 100,000-command limit remains. No production readiness or performance improvement claim.

## v7.4 — Persistent history archive projection

`src/history-archive.mjs` reconstructs the bounded recent-history projection from the authoritative journal, expanding tick batches into individual campaign commands. It supports loose and compacted records without changing the existing save format.

```js
import { archiveHistory, auditArchive } from './src/history-archive.mjs';
const projection = archiveHistory('./save-journal', { limit: 64 });
// Stop all writers before running the offline replay audit.
auditArchive('./save-journal', { limit: 64 });
```

The projection is read-only and does not truncate Campaign history. The inventory loader still loads all records into memory. The offline audit independently replays the journal, but shares the history hash implementation. This release does not remove the 100,000-command Campaign limit. Historical evidence reports are not current release attestations.

Validation: `node --test tests/history-archive.test.mjs tests/history-commitment.test.mjs` (3 passed); `npm run verify:build` (55 files passed). See `evidence/archive-v74.log`.

Full core regression: 183/183 passed; see `evidence/core-v74.log`. Browser and release gates were not rerun.

## v7.5 — Opt-in Campaign state migration

`src/campaign-v2.mjs` verifies a legacy snapshot by replay, projects its history into a bounded recent window and hash commitment, and continues actual Campaign simulation without retaining the complete command history. `migrationEnvelope` binds the compact state to the legacy snapshot; `verifyMigration` requires that authoritative legacy snapshot. This is an in-memory migration path, not a new durable journal format. Existing journal and worker APIs remain unchanged. Economy and world event history may still grow. No claim of bounded total memory or production readiness is made.

```js
import {CampaignV2} from './src/campaign-v2.mjs';
const game = new CampaignV2(undefined, 64);
game.dispatch({kind:'tick', input:{right:true}});
console.log(game.snapshot());
```

Run `node --test tests/campaign-v2.test.mjs` for combat/progression equivalence and migration tamper rejection. Historical evidence files are not current release attestations.

## v7.6 — Opt-in durable V2 branch

`migrateJournal(source, destination, {limit:64})` verifies the legacy journal by full replay and publishes an exclusive, fsynced migration envelope in a separate directory. Stop legacy writers before migration and keep the source frozen and available at its original absolute path. `new JournalV2(destination)` verifies the source boundary and replays the new branch. `execute(request)` accepts the existing request contract, including batches and historical retries. The old journal is not replaced. A failed execution poisons the instance; reopen before further use. This prototype does not provide independent checkpoints, a bounded receipt index, external trust anchors, V2 compaction, or worker integration. Recovery replays the legacy source and V2 tail; tail deletion is not independently detected. Linux local filesystem only. Process-kill tests are not power-loss certification.

```sh
node --test tests/journal-v2.test.mjs
npm test
npm run verify:build
```

## v7.7 — V2 storage authority

Journal V2 now publishes a durable `.head.json` after each record, checks the anchor against replay, and repairs a lagging anchor after a record-publication crash. Existing V2 stores without an anchor are bootstrapped on open; deletion or coordinated rollback of both anchor and records is not detected. Pre-publication command rejection restores the original campaign and receipt map; publication failures require reopening. The legacy source must remain frozen and available. Independent checkpoints, persistent receipt indexing, worker integration and long-session benchmarks remain outstanding.

Validation: 188/188 core tests, 3/3 Journal V2 tests, 55/55 build files. See `evidence/core-v77.log`, `evidence/durable-v77.log`, `evidence/build-v77.log`. Older reports are historical; full release and browser gates were not rerun.

## v7.8 — Autonomous checkpoint recovery

Opt-in JournalV2 supports `journal.checkpoint()` and `new JournalV2(dir, {checkpoint:false})` for legacy-backed full replay audit. Checkpoints are atomically replaced after file sync and directory sync. Recovery binds the compact campaign to the migration or transaction digest, validates V2 receipt identities against records, and replays the tail. After a successful checkpoint the directory can recover without the legacy source. Keep a separate legacy backup for audit.

```js
import { JournalV2 } from './src/journal-v2.mjs';
const journal = new JournalV2('./compact-save');
journal.checkpoint();
```

Trust boundary: local files are trusted, not externally authenticated. Legacy receipt digest is stored in the checkpoint itself and does not independently authenticate legacy receipts. Checkpoint hydration is not a full semantic replay. All V2 records are still read and all receipts retained. No automatic checkpoint scheduling, segment compaction, worker integration, power-loss certification or long-session performance claim. Full replay requires the original frozen legacy source. Historical evidence files are not current release evidence.

Validation: 190 core tests passed, 5 Journal V2 tests passed, 55 build files verified. Full release and browser gates not run. See `evidence/core-v78.log`, `evidence/checkpoint-v78.log`, `evidence/build-v78.log`.

## v7.9 — Incremental receipts and record-at-a-time recovery

Journal V2 no longer copies the entire receipt Map for each commit. The receipt is inserted only after record and head publication. Recovery validates records individually rather than retaining a full array of parsed records; directory names and receipts still grow with transaction count. Newly migrated stores bind legacy receipt digests in the migration manifest; old manifests remain compatible and lack this stronger binding. DUR2-006 tests a rehashed checkpoint with a forged legacy receipt. No persistent disk receipt index or bounded-memory claim is made. Historical evidence is not a v7.9 release attestation. Full release gates, browser and long-session performance were not run.

## v8.0 — Experimental persistent receipt index

Opt in with `new JournalV2(directory, {diskIndex: true})` on Node 22.13+ with built-in experimental `node:sqlite` (tested on 22.16.0), Linux flock and a local trusted filesystem. Call `close()` when finished. Default Map mode remains compatible with Node 20. The SQLite database is a derived index, rebuilt atomically from verified journal/checkpoint receipts on every open; never use it as an independent source of truth. Opening another indexed instance invalidates the previous instance for writes. Journal publication and head publication precede index insertion; reopen after publication failure. External modification of a live database is outside the trusted filesystem model.

```js
const j = new JournalV2('./compact-save', {diskIndex: true});
try { console.log(j.receipt('old-transaction')); } finally { j.close(); }
```

RID-001 tests historical retry, conflicting requests, corrupt index rebuild without legacy source, stale index writer rejection, and replay equivalence. Startup still materializes all receipts in a Map before building SQLite; snapshots and checkpoints still materialize all receipts. No bounded-memory or performance claim. No segment compaction, long-session benchmark, or index-specific process-kill matrix in this release. SQLite is an optional runtime dependency provided by Node, not an npm package. Full quality run: 192 core tests passed, 168 controls passed, browser control blocked by environment policy; 55 existing build files verified. Full release admission not run.

## v8.1 — Staged SQLite bootstrap

Opt-in `new JournalV2(dir, {diskIndex:true})` now streams verified receipts directly into a temporary SQLite transaction instead of constructing an intermediate receipt Map. The index is published only after recovery verification. `compactSnapshot()` returns `{version,campaign}` without materializing receipts; `snapshot()` remains backward compatible. Checkpoint JSON and legacy replay still materialize historical receipts; this is not bounded-memory recovery. No checkpoint schema change or performance admission is claimed. SQLite remains experimental on the tested Node 22.16.0 and Linux flock is required. Browser validation remains blocked. RID-002 verifies staged recovery and compact snapshot equivalence. See evidence/quality-v81.log and evidence/index-v81.log.

## v8.2 — Checkpoint V3 / receipt archive

Opt in with `journal.checkpoint({schema:3})`. Existing V2 checkpoints remain readable and the default writer remains V2. V3 stores compact campaign state and a content-addressed NDJSON receipt archive descriptor. Archive publication precedes checkpoint replacement; recovery streams receipts into the staged SQLite index (or Map), checks archive count and SHA-256, legacy receipt commitment and journal request binding. Keep the hidden archive files when copying a save. Old archives are retained; no garbage collection is implemented. This is not an external trust anchor. Full archive rewriting and journal verification remain linear; no 100K workload or V3-specific process-kill test was executed. See evidence/index-v82.log and evidence/quality-v82.log for current execution evidence.

## v8.3 — Incremental receipt archives (opt-in)

Use `journal.checkpoint({schema:4})` to publish an ordered manifest of immutable content-addressed receipt segments. Subsequent checkpoints reuse the verified prefix and write only new receipts. SQLite uses a version-range query; the Map fallback still materializes its values. Recovery checks segment continuity, counts, content hashes, legacy receipt commitment, journal request binding and campaign state. V2/V3 readers remain supported. Existing segments are re-read before publication, so checkpoint read cost remains linear. No automatic garbage collection or segment crash matrix yet; retain all archive files. The manifest grows with checkpoint count. Local trusted filesystem only.

Validation: RID-004 checks prefix reuse, no-op checkpoint, tail replay, legacy-independent recovery, historical retry and corrupted prefix rejection. `npm run quality`: 195 core tests PASS, 171 controls PASS, one browser control BLOCKED. `npm run verify:build`: 55 files PASS. No long-session benchmark or full release admission was executed.

## v8.4 — Archive lifecycle

`collectArchives(directory, {dryRun: true})` lists unreferenced content-addressed receipt archives. Explicit `dryRun: false` deletes candidates under the storage lock. Requires a current, integrity-checked checkpoint and verifies its referenced archives. Offline maintenance only: retain external backups separately; no external checkpoint references are tracked. Never deletes journal records. RID-005 exercises collection, stale checkpoint rejection and directory relocation without legacy storage. `node src/archive-benchmark.mjs 10000` measures synthetic receipt archive writes, not full game transactions. Full core regression: 196 passed. Full release/browser gates not rerun; earlier evidence is historical.

## v8.5 — Storage fault assurance

- RID-006 executes real child-process SIGKILL before and after V4 checkpoint publication, removes the legacy source, compares the recovered full snapshot, retries the committed request, checkpoints again and runs archive collection.
- 197/197 core tests, 6/6 receipt-index tests, 55 build files verified. See `evidence/*-v85.log`.
- The 100K synthetic archive benchmark exceeded the 120-second execution budget while core regression ran concurrently. No complete benchmark result; see `evidence/archive-benchmark-v85-status.json`.
- Full quality/release gates were not rerun; earlier reports are historical. No power-loss, SQLite publication, mid-GC or end-to-end performance admission is established.

```sh
node --test tests/receipt-index.test.mjs
npm test
npm run verify:build
node src/archive-benchmark.mjs 100000
```

## v8.6 — Progressive archive diagnostics

Run `node src/archive-diagnostics.mjs run 100000 10000` for isolated synthetic archive workloads. Each child emits stage records; incomplete runs block admission. The retained 100K experiment completed both modes (10 stages each): full 2457.21 ms, incremental 1142.66 ms; 550000 vs 100000 written receipts; retained archive bytes 57416782 vs 10466680; process peak RSS 79788 vs 53196 KiB. Incremental mode additionally verified 450000 prior receipts. These are single-run component measurements, not end-to-end transaction or physical disk-write measurements. The gate checks completeness and write counts, not latency or memory budgets. See `evidence/archive-diagnostics-v86.json`.

Current quality run: 198 core tests passed, browser blocked, source unchanged; 55 build files verified. Full release, independent attestation and production performance admission remain unverified. SQLite publication and GC crash matrices remain pending. Node 22.16 was used; SQLite mode requires a Node version supporting node:sqlite and local Linux flock.

## v8.7 — Verification policy and real storage workload

`journal.checkpoint({schema:4, verification:'cached'})` opts into a process-local segment verification cache keyed by path, version range, digest and file identity (device, inode, size, mtimeNs, ctimeNs). Default `full` and restart recovery retain full scans. This is a trusted-local-filesystem optimization, not an authenticated integrity proof or protection against concurrent hostile modification. The cache is not a hierarchical manifest.

Run `node src/storage-benchmark.mjs 100` for a paired real idle-input workload: 100 durable batches of ten inputs per policy, ten checkpoints, SQLite index, legacy removal and recovery equality. Single sequential trial; no performance admission claim. See `evidence/storage-benchmark-v87.json`. `INTG-001` tests cache reuse, changed bytes and cold verification.

## v8.8 — Journal V2 compaction

Offline `compactV2(dir, {limit:256, retain:0})` from `src/segments-v2.mjs` consolidates committed loose records into immutable segments. The durable head must match the complete chain. Publication and directory synchronization precede retirement. Recovery accepts identical loose duplicates after interruption and rejects conflicts, overlaps and chain gaps. Checkpoint and full replay use the same inventory. Back up before maintenance; older versions cannot read compacted V2 journals. Recovery now materializes the complete record inventory in memory, a regression risk for large histories. No async integration or mixed gameplay benchmark is claimed.

```sh
node --test tests/segments-v2.test.mjs
npm test
npm run verify:build
```

Evidence: `evidence/segments-v88.log`, `evidence/core-v88.log`, `evidence/build-v88.log`. Earlier quality reports are historical; full quality gate was not rerun for this release.

## v8.9 — Async V2 persistence

`new AsyncPersistence(dir, {backend: 'v2', limit: 1})` opens an existing migrated Journal V2 in a worker thread using SQLite. The default remains `legacy`. V2 acknowledgements carry compact campaign snapshots, not the full receipt history. `incremental` applies only to legacy transport. Await each business acknowledgement before proceeding. Stable request IDs permit historical retries. Stop the worker before offline checkpoint/compaction.

```js
import {AsyncPersistence} from './src/async-persistence.mjs';
const worker = new AsyncPersistence('./migrated-save', {backend: 'v2'});
const state = await worker.ready();
await worker.execute({id:'example', expectedVersion:state.version, command:{kind:'tickBatch',inputs:[{}]}});
await worker.close();
```

Evidence: `evidence/async-v89.log` (598 gameplay ticks, 22 transactions, equipment purchase, stage advance, historical retry and portable segmented recovery); `evidence/core-v89.log` (201 passing tests (rerun: 18.44 seconds)); `evidence/build-v89.log` (55 files verified). Full quality gates not rerun. V2 speculative coordinator, worker crash injection, automatic maintenance, streaming recovery and repeated performance experiments remain outstanding. Compact transport excludes receipt history but world and economy state can still grow. No production admission claimed.

## v9.0 — Runtime integration (opt-in)

`AsyncSimulation(dir, {backend: 'v2', limit: 30, maxAgeMs: 500})` now hydrates Campaign V2, batches speculative inputs, flushes on economy/terminal changes, and reconciles durable acknowledgements. Legacy remains the default. Call `ready()`, `input(input)`, await any returned promise before accepting more inputs, and call `poll()` to enforce the age threshold. Use `business(id, command)` for purchases and progression. `recover()` discards unsubmitted inputs and reopens the selected backend; for an ambiguous V2 request it retries the original identity only if the durable version has reached its expected commit version. Conflicts block recovery. This is a caller-driven coordinator, not a real-time rendering loop.

```js
import {AsyncSimulation} from './src/async-simulation.mjs';
const sim = new AsyncSimulation('./migrated-save', {backend:'v2'});
await sim.ready();
const pending = sim.input({right:true});
if (pending) await pending;
await sim.flush();
await sim.close();
```

Evidence: `evidence/runtime-v90.log` (599 ticks, 21 gameplay barriers, version 24), `evidence/compat-v90.log` (3 passing compatibility tests), `evidence/core-v90.log` (partial run, timeout; 174 passing TAP entries, no complete summary). Build verification passed 55 files. Full release and browser gates not rerun. Worker crash recovery, frame latency and multi-stage stress are not established. Removed accidentally nested v8.8 repository from distribution; historical evidence in the top-level repository remains historical.

## v9.1 — Fixed-step runtime assurance

`src/game-loop.mjs` provides a host-driven frame pump and an asynchronous timer-driven `run()` method. Defaults: 60 Hz, five catch-up ticks, 2048 rolling timing samples. Backpressure pauses simulation and accounts for elapsed stalled time; excessive catch-up time is dropped explicitly. `drain()` waits for pending work and flushes the coordinator. The caller owns coordinator initialization and shutdown.

```js
import { GameLoop } from './src/game-loop.mjs';
// sim is an initialized AsyncSimulation instance
const loop = new GameLoop(sim, { sample: () => ({ right: true }) });
await loop.run({ signal: abortController.signal });
console.log(loop.metrics());
```

Run `npm run runtime:stress` for three actual campaign stages with a virtual 60 Hz clock and real processing timings. This is not a wall-clock FPS benchmark. `LOOP-001` checks catch-up and backpressure; `WCR-001` kills a separate worker-host process before and after journal publication and retries via the production client. It does not inject faults into the production worker protocol itself. Evidence is in `evidence/*v91*`. The 1 ms coordination target and 20-stage stress target remain unmet; browser and full release gates are not run.

## v9.2 — Bounded speculative pipeline

Opt-in `PipelineRuntime` in `src/pipeline-runtime.mjs` supports one outstanding durable batch and a bounded unsent suffix. `input()` returns false on backpressure; callers must explicitly flush partial batches. Economy and terminal changes stop admission until acknowledged. Business commands drain first. `recover()` retries the original ambiguous gameplay batch and replays the volatile suffix; this is in-process recovery, not recovery of RAM after host death. Ambiguous business commands require external reconciliation. Existing GameLoop remains unchanged; the wall-clock lab uses a separate timer driver.

```sh
node --test tests/pipeline-runtime.test.mjs
npm run runtime:wall
npm test
```

Evidence: `evidence/pipeline-v92.log`, `evidence/wall-clock-v92.json`, `evidence/core-v92.log`. The wall-clock lab is one paired idle-input trial, not a rendering benchmark or a production performance guarantee. Default batch/window 30/60; lab uses 4/8 to exercise overlap. No automatic age flush in this opt-in API. Browser and full release gates not rerun.

## v9.3 — Unified runtime and performance admission

`GameLoop` accepts `PipelineRuntime` directly: boolean admission is distinct from the legacy promise-based commit barrier. `poll()` initiates an age-based flush (default 500 ms); it is driven by the loop, not a background timer. A single in-flight batch remains the authority boundary. Business recovery retains the original request and expected snapshot in host memory, reopens the worker and retries the same identity. This is not a durable host-side outbox.

```js
import {PipelineRuntime} from './src/pipeline-runtime.mjs';
import {GameLoop} from './src/game-loop.mjs';
const runtime = new PipelineRuntime('./migrated-save', {batch:30, window:60, maxAgeMs:500});
await runtime.ready();
const loop = new GameLoop(runtime, {sample:()=>({})});
const stop = new AbortController();
setTimeout(()=>stop.abort(), 1000);
await loop.run({signal:stop.signal});
await runtime.close();
```

Run `npm run runtime:admit` for five paired real-clock idle-input trials. Admission requires every pipeline round to reconcile, complete at least 99% of scheduled ticks and meet P95 <= 1 ms. Missing/invalid measurements block admission. The measured report fails the latency budget: 300/300 pipeline ticks vs 279/300 strict ticks; pipeline P95 range 2.070–2.555 ms. The benchmark uses direct runtime calls, not the integrated GameLoop; no rendering or multi-stage workload. It reports a gate in JSON rather than a release decision. Local evidence is not independently attested.

Validation: four targeted tests pass, build inventory 55/55. Full regression timed out after 206 passing TAP entries without final summary; not a full pass. Browser and release gates not run. Business recovery test interrupts a real worker during a purchase but does not control the exact publication boundary. No claim of complete crash coverage.

## v9.4 — Hot-path optimization and business intent recovery

- `CampaignV2.dispatch` retains its isolated draft and consumes its single history record instead of snapshot/hydrate reconstruction. Pipeline input removes a redundant outer fork. Reference implementation retained for differential tests.
- Opt-in `new PipelineRuntime(dir,{durableBusiness:true})` persists one business intent before submission and reconciles it on startup by original request identity and expected state. Exclusive owner, Linux local filesystem only; synchronous outbox I/O is on the caller thread. Do not mix enabled and disabled writers. This is not a multi-writer protocol or power-loss certification.
- `npm run runtime:hotpath` measures four phases (5 x 300 tactical inputs). Historical before/after reports in `evidence/hotpath-{before,after}-v94.json`. Separate sequential runs, not randomized paired trials. The isolated fork benchmark still explicitly invokes fork; production pipeline removes that outer fork.
- `node src/runtime-benchmark-v94.mjs` repeats five paired idle wall-clock trials. Admission FAIL (3/5 pipeline trials exceed 1 ms); all 300 pipeline ticks accepted. No rendering.
- Differential test covers three seeds, two stages each, purchase and advance, exact snapshots and invalid command rollback. Outbox test covers prepared-but-uncommitted and already-committed intent across reopen; no actual process kill in this new test.
- Targeted tests 4/4 passed across two runs; build inventory 55/55 passed. Full regression timed out after 180 passing TAP entries, no final summary. Browser and full release gate not run. Full incremental economy, allocation/GC profiling and 20-stage stress remain outstanding.

## v9.5 — Incremental runtime state

Campaign forks share a private immutable-by-convention world until the next tick, which clones dynamic fields and shares deeply frozen map/config. Economy forks share registries, balances and ledger until mutation; ledger Map is copied on first write, not replayed. Pipeline barrier detection uses status and monotonic ledger size rather than full snapshots; full ACK reconciliation remains. Reference Campaign/Economy from v9.4 are retained under `src/reference` for differential tests. This is coarse-grained COW, not per-component persistent data structures.

Run `npm run runtime:admit`, `node --expose-gc src/allocation-profile.mjs`, `npm test`. Evidence: `core-v95.log` (211 passed on final source), `final-target-v95.log`, `wall-clock-v95.json` (isolated five paired trials), `wall-clock-v95-concurrent.json` (initial concurrent experiment), `allocation-v95.json`, `build-v95.log`. Both performance experiments failed overall: initial experiment missed completion in one round; isolated experiment exceeded 1ms in one round. No threshold changes. Heap sampling is not allocation byte accounting. No browser, 20-stage stress, outbox crash matrix or full release gate executed. Historical evidence is retained, not current attestation.

## v9.6 — Runtime stability diagnostics

- `npm run runtime:stability` runs ten fresh-save, 1,800-slot, 60Hz-target tactical gameplay trials. `node src/stability-benchmark.mjs 1 1800` runs a diagnostic pilot only. Reports preserve raw samples, snapshot cost, scheduling lateness, GC overlap and journal reopen comparison.
- `npm run runtime:allocation` records a V8 inspector sampling heap profile (main thread, surviving sampled allocations, not total allocation traffic).
- `STAB-001` checks incomplete, invalid and excessive latency evidence. Admission requires ten trials, each with at least one completed stage, 99% ordinary input acceptance, P95 <= 1ms and state reconciliation. Business slots count against ordinary input acceptance; this conservative policy is not a pure backpressure measure.
- Actual pilot: 1,797 ordinary inputs, three advances, P95 1.282ms, P99 2.539ms, max 37.090ms, journal reconciliation true. Full admission BLOCKED (one of ten trials). GC overlap is temporal correlation only; no root cause established. Direct deadline scheduler, not integrated GameLoop; no rendering, worker profiling, host crash matrix or release integration. 212 core tests and 55 build inventory checks passed. Existing build unchanged because changes are host-side only.

## v9.7 — Selective read model and worker diagnostics

`PipelineRuntime.aiView()` returns an immutable AI projection, cached by world identity. Map and configuration are shared; player and enemies are copied and frozen. This is selective copying, not a fully zero-copy dynamic world. Full durable snapshots and reconciliation remain unchanged. `workerMetrics()` returns up to 2048 successful ACK phase samples (journal execution, snapshot creation, host round trip). These are wall durations, not CPU or fsync attribution. Business slots are labelled separately in the benchmark; business execution remains blocking.

Run `node --test tests/read-model.test.mjs` and `node src/stability-benchmark.mjs 10 1800`. The recorded single 30-second trial in `evidence/stability-v97.json` accepted 1699/1800 ordinary inputs, advanced twice, reconciled successfully, and had P95 1.616 ms, P99 10.322 ms. Full admission BLOCKED (1/10); observed latency and acceptance fail budgets. No causal performance improvement established. Worker execute P95 25.029 ms; round trip P95 30.854 ms. No rendering or full GameLoop integration benchmark. The ten-round experiment and 20-stage target remain outstanding.

## v9.8 — Correlated persistence diagnostics

`npm run runtime:controlled` runs five alternating-order pairs of full snapshot versus AI projection reads, 300 accepted tactical inputs per arm. Each pair compares exact inputs and final campaign state; every arm reopens the journal. This is an unpaced diagnostic, not a 60 Hz admission test. On rejection it flushes and retries the same input. Raw evidence: `evidence/controlled-v98.json`.

Journal V2 traces lock acquisition, admission, fork, apply, state hash, record publication, head publication and receipt index update. Worker ACKs carry request identity and command kind. Pipeline `inputAdmission()` reports the first blocking condition and in-flight identity. Timings include OS scheduling; publication includes serialization and sync, not isolated fsync. Retry traces can be partial. No CPU/GC correlation or injected storage delays are claimed. Existing durability protocol unchanged. Ten-round stability and browser release remain unverified.

Validation: 214 core tests passed; 55 build files verified. TRACE-001 checks actual correlated worker ACK and window rejection. Five pairs completed with exact state equality; full read P95 median 1.056 ms, projection 0.048 ms. Both arms recorded 185 window-full rejections. These are unpaced retries, not dropped real-time inputs.

## v9.9 — Atomic durable group commit

`JournalV2.executeGroup(requests, {fault})` accepts 2–64 contiguous new requests or an exact contiguous historical retry. Mixed old/new requests are rejected. All commands are evaluated on an isolated campaign draft before publication. A single existing-format immutable segment is synced and published, then the head is published and the derived SQLite receipt index is updated in one transaction. No receipt is returned before these steps finish. Recovery reconstructs the index from authoritative records. Stale writers reject segments extending beyond the current head. This is an explicit synchronous API, not automatic worker batching; existing single-request semantics remain available.

```sh
node --test tests/group-commit.test.mjs
npm run storage:group
npm test
npm run verify:build
```

Five alternating paired trials (100 requests each, two idle inputs per request, group size four) yielded median total 956.310 ms single vs 263.172 ms grouped. All ten reopen comparisons and five paired state comparisons passed. GROUP-001 passed four actual SIGKILL boundaries, invalid suffix rollback, retry/conflict and checkpoint recovery with nonzero migration base. Process kill is not a power-loss test. Linux local filesystem and Node 22 SQLite required. No real-time admission, automatic worker group scheduler, independent CPU/GC attribution or mixed combat/economy group stress claimed. Full regression attempted but timed out; see raw log, no complete pass claimed. Directory scan in head validation may scale poorly with segment count. Existing archive and checkpoint limitations remain.

## v10.0 — Adaptive Durable Runtime

Opt-in `new PipelineRuntime(dir, {batch:4, window:16, maxGroup:4, maxAgeMs:50})` uses bounded adaptive group dispatch. Default maxGroup=1 preserves existing behavior. Worker group ACKs validate every request and version; pipeline compares final campaign and retries ambiguous groups by original IDs. The scheduler adjusts target group size using backlog and observed round-trip latency. Age is a caller-polled dispatch target, not a hard durability deadline. Business commands drain pending gameplay first.

```sh
node --test tests/adaptive-commit.test.mjs
npm run runtime:adaptive -- 1 1800
npm test
npm run verify:build
```

Evidence: `evidence/adaptive-v100.log` (5 targeted tests passed), `core-v100.log` (217 passed), `adaptive-stability-v100.json` (one 30-second headless trial, concurrent with regression). 1796/1800 ordinary inputs, 3 stage advances, 455 ACKs including 3 groups of two, P95 1.659 ms, P99 4.750 ms, exact restart reconciliation. Ten-trial gate BLOCKED; observed latency exceeds budget. No independent real-time A/B, power-loss test, group-specific worker crash boundary matrix, or 20-stage run. Existing v9.9 process-kill tests retained. No release admission claim.

## v10.1 — Workload-aware scheduling experiment

Opt-in `PipelineRuntime` options: `policy` (`single`, `fixed`, `adaptive`, `workload`) and `latencyProfile` (`none`, `steady`, `burst`). Default behavior remains the legacy scheduler. Use `maxGroup:1` for single policy. Workload policy estimates accepted input spacing and ACK duration using EWMA and coalesces pending inputs into tick batches of at most 120. Deadline is a dispatch target, not an ACK guarantee. Delay injection is test-only, before worker execution, by physical request ordinal (8 ms steady; 2 ms except every fifth request 80 ms burst).

Run `npm run runtime:tournament` for 12 short paced trials with exact input and campaign comparison within each profile and journal reopen verification. Rejected inputs are retried after flush; measured processing P95 excludes retry wait. This is not a ten-round stability admission. Physical-request-indexed delays differ in total exposure between policies. No policy is promoted by this experiment. See `evidence/tournament-v101.json` and regression logs.

## v10.2 — Regression repair and policy evidence

Restores input capacity-trigger / poll age-trigger separation (RTPIPE-002).
`timeline` injects pre-execution delays during [200,280) ms of each 500 ms epoch, independent of request ordinal. It does not emulate stalls starting during an already executing transaction.

Run `npm run runtime:repeated -- 10 1800` sequentially on an isolated host (120 arms, approximately one hour of paced input plus overhead). The included evidence is a short pilot (2 rounds, 60 idle ticks per arm), not long-duration or mixed-gameplay admission. Acceptance latency includes retries but excludes durable acknowledgement. The gate requires complete evidence, checks per-arm processing P95/P99 and first acceptance, and returns a Pareto frontier rather than choosing a default. It is not an independent attestation or integrated release gate. Default policy unchanged.

Core regression: 219/219; existing build inventory: 55/55. See evidence/*v102*.

## v10.3 — Longitudinal qualification (experimental)

Opt-in `PipelineRuntime({ackTrace:true})` records each accepted input ordinal, logical request ID, version and host reconciliation timestamp. The trace is in memory and grows with accepted inputs; use only for bounded experiments. It is not a durable telemetry log. The mixed harness uses tactical AI, seeded idle perturbations, equipment purchase and stage progression; map seed remains 42. The fixed candidate is preselected from prior short experiments, not a proven optimum.

```sh
npm run runtime:qualification -- 10 1800 holdout
npm run runtime:qualification -- 10 1800 paired
node --test tests/qualification.test.mjs
```

Results are saved after each completed arm, with plan digest and atomic rename. Re-running identical arguments resumes completed arms; remove the corresponding evidence file to start afresh. Local files are not signed, and resuming across changed code/environment is not independently verified. Holdout uses disjoint workload seeds, not unseen maps or latency profiles. The local gate requires ten distinct workload seeds, all three profiles, 1800 inputs per arm, purchase and progression, P95 <=1ms, P99 <=2ms, first acceptance >=99%, durable ACK P99 <=250ms and reconciliation. It is not a release gate. Bootstrap intervals use trial-pair differences, not correlated tick samples. Two completed pairs are the minimum computational input, not sufficient statistical evidence.

Included evidence: one 1800-input fixed trial and one completed 700-input pair; second pair timed out. No confidence interval from actual paired results. Full core regression 220/220 before final gate validation tightening; targeted gate test rerun after tightening. Build verification 55 files, existing build. No browser or full long-duration qualification. Node 22.16 Linux, SQLite experimental. The initial long trial was discarded after early timer wakeup violated the timestamp contract; runner now waits until scheduled time. No scheduler changes.

## v10.4 — Durable latency attribution

`npm run runtime:qualification -- 2 700 holdout` runs two seeded mixed gameplay arms. The report includes bounded ACK records, attempt-to-submit and submit-to-ACK timings, worker phase samples, source/environment binding and a local checksum. Resume rejects mismatched source/environment/plan or changed rows. Checksums are not signatures. Queue timing includes input processing; worker group internals are not individually timed. Worker metrics identify the first request in each group. ACK eviction is explicit and incomplete runs cannot qualify. New optional legacy journal genesis seed is for fresh journals; it is not externally authenticated or independently crash-qualified. Holdout uses distinct map seeds and phase offsets, not a new stochastic latency distribution. No scheduler changes. Full qualification remains blocked.

Actual evidence: two 700-input arms, 222 core tests passed, existing 55 build files verified. Processing P99 exceeded 2ms in both arms. See `evidence/qualification-v104-holdout-2-700.json` and `evidence/core-v104.log`.

## v10.5 — Host scheduling stability (experimental)

`npm run runtime:host` runs six sequential real-clock arms with 50, 250 and 2800 ms synchronous host stalls, comparing the existing GameLoop with an experimental DebtClock. Both use an always-accept synthetic input sink, not the persistence worker. DebtClock retains elapsed simulation debt and caps work per frame; it is not the default runtime and has no hard bound on accumulated debt. HostMonitor records event-loop histogram, process CPU usage, event-loop utilization and bounded GC events. GC overlap is descriptive, not causal; pending observer events may be absent at shutdown. `debt()` separates scheduled-to-attempt, attempt-to-accept and accept-to-ACK intervals. No production scheduling or persistence policy changed.

Evidence: `evidence/host-v105.json`, `host-v105.log`, `host-tests-v105.log`, `core-v105.log`. Six arms are single observations, not statistical qualification. The 2800 ms injection demonstrates a possible mechanism, not the historical incident's cause. Full regression: 224 passed. Real mixed gameplay and durable ACK fault-injection qualification remain blocked pending integration and repeated experiments.

## v10.6 — Integrated scheduling debt (experimental)

`DebtRuntime` is an opt-in synchronous PipelineRuntime adapter. It preserves a sampled input across rejection, bounds work to five steps per frame and caps debt at 5000 ms by default. Overflow is explicitly counted, not recovered. `elapsedMs = ticks * stepMs + debtMs + overflowMs` within floating-point tolerance. `paused` prevents execution but continues accumulating elapsed time. It is not a timestamped physical-input queue. Default GameLoop is unchanged.

Run `npm run runtime:debt` for a sequential two-arm 12-second headless tactical campaign comparison with a 2800 ms synchronous host stall. Each arm uses a fresh save, seed 700001, fixed commit policy, batch 4 and window 16. Evidence: `evidence/debt-v106.json`. Both arms bought equipment and advanced one stage; all accepted ticks had ACK records and reopened state matched. This is one pair, not production qualification. No per-input scheduled latency, business-boundary fault injection, or GC/ACK correlation is claimed.

## v10.7 — Captured input timeline and repeated overload

`InputTimeline` is an opt-in adapter for `DebtRuntime`: use `sample: i => timeline.sample(i)` and `onAccepted: i => timeline.accept(i)`. Events have consecutive IDs, nondecreasing relative timestamps strictly after the committed/prepared tick boundary, and a bounded pending queue. Tick n consumes events through n*step. Attack/dodge/parry down edges within a tick are coalesced into a boolean pulse; held controls remain held. Late events and overflow are explicitly rejected; this is not a browser input recorder. The acceptance callback must not throw. Time overflow retains the oldest logical tick sequence, not a wall-clock rebase. Physical event capture and durable event-ID storage remain unqualified.

`npm run runtime:overload` executes a six-second real AI/Worker/Journal pair with three 900ms host stalls, 1s debt cap and 16-input speculative window. Included evidence: legacy 209 accepted/ACK, debt 359 accepted/ACK, both reopened states match; debt peak pending 16, 31 blocked frames, zero overflow. Neither arm finished a level. This is one repeated-stall pair, not sustained capacity qualification. The separate BARRIER-001 test stages advance intents before/after commit and checks recovery; it does not kill a process. Existing OUT-001 covers purchase. `replacementAdmission` deliberately never returns PASS until physical input, latency and crash qualification are implemented. No default runtime change.

Verification: 228/228 core tests, 55 existing build files verified. See `evidence/*v107*`.

## v10.8 — Durable input prototype

`DurableInput(dir).submit(events,count)` publishes an immutable, fsynced batch intent before executing a JournalV2 tickBatch. The request ID commits to the previous input ledger digest, tick start, events, reconstructed inputs and expected journal version. `recover()` reconstructs the timeline and checks exact receipts or executes missing requests. Run `npm run runtime:input` (Linux, Node 22 recommended). Four actual SIGKILL boundaries tested. Exclusive offline owner only; do not run with other writers. Capture is durable only after batch publication, not at physical event delivery. No automatic retry of submit: recover first and inspect cursor. Full ledger replay per submission, no compaction, no external anti-rollback anchor. Browser keyboard adapter is standalone, tested with synthetic EventTarget, not wired to game UI. Sustained overload test uses virtual time and a fake admission endpoint, not real storage. No default runtime change or production admission. Existing build verified, not rebuilt.

### v10.9 — Unified input authority prototype

`AsyncInput` runs a dedicated `UnifiedInput` owner and Journal V2 in a worker. Stable client IDs support retry after unknown outcomes. InputTimeline checkpoints retain held keys and cursors; ordinary submissions reconstruct only the new batch. `compact()` publishes a checkpoint before removing covered loose files. The checkpoint retains all historical batch bodies and the in-memory client index remains unbounded; this is file consolidation, not bounded archival. Startup verifies historical receipts and Journal V2 still performs its own recovery. Use only on a fresh input ledger with all other writers stopped; no v10.8 ledger migration or PipelineRuntime integration is provided. Local head detects ordinary tail deletion when retained, not malicious rollback. No power-loss or browser qualification. Default GameLoop unchanged.

```js
import {AsyncInput} from './src/async-input.mjs';
const input = new AsyncInput(saveDirectory);
await input.ready();
await input.submit('client-batch-1', [{id:1,at:2,key:'right',down:true}], 4);
await input.compact();
await input.close();
```

Run `npm run runtime:unified-input` for the async retry, checkpoint and four real child-process kill tests. The kill tests exercise the synchronous owner in a separate process, not the worker host. Worker termination has unknown outcome; reopen and retry the same client ID. No production performance admission is claimed.

## v11.0 — Scalable input authority (experimental)

`new AsyncInput(dir, {scalable:true})` uses a disposable SQLite identity index and immutable input segments of at most 64 batches. `business(request)` routes buy/forge/advance to the same worker, using a `biz-` request ID and expected journal version. This is an opt-in serial authority, not PipelineRuntime integration; other writers must be stopped. Existing v10.9 checkpoints require migration (not implemented). Segment recovery replays all input records; compaction reduces loose files, not historical bytes. The derived index is rebuilt on open; abrupt death may leave orphan index files. No external rollback anchor or compaction crash qualification. Default runtime unchanged.

```sh
node --test tests/scalable-input.test.mjs
npm run runtime:input-scale
npm test
```

Local evidence: 100,000 synthetic right-control edges in 100 batches / 100 ticks, actual worker and Journal V2 writes, compaction and exact snapshot comparison after reopening. This is a storage stress test, not a realistic gameplay or browser test. Four actual worker-host SIGKILL boundaries tested. Business endpoint not independently qualified. Production admission remains BLOCKED. See `evidence/input-scale-v110.json` and `evidence/scalable-v110.log`.

## v11.1 — Persistent input checkpoint (opt-in)

Use `new AsyncInput(dir,{scalable:true,incremental:true})`. `compact()` publishes a content-addressed SQLite backup and a small timeline checkpoint with covered segment names. Recovery hashes and copies the database, verifies count, last record and its journal receipt, then replays uncovered records. Default scalable recovery remains full replay. This is a trusted-local-storage acceleration, not an independent archive audit: covered segment contents are not rehashed on the fast path. Missing covered files are rejected. The database copy/hash, directory inventory, journal recovery and checkpoint creation still scale with history. No claim of constant-space or constant-time recovery. Do not mix writer modes concurrently. Existing PipelineRuntime remains unchanged.

```sh
npm run runtime:input-million
npm run runtime:input-mixed
node --test tests/incremental-input.test.mjs
npm test
npm run verify:build
```

Measured locally: 1,000,000 synthetic edges in 1,000 transactions, 18.012s submission, 1.754s compaction, 487.783ms reopen, zero input batch replays, P99 31.917ms. RSS sampled at 100k increments rose from 72,380,416 to 96,534,528 bytes; host heap is not worker heap. Mixed unpaced tactical run: 1,082 ticks, 49 edges, 136 input batches, two wins, one forge and one advance, exact draft/ACK and restart equality. No sustained real-time, GC, independent holdout, checkpoint SIGKILL or production runtime qualification. Evidence in `evidence/*v111*`. Full regression 236/236; existing build 55/55 (not rebuilt).

## v11.2 — Authoritative speculation prototype

`InputPipeline` accepts timestamped batches into a bounded speculative window (default four), uses the existing AsyncInput worker, and reconciles exact campaign and timeline state at flush and business barriers. It is an opt-in adapter, not a replacement for PipelineRuntime. Exclusive save ownership and 60 Hz are required. Failed acknowledgements stop admission; automatic recovery of volatile batches is not implemented. New checkpoints bind archive file hashes; old checkpoints retain legacy behavior. Worker telemetry is a one-shot observation, not causal GC attribution. Run `npm run runtime:input-pipeline` for the unpaced tactical workload. Production admission remains blocked.

Local v11.2 evidence: 238/238 core tests, two actual checkpoint host SIGKILL boundaries, archive byte corruption rejection, and 1,659 tactical ticks across three completed stages with one forge and two advances. The workload is unpaced and was run concurrently with regression tests; latency is not an admission result. Worker telemetry is sampled once before compaction. The benchmark preceded a small admission-error and telemetry-cap hardening change; final regression covers the resulting source. See evidence/core-final-v112.log and evidence/input-pipeline-v112.json.

### v11.3 — Pending runtime convergence (experimental)
`PendingRuntime` composes DebtClock, InputPipeline and AsyncInput. Pending intents are bounded and retained until a reconciled flush; worker replacement retries the original IDs and business expected versions. Host process death is not covered by this volatile ledger. Use exclusive ownership and 60 Hz; frame callbacks must produce one tick per call. Worker `phases` reports bounded successful method service times, not internal fsync or queue attribution. `npm run runtime:input-paced` runs a single paced tactical seed, not a production qualification. Default runtime unchanged. Business recovery and debt integration require further dedicated tests.

## v11.4 — Durable intent authority (opt-in)

`DurableRuntime` persists bounded pending input and business requests before submission, retires input intents after ordered version ACKs, and retries outstanding IDs on open. Full state equality remains a flush/barrier check. Single exclusive host owner required; synchronous local filesystem writes may block the host. Linux flock and Node 22 SQLite are required for the existing authority. No production admission or power-loss qualification. `npm run runtime:input-durable` records a single paced gameplay run and four aggregate transaction phases; apply includes journal execution and index update, not isolated fsync. `node --test tests/durable-runtime.test.mjs` exercises host SIGKILL and nine business crash cases. Full regression attempt timed out; see evidence logs. Existing build is preserved.

### v11.5 experimental asynchronous grouped intent admission

`AsyncIntentRuntime` moves bounded atomic outbox publication and retirement into the existing input worker. `await submitGroup([{id,events,count}])` returns only after authoritative execution and per-transaction full-snapshot SHA-256 comparison. One group of 1–8 batches may be outstanding. This is a grouped atomic outbox, not an append-only WAL or atomic journal group. Recovery retries original input identities; unacknowledged requests before outbox publication are not guaranteed. Requires exclusive ownership and a clean v11.4 outbox (no pending business intents). Business operations remain on the existing runtime. No production admission or latency improvement claimed.

Run `npm run runtime:async-intents` for grouped state and three actual host SIGKILL boundaries.

## v11.6 — Experimental append-only intent authority

`WALRuntime` uses the existing worker and JournalV2 atomic group publication. It persists the original group and final component commitment in `.intent-v116.ndjson` before committing; recovery retries stable identities and checks the final commitment before appending ACK. The host cache reuses hashes of equal top-level components. This is not dirty-tracked Merkle hashing. The WAL is append-only, reads its full history at startup, and rejects torn records rather than repairing them. Exclusive offline ownership is required; do not mix runtime versions or direct writers. Business requests are accepted by the new interface but have not been crash-qualified in this version. No production admission or performance improvement is claimed.

```js
import { WALRuntime } from './src/wal-runtime.mjs';
const runtime = new WALRuntime(saveDirectory, {scalable:true});
await runtime.open();
await runtime.submit([{id:'batch-1',events:[],count:1}]);
await runtime.close();
```

Run `npm run runtime:wal` and `npm test`. Evidence is under `evidence/*v116.log`.

## v11.7 — WAL rotation and mixed transaction qualification

The existing WAL runtime now rotates at 64 acknowledged records by default. A sealed copy is published before a hashed checkpoint and active-file replacement. Recovery accepts a covered active file left by interruption. Sealed files are retained, not garbage collected; the checkpoint is locally trusted and old segments are not scanned at startup. This bounds normal active WAL replay, not total Journal recovery or disk usage. Exclusive ownership remains a caller requirement.

`DirtyCommitment` exposes explicit component invalidation and a full recompute oracle. It is experimental and not wired into the production candidate runtime; missing dirty marks are detectable by the oracle.

Run `node --test tests/wal-checkpoint.test.mjs tests/wal-mixed.test.mjs tests/dirty-commitment.test.mjs` and `npm run runtime:wal-paired`. The latter executes ten alternating AB/BA pairs of 40 idle ticks per arm, in groups of four, with exact final-state comparison. It is not a real-time gameplay or physical write benchmark. See evidence/*v117* for actual results. Production admission remains blocked.

## v11.8 — Storage lifecycle qualification

WALRuntime uses conservative command-derived dirty sets with full recomputation on both host projections. Offline `IntentWAL.reclaim()` requires exclusive ownership and a clean checkpoint; it validates retained archive chain and publishes a reclamation marker before unlinking. Reclamation discards historical intent audit data; back up before use. No automatic GC or cross-runtime lock is provided.

Run `npm run runtime:wal-lifecycle`, `npm run runtime:wal-million`, and `npm run runtime:commitment-paired`. The million-record fixture is synthetic, not a million durable commits. The paired benchmark isolates commitment computation, not real-time latency. Full regression timed out; production admission remains blocked. Existing dist verified, not rebuilt.

## v11.9 — Runtime authority and serialized maintenance

`WALRuntime.maintain()` runs compaction and reclamation inside the existing worker at an acknowledged boundary. Submission is rejected while maintenance is active. AsyncInput holds a Linux flock lease for the worker lifetime; competing AsyncInput instances fail closed. Direct legacy writers and offline IntentWAL tools do not participate in this lease and must remain stopped. This is not universal fencing or nonblocking background GC. Maintenance still reads whole archive segments. The existing command-level dirty propagation is unchanged; entity-level mutation graph remains open. Full-stack restart equality is covered by UIA-018 (five transactions, nine ticks), not a scale benchmark. Run `npm run runtime:authority`. Production admission remains blocked; consult evidence logs for actual results.

## v12.0 — Production candidate (release BLOCKED)

Streaming WAL archive verification uses 64 KiB reads and a 16 MiB maximum record. `await runtime.maintain({maxSegments: 2})` limits deletion count, not total audit time or compaction work. The complete retained chain is verified before advancing the reclamation marker; remaining covered files can be retired in subsequent calls. Existing unlimited behavior is retained by default. Linux cooperating runtime lease remains unchanged; direct legacy writers are not fenced. Command-level commitments remain unchanged. Full regression timed out at 200 seconds; isolated storage, WAL and mixed crash tests passed. No long-duration qualification or independent release attestation. `npm run release:production` fails closed. Existing build verified, not rebuilt.

## v12.1 — regression closure candidate

- `npm run test:isolated`: four concurrent independent test-file processes, 60-second per-file deadline, process-group termination on timeout, individual TAP logs and fail-closed summary. Linux only. Original `npm test` preserved.
- `AsyncInput`: configurable `timeoutMs` (default 30 seconds) for startup and RPC; pending requests rejected on timeout, worker termination requested, lease retained until exit, idempotent close. Timeout means outcome unknown, not rollback. Worker termination may wait for synchronous native I/O; no hard wall-clock guarantee.
- Local evidence: 108 files completed in the isolated batch before the external execution limit; `wal-mixed.test.mjs` completed separately. All 109 files / 250 tests have complete passing TAP summaries. This is not a single uninterrupted full-suite run. Historical timeout root cause remains unproven. Deadline-specific fault injection not performed.
- Universal writer fencing and resumable maintenance are **not implemented** in this release. Existing cooperative lease and streaming audit retained. Production remains BLOCKED. Existing build files verified, not rebuilt.
- `npm run release:production`: checks local regression report coverage and retains explicit blocked gates. Local evidence is not an independent attestation.

## v12.2 — stabilization (partial)

`npm run runtime:stabilization` exercises persistent byte-budgeted single-segment audit, startup/RPC timeout with an injected real worker fixture, and cross-process cooperative lease exclusion. `auditSegment` is offline-only, requires trusted start/end anchors and immutable local files, persists partial record bytes and identity, and does not authorize GC. Byte budget covers new file reads, not parsing, cursor writes or wall time. Universal writer fencing and integration with online maintenance remain open. The workerURL option is trusted code injection for testing, not an untrusted input. The previous 250-test baseline is preserved in source but not fully requalified in this release. Production remains blocked.

## v12.3 — Evidence closure and lost ACK recovery

The isolated runner now writes `evidence/regression-v123.json` and binds reports to SHA-256 of src, tests, templates, schemas and package.json before and after execution, plus individual TAP log hashes. The release gate checks the same source and log inventory. This is local integrity checking, not independent attestation. UIA-023 runs the real input worker with a fixture that suppresses its successful submit response, then verifies committed state after timeout and reopening. Universal authority and online audit integration remain open. Full regression timed out; partial logs are retained, not a passing report. Existing build verification does not rebuild assets.

## v12.4 stabilization
- `GSO_TEST_LIMIT=10 npm run test:isolated` runs a bounded batch; rerun without the limit to resume matching source and Node version. Progress is atomically replaced, not independently attested. Run only one regression coordinator at a time.
- `runtime.maintain({auditOnly:true,maxBytes:65536})` advances a checkpoint-anchored retained-chain audit in the existing worker. No deletion occurs on this path; normal reclaim still independently scans the chain. Intermediate segment heads are linked to the final checkpoint. Trusted local filesystem only.
- Universal writer fencing remains blocked; see candidate write-site inventory in docs. Production release remains blocked pending complete evidence.

## v12.5 — Mandatory Debt Closure

- Complete source-bound regression: 113 files, 256 tests passed in five resumable batches (12, 20, 40, 30, 11 files).
- Regression coordinator uses the existing Linux runtime lease on its evidence directory.
- `runtime.maintain({verifiedOnly:true})` requires completed audit cursors, checks file identity and the full checkpoint-linked chain, and reuses the existing durable reclamation marker. No archive payload reread on this path. Incomplete audit rejects; reopen runtime after maintenance failure.
- Trust boundary: cooperating local writers and untampered local cursor metadata. Universal writer fencing, audit/GC race and crash qualification, strict time budgets and independent attestation remain incomplete. Legacy full-scan reclaim remains the default. Production release remains BLOCKED.
- Evidence: `evidence/regression-v125.json`, `evidence/regression-v125/`, `evidence/audit-v125.log`, `evidence/release-v125.log`.

## v12.6 — Managed storage fencing (candidate)

Opt in with `new WALRuntime(dir, {managed:true, scalable:true, incremental:true})` after quiescing all legacy writers. Enrollment persists a generation and token; subsequent AsyncInput opens rotate it. Storage-lock operations and IntentWAL/audit entry points check the worker-local token. This is cooperative fencing, not a security boundary: direct filesystem writes, older binaries, standalone index/outbox helpers, enrollment races and token forgery are not covered. Do not enroll while any legacy operation is in flight. The managed marker persists after close. No automatic downgrade is provided.

Tests cover stale JournalV2 checkpoint rejection, direct JournalV2/WAL rejection, and archive modification after audit. Existing offline marker/delete SIGKILL recovery was rerun. Full regression remains incomplete; production is blocked. Existing dist verified, not rebuilt.

## v12.7 — Authority boundary closure

Managed enrollment now excludes root Journal transactions while publishing the generation. Fence checks require a held runtime lease. Direct receipt/input index writes and durable intent saves check the fence. Reclamation rechecks file identity before publishing the marker and before unlink. These are cooperative controls, not OS isolation: nested-directory enrollment races, raw database handles, direct filesystem writers, marker-covered archive replacement and the final stat/unlink race remain outside the proven boundary. Existing offline SIGKILL tests were rerun; managed verified-only crash matrix remains unqualified. Run `npm run test:isolated` and `npm run release:production`. Production remains blocked.

## v12.8 — Durable GC identity and managed crash qualification

- Reclamation markers persist exact archive identities; recovery rejects missing or changed identities for covered surviving files. Legacy markers with surviving covered archives require offline review; no automatic deletion.
- InputIndex SQLite handle is private; DurableIntents constructor checks authority before directory creation. Universal mutation authority remains incomplete (migration, nested enrollment, external writers and final unlink race).
- Managed verified GC SIGKILL tests cover marker publication with subsequent tampering and partial deletion with successful recovery.
- `node src/fence-benchmark-v128.mjs`: 200 sequential calls per mode, local microbenchmark only. See evidence JSON.
- Source-bound regression: 261/261 across 116 files; existing build verification 55/55. Production remains BLOCKED. No new runtime architecture.

## v12.9 — Worker-scoped authority

Managed workers validate the lifetime lease at the beginning of each synchronous RPC and reuse that validation for descendants of the owned root. The host retains the lease until worker exit. Direct callers retain the existing per-operation checks. `scopedAuthority: false` selects the comparison path. This is cooperative local authority, not hostile-process isolation or universal transaction locking. Nested independently managed roots still require their own checks. No asynchronous work may inherit the scope.

Run `node --test tests/authority-v129.test.mjs` for four real managed worker SIGKILL boundaries, and `node src/fence-benchmark-v129.mjs` for five alternating pairs of sequential durable two-tick RPCs. Raw samples are in `evidence/fence-benchmark-v129.json`. No 60 Hz admission claim is made. Production remains blocked pending full mutation coverage, maintenance, gameplay and independent evidence.

## v13.0 — Runtime qualification

- `node src/gameplay-paced-v130.mjs 1200`: managed headless tactical simulation, paced four-tick batches, terminal-aware batching, exact state comparison and restart reconciliation. Observed 1200 ticks, two wins, three business transactions, 20.02 seconds. Not browser rendering or a long-duration qualification. Optional tick count permits longer experiments; no guarantee of completing 20 levels.
- `node --test tests/managed-mixed-v130.test.mjs`: twelve real SIGKILL cases covering buy, forge and advance in mixed groups under managed authority.
- `node --test tests/scope-v130.test.mjs`: nested scope rejection, cross-root rejection and exception cleanup.
- `npm run test:isolated`: 119 files, 267 tests passed with source-bound local evidence. Production remains BLOCKED; no universal mutation authority, long-duration or independent attestation claim. Existing build verified, not rebuilt.

## v13.1 — Retry and online maintenance qualification

- `WALRuntime.submit` queries authoritative receipts before speculative execution. Exact historical retries return the current snapshot, not the historical response. Mixed historical/fresh groups and conflicting payloads are rejected. The additional RPC adds overhead; no paired benchmark was performed. This is a cooperative single-owner protocol, not an atomic general-purpose deduplication API.
- `node src/gameplay-paced-v131.mjs 600` runs paced tactical gameplay with audit and verified GC every 25 input batches. Actual run: 600 ticks, six audit/GC cycles, exact restart reconciliation. Maintenance is serial between batches, not concurrent. The 30-minute/20-stage target remains unqualified.
- `node --test tests/retry-v131.test.mjs` verifies Managed lost ACK and exact input retry. Business ACK-loss retry is not separately qualified.
- `npm run test:isolated`: 120 files, 268 tests passed, source-bound local evidence. `npm run verify:build`: 55 existing files verified, not rebuilt. Production remains BLOCKED. No independent attestation or browser qualification.

## v13.2 — Resumable qualification

```bash
node src/gameplay-paced-v132.mjs 600 ./qualification 300
node src/gameplay-paced-v132.mjs 600 ./qualification 300
node --test tests/business-retry-v132.test.mjs
npm run test:isolated
```

The runner retains its save and source-bound progress. The same target and source are required on resume. A mismatch after an abrupt crash fails closed; automatic reconciliation is not implemented. Use a new directory for a new experiment. A 108000-tick target is accepted, but the 30-minute qualification has not been executed. Segment evidence grows with the number of segments. Maintenance reads at most 65536 bytes per audit call, skips GC if audit elapsed time is >=10ms, and requests at most one deletion. This is a soft admission rule, not a hard deadline. Host and worker heap samples are isolate-specific; RSS is process-wide, not additive. SQLite native memory is not isolated. Business ACK-loss tests cover buy, forge and advance; exact retries return current state. 269 tests across 121 files passed locally. Production remains blocked. Existing build verified, not rebuilt.

## v13.3 — Crash-resumable experiment ledger

Run `node src/gameplay-paced-v133.mjs 600 ./qualification-v133 300` twice to resume a 600-tick experiment. Use a fresh directory; v13.2 progress is not migrated. The driver holds the existing experiment lease. Each transaction publishes a pending intent, submits with the original ID, writes a separate digest-bound evidence file, advances a constant-size progress record, and retires the intent. Three real SIGKILL tests cover intent, commit and progress boundaries. Evidence files grow on disk; per-segment telemetry remains in memory (segment cap 36,000 ticks). Initialization crash recovery and maintenance crash evidence are not covered. RSS minus both V8 heap totals is only a residual, not SQLite memory. Maintenance remains soft-budgeted; no hard deadline. See evidence/regression-v133.json and gameplay-v133-segment*. Full regression is local, not independent attestation. Production remains blocked.

## v13.4 — Evidence efficiency

Opt-in `CompactExperimentLedger` uses immutable per-transaction evidence as progress publication; genesis remains fixed. Use a fresh experiment directory (no automatic v13.3 migration). Recovery scans records and reconciles the pending request with the authoritative runtime. Single cooperative writer required. Local hashes are not independent attestation. Directory enumeration and file count remain unbounded.

```bash
node --test tests/experiment-v134.test.mjs
node src/experiment-benchmark-v134.mjs
node src/gameplay-paced-v134.mjs 600 ./qualification-v134 600
npm run test:isolated
npm run release:production
```

Actual evidence: 276 tests / 123 files passed; four new tests include three SIGKILL cases and missing/modified evidence rejection. Five paired idle workload rounds, 100 samples per mode: P50 22.661 to 21.581 ms, P99 29.642 to 29.203 ms. 600 paced tactical ticks in 10.050 s, one win, two business commands, restart equality. GC admission reserves 5 ms of the 10 ms soft budget; no GC ran in this trial and three of six audits exceeded budget. This is not a hard deadline or sustainable GC result. Long-duration and independent qualification remain blocked. Existing build verified, not rebuilt.

## v13.5 — Segmented evidence and maintenance admission

`node src/gameplay-paced-v135.mjs 600 ./qualification-v135 600` uses append-only JSONL segments (1024 records or 4 MiB maximum), fsync before retiring pending intent, and per-record digest checks. Fresh directory required. Recovery scans all segments, one bounded segment at a time; no durable verification cursor or manifest yet. Single cooperative writer only. Three SIGKILL boundaries and rollover/tamper tests are in `tests/experiment-v135.test.mjs`.

Maintenance admits GC after three completed audits deferred by the soft budget. This is not a hard deadline or a general liveness guarantee. A 600-tick trial completed with two GC removals, one win, two business commands and exact restart equality; all six audits exceeded 10 ms. Trial ran concurrently with regression activity, so latency is not a controlled comparison. See `evidence/gameplay-v135.json`.

Full regression was interrupted; checkpoint source mismatch prevents reuse. Historical reports are not current release evidence. Production remains BLOCKED. Run `npm run test:isolated` to establish a fresh baseline. Existing build verification passed 55 files, not rebuilt. No million-record or long-duration qualification.

## v13.6 — Regression closure and incremental qualification

- Full source-bound regression: 281/281 tests, 125/125 files, release regression gate PASS (Node v22.16.0).
- `EvidenceCursor.verifyStep(maxSegments=1)` provides offline resumable verification of complete segments; active segment is rechecked. File metadata is not cryptographic attestation; cursor grows with segment count, and runtime startup still scans all records. Use only on a quiescent experiment under exclusive cooperative ownership. No migration required for the verifier itself.
- Gameplay v136 alternates audit and GC opportunities; GC re-audits current archives before reclamation. Initial attempts without fresh audit failed closed; logs retain these failures. GC scheduling state is still in-memory. No hard deadline guarantee.
- Two successful 600-tick runs per version, executed without concurrent regression: v135 P99 47.04/55.62 ms; v136 34.87/35.51 ms. GC 2 vs 3 per run. Not a completed randomized paired experiment; no long-duration qualification.
- Existing build integrity 55/55, not rebuilt. Production remains BLOCKED.

```bash
node --test tests/evidence-cursor-v136.test.mjs
node src/gameplay-paced-v136.mjs 600 ./qualification-v136 600
npm run test:isolated
npm run verify:build
npm run release:production
```

## v13.7 — Verified prefix reclamation and recovery integration

Use a fresh experiment directory. `node src/gameplay-paced-v137.mjs 600 ./qualification-v137 300` twice. The authority can publish a checkpoint-linked reclamation marker without deleting files, then reclaim its identified prefix after later commits. Existing full-chain authorization remains mandatory. The experiment recovery ledger uses the v13.6 cursor on clean reopen, falling back to full recovery for pending intents. Historical file identities and directory enumeration remain unbounded. Persistent maintenance debt tracks attempts, due tick and observed reclaimed bytes; deletion and accounting are not atomic, and clearing due does not prove all backlog is drained. No non-cooperating writer safety or independent attestation is claimed.

Actual local results: 283 tests across 126 files passed, including two new tests. Two 300-tick segments completed with restart equality, three archives reclaimed (43,684 bytes), four of six maintenance cycles exceeded 10 ms. Existing 55 build files verified, not rebuilt. Production blocked. See `evidence/regression-v137.json`, `evidence/prefix-v137.log`, `evidence/gameplay-v137-{a,b}.json`, and `evidence/release-v137.log`. No new SIGKILL prefix matrix, million-record recovery or long-duration qualification was run.

## v13.8 — Reclamation receipts

Use a fresh experiment directory: `node src/gameplay-paced-v138.mjs 600 ./qualification-v138 600`. Opt-in receiptOnly maintenance uses a durable pending deletion and cumulative receipt. Do not mix legacy deletion modes with receipt accounting. Cooperative fenced writer assumed; external deletion is not distinguishable from a completed pending deletion. Three direct WAL SIGKILL tests pass; managed worker fault matrix remains pending. Debt reconciliation is cumulative and deliberately does not clear dueSince. Bounded manifest and incremental authorization are unchanged from v13.7. Full regression 286 tests / 127 files; 600 ticks, 3 archives, 43684 bytes, P99 30.353 ms; 2/6 maintenance cycles within 10 ms. Existing build checked, not rebuilt. Production blocked.

## v13.9.0 — Unified reclamation authority

All three IntentWAL reclamation entry points now route physical archive deletion through the durable receipt protocol. The prefix API returns per-call removed bytes; receipt API returns cumulative counts plus deltaBytes. Three new managed worker SIGKILL tests cover intent, synchronized deletion and receipt publication before response. Existing 286 tests retained; full source-bound regression 289/289 across 128 files, build integrity 55/55 (not rebuilt). Production remains BLOCKED.

600-tick headless qualification: 10.051s, one win, two business commands, 151 batches, ACK P95 30.860ms, P99 47.581ms, max scheduling debt 29.848ms, 3 archives / 43684 bytes reclaimed, restart equality. Maintenance 2/6 within 10ms. No paired performance experiment; P99 worse than previous reported sample. See evidence/gameplay-v139.json.

Limitations: hierarchical recovery manifest and new incremental audit authorization not implemented; existing cursor and prefix audit retained. Historical identities and directory enumeration grow with history. Receipt accounting assumes cooperative single writer and fresh receipt history; no migration of old unreceipted deletions. Prefix return seq may be undefined (receipt API does not expose marker seq); authorization-only calls do not settle pending receipts. No independent attestation, physical power-loss test, million-record or 30-minute qualification. No claim of universal storage authority.

Commands: `node --test tests/reclaim-v139.test.mjs`, `node src/gameplay-paced-v139.mjs 600 ./qualification-v139 600`, `npm run test:isolated`, `npm run verify:build`, `npm run release:production`.

## v14.0 — Hierarchical Evidence & Incremental Authority

Local source-bound regression: 291 tests / 129 files passed. Existing build verification: 55 files passed (not rebuilt). Production remains BLOCKED.

- Offline RecoveryManifest builds content-addressed linked pages of at most 64 record summaries and atomically publishes a root. It rejects pending intents; it is not integrated into authoritative startup, does not authenticate external modifications, and rebuilds from full history. It is not a tree or a bounded startup guarantee.
- Optional audit profiling measures setup, read, verification and cursor publication. Incremental authorization itself remains unchanged.
- Archive accounting exposes current retained inventory and cumulative receipt bytes under the cooperative fence. It is an observational sum, not an independently persisted production counter; historical unreceipted deletion and external modification are not reconciled.
- Prefix GC returns authorization marker sequence rather than undefined receipt sequence.
- Two new tests cover 130 records across three manifest pages, page tampering, audit profiling, and inventory conservation across one reclamation. No new gameplay or scale experiment was executed.
- Regression resumed from source-bound checkpoint after tool timeout. No independent attestation.

## v14.1 — Runtime manifest checkpoints and maintenance observation

Local regression: 293 tests / 130 files, source-bound PASS; existing build verification 55 files PASS. Production remains BLOCKED. `ManifestLedger` publishes derived content-addressed progress after each commit and validates the latest head on reopen; it does not replace historical verification or integrate the v14.0 paged tree. Publication failures after commit and stale-root ancestry have not been fault-qualified. `productionObservation` persists inventory plus receipt totals, not independent production events. The 600-tick run completed in 10.071s, ACK P99 46.178ms, 1/6 maintenance cycles below 10ms. Three audit cycles had 10.625ms attributed out of 65.139ms. No controlled comparison, long-duration or million-record test. Existing dist was not rebuilt.

Commands: `node --test tests/manifest-v141.test.mjs`, `node src/gameplay-paced-v141.mjs 600 ./qualification-v141 600`, `npm run test:isolated`, `npm run release:production`.

## v14.2 — Batched Manifest Commit

Derived checkpoints publish every 64 transactions, on recovery and explicit flush. Authority recovery remains unchanged. Production events record archive range, bytes and content digest before checkpoint publication; the archive/event publication gap is not yet fault-qualified. Worker and host maintenance timings are included in `evidence/gameplay-v142.json`. Two new tests passed; full regression 295 tests / 131 files passed. Production release remains BLOCKED. All six measured maintenance cycles exceeded 10 ms. New manifest SIGKILL hooks are not yet exercised by dedicated tests. Existing build verified, not rebuilt. Use fresh experiment directories; no historical production-event migration is supplied.

## v14.3 — Production recovery qualification

- Added startup reconciliation of missing archive production events, with record-chain checks and active WAL prefix comparison for uncheckpointed archives.
- Six actual subprocess SIGKILL tests cover archive publication, event publication, checkpoint, rotation, and manifest page/root publication. Manifest tests use a simulated transaction runtime.
- Managed maintenance accepts `compactOnly` and `skipCompact`; default behavior remains compatible. No deadline scheduler or new gameplay qualification is claimed.
- Full isolated regression: 301 tests across 132 files, all passed. Production release remains blocked (regression only passes).
- Limits: reconciliation enumerates archives, skips existing event files, and does not independently anchor all historical archives or detect missing deleted archives. No power-loss or full managed manifest crash qualification.

Run `node --test tests/crash-v143.test.mjs`, `npm run test:isolated`, and `npm run release:production`.

## v14.4.0 — Persistent maintenance cursor and verified retained archives

- `MaintenanceScheduler` persists a four-phase cursor and admits one operation per call using a caller-supplied soft estimate. Requires a single leased host and quiescent WAL across phases; not integrated into paced gameplay. No hard deadline or crash-exact scheduler guarantee.
- Startup reconciliation now validates retained archives even when production events already exist. Full directory enumeration and archive reads remain; bounded production recovery is not implemented. No independent trust anchor for historical production events.
- Two real Managed Worker runtime manifest publication SIGKILL tests, one archive modification test and one scheduler reopen/admission test. Full local regression: 305 tests in 133 files. Existing build integrity checked, not rebuilt. Production remains BLOCKED. No new gameplay benchmark.

## v14.5 — Authority-bound maintenance and production index

- `AuthoritativeScheduler` persists a phase intent and binds the cycle to the runtime state digest. Requires exclusive host ownership and no intervening gameplay submissions. Not integrated into paced gameplay.
- Reclamation receipts retain the latest completed task ID to prevent immediate duplicate deletion; not a historical exactly-once registry. Do not mix task-aware and legacy reclamation during a pending cycle.
- `ProductionIndex` builds an offline 64-event-per-page content-addressed snapshot and verifies it backwards with a durable cursor. Requires quiescent trusted storage; does not detect changes to previously verified pages on resume, extra events outside the snapshot, or coordinated digest replacement. Build and WAL startup remain unbounded.
- Three new tests: 130 synthetic events across three pages, immediate reclamation retry, authority drift rejection. Full regression: 308/308 across 134 files; existing build verification: 55 files. No new SIGKILL, gameplay benchmark, or production qualification. Production gate remains BLOCKED.

```sh
node --test tests/authority-v145.test.mjs
npm run test:isolated
npm run verify:build
npm run release:production
```

## v14.6 — Durable task results and incremental production index

313 tests across 135 files passed in the source-bound isolated regression. Five new tests cover historical task replay, three direct WAL SIGKILL boundaries and incremental page sealing. Task result files preserve completed nonempty reclamation results; they are not a general exactly-once task authority. The incremental index is derived, starts with contiguous history at sequence 1, and does not migrate legacy gaps. Generation-scoped maintenance and managed scheduler fault qualification remain open. No new gameplay benchmark or build regeneration was performed. Production release remains blocked.

## v14.7 — Generation-bound Task Authority

Adds durable zero-result reclamation receipts, optional authorization-sequence binding, managed reclamation SIGKILL tests and index page/root publication SIGKILL tests. Seven new tests. Generation binding is not multi-generation authorization or explicit target selection. Scheduler cursor crash transitions, historical index reconciliation, runtime performance and production qualification remain open. Run `node --test tests/authority-v147.test.mjs`, `npm run test:isolated`, and `npm run release:production`. Evidence is local, not independently attested.

## v14.8 — Engineering Tool-driven Skills

15 domain skills in `skills/`, 89 allowlisted tool entries in `agents/tools.json`, and agent instructions in `AGENTS.md`. Use `npm run skill:list`, `npm run skill:plan -- "combat movement"`, and `npm run skill:run -- check:gameplay`. Execution receipts are written to `evidence/skill-runs/`. EXECUTED means command success, not domain qualification. The runner is not a sandbox; inspect commands and use disposable fixtures. This release changes skill orchestration, not the unfinished v14.8 storage authority roadmap.

## v14.9 Engineering workflow

Dependency-ordered execution of registered TAP checks, fixed-argument contracts, source-bound log verification and explicit retry of interrupted steps. `npm run skill:workflow -- plan "combat"` previews the workflow; `npm run skill:workflow -- run "combat" example-1` executes it. Resume with the same ID; append `--retry` only after inspecting pending failure. Linux cooperative lease required. Non-TAP tools require manual review. No sandbox or power-loss durability guarantee.

## v15.0 Knowledge-driven Engineering Intelligence

15 skill rules in `agents/knowledge-v150.json`; selected book sections and prior project rules inform original engineering decisions. `npm run skill:knowledge -- plan combat` displays rules and legacy workflow nodes. `npm run skill:knowledge -- run demo autoplay '{"count":2}'` executes a typed domain tool. `npm run skill:knowledge -- impact '["src/example.mjs"]'` conservatively selects all skills. `--retry` explicitly retries interrupted work. Performance evidence is measurement, not a performance qualification. The new durable runner handles one tool per invocation; the v14.9 multi-step workflow remains separate. Linux cooperative lock required. No sandbox or exactly-once guarantee. Full regression: 334 tests, 139 files; production remains blocked.

## v15.1 — Unified engineering workflows

Run from the repository root (Linux, Node 22 tested):

```sh
npm run skill:unified -- plan 'combat' '{"autoplay":{"count":2}}'
npm run skill:unified -- run 'combat' combat-151 '{"autoplay":{"count":2}}'
npm run skill:unified -- impact '["src/unified-v151.mjs"]'
```

The compiler combines existing skill dependencies and rule-selected domain tools. Balance accepts a bounded integer count and emits JSON for the adapter. MEASURED is not qualification. Static relative-import impact is advisory; full regression is mandatory. Pending steps require explicit `--retry`; committed steps are revalidated. No arbitrary side-effect exactly-once guarantee. Existing tool reports may use shared output paths; concurrent independent workflows are not isolated. Book provenance update covers Command / Configuring Input only; other rules retain prior provenance.

Local evidence: 339/339 tests across 140 files, five new tests including two SIGKILL cases; existing build verification 55 files. Production release remains BLOCKED. See evidence/regression-v151.json and evidence/unified-v151.log.

## v15.2 — Domain Decision Intelligence

`npm run skill:decision -- plan "balance"` selects advisory rules. `npm run skill:decision -- run balance 20 balance-example` and `npm run skill:decision -- run plan 20 ai-example` execute tools in dedicated source-copy workspaces. Use unique IDs for interrupted runs. Reports are bound to local source, execution ID, count and log digests; this is not independent attestation or a security sandbox. Existing unified workflows are unchanged. All 15 skills reference the decision rules; only balance and AI have new semantic adapters. The balance comparison is PvE, not a competitive payoff matrix. AI witness checks are structural; the planner itself replays successful paths. The regression baseline is 343 tests across 141 files. Production remains BLOCKED.

## v15.3 Adaptive engineering

`npm run skill:adaptive -- balance 20` runs paired PvE difficulty experiments with replay and multi-objective comparisons. `npm run skill:adaptive -- ai 20` runs bounded search escalation and runtime witness replay. `npm run skill:adaptive -- run balance experiment-001 20` runs the existing unified baseline followed by durable adaptive stages. Use `--retry` for interrupted adaptive stages. Results are measurements, not production qualification. Attack starts are an effort proxy. Unsolvability is solver-reported, not independently proved. Book provenance: Game Balance, printed pp. 417–418 (counterplay); paired metrics and budget ladder are project-specific extensions.

Regression: 348 tests across 142 files, all passed after checkpointed execution. Production release remains blocked. See evidence/regression-v153.json and the adaptive experiment reports.

## v15.4 experimental qualification
For balance or AI uncertainty, run `npm run skill:qualification -- run <id> 2`. Use paired factorial cells and disjoint holdout; exploratory p-values are not release gates. Exact solver is limited to 12 ticks and the discrete arena model. Retry interrupted pure experiments explicitly with `--retry`. Other domains retain existing tools.

## v15.5
Use `npm run skill:experiment -- calibrate 8`, `diagnose 42`, or `run <id> <count>`. Bounded sequential search, descriptive factorial contrasts, Holm correction and deterministic semantic recovery. No production qualification implied.

## v15.6 mechanism diagnostics
`npm run skill:mechanism -- run experiment-001 2` executes local factorial, frontier and economy experiments with semantic replay. Resume with `--retry`.

## v15.7 systems experiments
Run `npm run skill:systems -- economy 100`, `combat 42`, `solver 10`, or `run experiment-001`. Bounded experiments only; no production qualification.

## v15.8 — Economic Stability & Semantic Correctness

`npm run skill:stability -- stress 500` runs four-player growth with a ten-period reward shock. `cycles`, `combat 42`, `solver 30`, and `run experiment-001` execute the other diagnostics. The solver checks merged successors using actual runtime replay; it is bounded, not a formal proof. Recovery replays existing reports and does not yet reduce computation. The full regression passed 375 tests across 147 files; production remains blocked. See `evidence/*-v158.json` and regression logs.

## v15.9 — Economic Control & Executable Knowledge Intelligence

Run `npm run skill:control -- economy 100`, `market 30`, `combat 42`, `solver 42`, or `plan "economy campaign"`. The `run "economy campaign" experiment-001 4` command executes selected domain steps. The budget limits steps per invocation, not elapsed time; earlier steps are recomputed on resume. A budget smaller than the plan cannot complete it. The baseline compiler output is advisory and is not executed by this wrapper. Market settlement is in-memory only. Solver exhaustion is model-scoped, not a formal equivalence proof. Full regression: 380 tests in 148 files; production remains blocked.

## v16.0 — Unified Domain Intelligence

384 tests across 149 files passed in source-bound regression. `npm run skill:intelligence -- economy|combat|solver` (choose one command), or `npm run skill:intelligence -- run "economy campaign" example 1` repeatedly to advance the workflow. Prior checkpoints are hash-checked, not semantically re-executed; local mutable storage is not independent evidence. Production remains blocked. Calibration is deterministic and solver agreement is not a formal proof.

## v16.1 — Signed qualification and economic constraints

- `npm run skill:qualification -- economy`: 31 coefficient candidates, three horizons; best k=11, RECALIBRATE.
- `npm run skill:qualification -- run ID BUDGET PRIVATE_PEM PUBLIC_PEM`: signed role-check workflow. Keep private key outside the repository. Public key must be pinned externally; local signatures are not independent attestation.
- Regression: 387 tests / 150 files passed. Role qualification interrupted after 13 checks; engineering-toolbox has no required check. No full role qualification claimed.
- Historical evidence is rechecked on resume; budget limits new steps, not total verification time. Production remains BLOCKED.

## v16.2 Adaptive Control

Run `npm run skill:adaptive-control -- economy` or `npm run skill:adaptive-control -- skill engineering-toolbox`. All 15 registered required checks executed successfully. The authority anchor requires an externally protected directory; local execution is not independent attestation. See evidence/regression-v162.json and evidence/skills-v162/.

## v16.3 production skills
All 15 skill instructions now use domain-specific diagnosis, baseline checks, tool selection, corrective actions and stop conditions. Run `npm run skill:production -- plan gameplay /path/to/project`, `npm run skill:production -- check gameplay`, or `npm run skill:production -- diagnose gameplay combat:divergence`. External project discovery is read-only; OS fixture results do not qualify external games. Historical regression evidence belongs to v16.2; rerun the full suite for this source revision.

## v16.4 — Target-project qualification

Use `npm run skill:project -- discover /path/to/game` to detect engine markers. `npm run skill:project -- route "boss unfair" "input dropped"` returns a hypothesis and registered reference tool, not a proven diagnosis. For trusted native-web targets only, `npm run skill:project -- qualify /path/to/game --authorize` runs a fixed `qualification.test.mjs` entry. This executes target code with local process privileges; it is not a sandbox. Phaser, Three.js and Godot are discovery-only. See `templates/qualification/native-web` for a minimal combat fixture and `tests/project-qualification.test.mjs` for defect reproduction and correction. No browser gameplay or external production release is certified.

## v16.5 — Practical challenge qualification

Run `npm run skill:challenge` for deterministic fault probes and `npm run skill:browser-challenge` for Chromium interaction (Python Playwright and Chromium required). Three authored defects and one healthy control are exercised. Browser execution injects the fixture source into a page; it does not qualify HTTP deployment. The comparison baseline always abstains, not an independent agent. Phaser/Three.js/Godot runtime adapters remain unqualified. See evidence/challenge-v165.json and evidence/browser-v165.json.

## v16.6 — Campaign vertical slice
Run `npm run skill:vertical-slice` and `npm run skill:browser-slice`. Two native campaign stages verified; browser uses data URLs and storage shim. External engines and production gates remain unqualified.

## v16.7 — Mechanism-driven Game Design Intelligence

Campaign now exposes guard (Z), dodge (X), parry (C), stamina and three pressure profiles. Select a profile and restart. Run `npm run skill:design-intelligence` for 27 paired combat runs and 12 equipment branches. Guard improved remaining HP in attrition and burst; the scripted parry policy triggered zero counters. Equipment trials show a 38-tick edge advantage but no damage in any branch. These are scripted measurements, not human playtest evidence. All 15 skills have domain-specific decision gates. 402 core tests across 157 files passed; five production gates remain blocked. Browser smoke test uses data URL modules and an in-memory storage shim.

## v16.8 — Strategic agency

Run `npm run skill:strategy` and `npm run skill:evolution`. See [local evolution scope](docs/EVOLUTION-v168.md). Candidate rejected on held-out progression regressions; production policy unchanged.
