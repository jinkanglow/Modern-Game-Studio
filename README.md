<div align="center">

# Game Studio OS

### Build better games. Make better engineering decisions.

An evidence-driven game development toolkit for AI coding agents and independent developers.

**15 specialized skills · Playable game runtime · Executable engineering tools · Controlled skill evolution**

![Version](https://img.shields.io/badge/version-16.8.0-2563eb?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)
![Tests](https://img.shields.io/badge/regression-405%2F405-16803c?style=flat-square)
![Skills](https://img.shields.io/badge/skills-15-7c3aed?style=flat-square)
![Release](https://img.shields.io/badge/production-blocked-d97706?style=flat-square)

[Quick Start](#quick-start) · [Play the Game](#play-the-game) · [Skills](#the-15-skills) · [Workflow](#development-workflow) · [Evolution](#skill-evolution) · [Evidence](#engineering-evidence)

</div>

---

## What is Game Studio OS?

Game Studio OS connects game design decisions to executable engineering checks. It combines domain-specific agent instructions, a native JavaScript game runtime, deterministic simulations, replay, economy experiments and release qualification.

Instead of asking an AI agent to simply implement a feature, the toolkit gives it a way to reproduce a problem, choose a relevant tool, test a correction and identify when the evidence is insufficient.

| Design | Develop | Verify |
| :--- | :--- | :--- |
| Combat, progression, player choices | Runtime, AI, procedural content, assets | Replay, regression, performance, release gates |

The core runs locally with Node.js 20+ and no npm runtime dependencies. Browser experiments require additional tooling. This is a development preview, not a certified production engine.

## Quick Start

**Requirements:** Node.js 20 or later, npm, and an extracted or cloned copy of this repository.

```bash
cd Game-Studio-OS
node src/cli.mjs doctor
npm run skill:list
npm run play
```

Open **http://127.0.0.1:4173/campaign.html** to play the reference campaign.

Create a separate game project from the native web template:

```bash
node src/cli.mjs init my-game
npm run play -- my-game
```

The destination must not already exist. Run the following from the repository root to inspect the engineering baseline:

```bash
npm run test:isolated
npm run verify:build
```

> [!NOTE]
> The isolated regression runner supports checkpointed execution. Some experiments are computationally intensive. The production release command is expected to return a nonzero status while mandatory gates remain blocked.

## Play the Game

### Ember Vault Campaign

A top-down dungeon reference game that connects exploration, combat, loot, equipment purchases and progression across generated levels.

```mermaid
flowchart LR
    A[Explore] --> B[Combat]
    B --> C[Collect loot]
    C --> D[Choose equipment]
    D --> E[Next dungeon]
    E --> A
```

| Control | Action |
| :--- | :--- |
| Arrow keys | Move |
| Space | Attack |
| Z | Guard |
| X | Dodge |
| C | Parry |

Select Classic, Attrition or Burst and restart to change the combat pressure profile. The campaign also provides equipment purchases, pause and save/load controls.

- [Campaign page](templates/web/campaign.html)
- [Campaign runtime](templates/web/campaign.mjs)
- [Combat actions](templates/web/actions.mjs)
- [Economy](templates/web/economy.mjs)

The included build is available in [`dist/`](dist/). Browser smoke tests use injected modules and a storage shim; normal HTTP deployment and persistent browser storage are not independently qualified.

## The 15 Skills

Each skill defines domain-specific diagnosis, tool selection, corrective action and stop conditions. The instructions are intended for coding agents; the CLI executes registered engineering tools rather than autonomously running 15 agents.

| Skill | Responsibility |
| :--- | :--- |
| **Design & gameplay** | |
| [Game Design](skills/game-design/SKILL.md) | Core loops, meaningful choices, mechanism interactions |
| [Gameplay](skills/gameplay/SKILL.md) | Movement, combat, collision, counterplay |
| [Game Balance](skills/game-balance/SKILL.md) | Difficulty, strategy diversity, equipment trade-offs |
| [Game AI](skills/game-ai/SKILL.md) | Planning, tactical behavior, action timing |
| [Procedural](skills/procedural/SKILL.md) | Generation constraints, reachability, solvability |
| [Economy & Campaign](skills/economy-campaign/SKILL.md) | Rewards, crafting, progression, resource accounting |
| [Presentation & Assets](skills/presentation-assets/SKILL.md) | Rendering, feedback, assets and build integrity |
| **Engineering & reliability** | |
| [Architecture](skills/architecture/SKILL.md) | Module boundaries, state ownership, mutation control |
| [Runtime Performance](skills/runtime-performance/SKILL.md) | Hot paths, latency, memory and scalability |
| [Storage Authority](skills/storage-authority/SKILL.md) | Transactions, durable state, recovery |
| [Input & Replay](skills/input-replay/SKILL.md) | Input ordering, deterministic replay |
| [QA](skills/qa/SKILL.md) | Defect reproduction, regression and evidence |
| [Operations](skills/operations/SKILL.md) | Runtime load, maintenance and recovery |
| [Release Engineering](skills/release-engineering/SKILL.md) | Build checks, qualification and release decisions |
| [Engineering Toolbox](skills/engineering-toolbox/SKILL.md) | Tool discovery and appropriate execution |

## Development Workflow

```mermaid
flowchart TD
    A[Game development task] --> B[Select relevant skill]
    B --> C[Reproduce and collect evidence]
    C --> D[Choose registered tool]
    D --> E[Make targeted correction]
    E --> F[Run target tests and regression]
    F --> G{Evidence sufficient?}
    G -->|Yes| H[Accept correction]
    G -->|No| C
    F --> I[Record failure for future skill refinement]
```

### 1. Find the right skill

```bash
npm run skill:plan -- "combat balance"
npm run skill:production -- plan gameplay .
```

### 2. Establish a baseline and investigate

```bash
npm run skill:production -- check gameplay
npm run skill:production -- diagnose gameplay combat:divergence
```

### 3. Validate the actual target

```bash
npm run skill:project -- discover /path/to/game
npm run skill:project -- route "boss unfair" "attack timing divergence"
npm run skill:project -- qualify /path/to/game --authorize
```

> [!WARNING]
> Target qualification executes trusted native-web project code with local process privileges using a fixed `qualification.test.mjs` entry. It is not a security sandbox. Phaser, Three.js and Godot are discovery-only; their runtime adapters are not qualified. Internal fixture results do not certify an external game.

### 4. Reproduce game design experiments

| Command | Purpose |
| :--- | :--- |
| `npm run skill:vertical-slice` | Campaign integration and replay |
| `npm run skill:design-intelligence` | Paired combat and equipment experiments |
| `npm run skill:strategy` | Counterplay, progression and strategy dominance |
| `npm run skill:evolution` | Candidate policy evaluation on separate seeds |
| `npm run skill:challenge` | Known-defect diagnostic challenges |
| `npm run skill:browser-slice` | Chromium campaign smoke test |
| `npm run verify:build` | Verify existing build files |
| `npm run release:production` | Evaluate mandatory production gates |

Browser commands require Python Playwright and Chromium. Inspect the scripts in `src/` for environment-specific browser configuration.

## What's New in v16.8

### Strategic agency and counterplay

The latest release evaluates whether a more defensive combat policy creates useful counterplay without sacrificing objective completion.

| Paired development experiment | Previous policy | Timed parry candidate |
| :--- | ---: | ---: |
| Successful parries | 0 | 188 |
| Completed runs | 6/6 | 3/6 |
| Timeouts | 0 | 3 |

**Decision: candidate rejected.** The new policy improves counterplay but stalls against Attrition. The production policy remains unchanged.

### Progression and strategy diversity

Five growth routes — offensive, defensive, balanced, consumable and saving — were evaluated across 30 three-stage campaign trajectories. The experiment detected 12 strategy dominance relationships under its selected metrics and scenarios.

The next design problem is to preserve offensive opportunities after successful defense and create equipment trade-offs that matter under different enemy behaviors. New tactical enemy identities and new equipment mechanisms are not implemented in v16.8.

[Strategy report](evidence/strategy-v168.json) · [Evolution report](evidence/evolution-v168.json)

## Skill Evolution

Inspired by [EvoSkill](https://github.com/sentient-agi/EvoSkill), the project treats failed decisions as opportunities to improve skill instructions and policy selection.

```mermaid
flowchart LR
    A[Failed trajectory] --> B[Candidate policy]
    B --> C[Separate seed evaluation]
    C --> D{Baseline wins preserved?}
    D -->|No| E[Reject candidate]
    D -->|Yes| F[Further qualification]
```

**Implemented:** local deterministic policy comparison, separate seed evaluation and rejection when a baseline win becomes a non-win.

**Planned:** native EvoSkill runner integration, agent trajectory extraction, automatic skill mutation, independent candidate qualification, approved promotion and rollback.

No upstream EvoSkill code is bundled or installed. Separate seeds are not a blind independent benchmark. The evaluator and candidate share a local trust boundary.

Read the [evolution scope](docs/EVOLUTION-v168.md).

## Architecture

```mermaid
flowchart TD
    A[Agent or developer] --> B[15 production skills]
    B --> C[Tool registry and execution]
    C --> D[Game runtime and campaign]
    C --> E[Experiments and diagnostics]
    D --> F[Replay and state evidence]
    E --> F
    F --> G[Regression and release gates]
    F --> H[Local policy evaluation]
```

| Directory | Purpose |
| :--- | :--- |
| [`skills/`](skills/) | Domain-specific agent instructions |
| [`agents/`](agents/) | Skill contracts, tool registry, decision rules |
| [`templates/web/`](templates/web/) | Native game runtime and reference games |
| [`templates/qualification/`](templates/qualification/) | Target-project and defect fixtures |
| [`src/`](src/) | CLI, diagnostics, experiments and gates |
| [`tests/`](tests/) | Automated engineering tests |
| [`evidence/`](evidence/) | Local execution reports and historical evidence |
| [`knowledge/`](knowledge/) | Engineering knowledge and reference mappings |
| [`schemas/`](schemas/) | Machine-readable contracts |
| [`provenance/`](provenance/) | Knowledge provenance |
| [`dist/`](dist/) | Existing game build |
| [`docs/`](docs/) | Roadmap and technical documentation |

## Engineering Evidence

Recorded v16.8 results (local execution, not independent attestation):

| Check | Recorded result |
| :--- | :--- |
| Core regression | **405/405 passed** |
| Test files | **158/158 passed** |
| Existing build integrity | **56/56 files passed** |
| Skill instructions updated | **15/15** |
| Production release | **BLOCKED** |

[Regression report](evidence/regression-v168.json) · [Build verification](evidence/build-v168.log) · [Release report](evidence/release-v168.log)

<details>
<summary><strong>Production release gates</strong></summary>

| Gate | Status |
| :--- | :--- |
| Full regression | PASS |
| Universal storage authority | BLOCKED |
| Authoritative mutation graph | BLOCKED |
| Maintenance time budget | BLOCKED |
| Long-duration gameplay | BLOCKED |
| Independent evidence | BLOCKED |

</details>

Passing tests does not establish human playability, external engine compatibility or production readiness. The build was verified, not rebuilt in v16.8. Browser smoke evidence belongs to earlier releases.

## Roadmap

- [ ] Recover attack opportunities after successful counterplay
- [ ] Implement distinct enemy tactical behaviors
- [ ] Improve equipment opportunity costs and multi-stage progression
- [ ] Expand experiments to longer campaigns and independent evaluation
- [ ] Integrate the native EvoSkill runner with controlled skill promotion
- [ ] Qualify external engine adapters and human playtesting
- [ ] Close remaining production release gates

See [technical roadmap](docs/ROADMAP.md) and [historical engineering notes](docs/RELEASE-HISTORY.md) for earlier work.

## Project Guidance

Start with [AGENTS.md](AGENTS.md) when working with an AI coding agent. Use the relevant skill and registered tool, preserve existing regressions, and distinguish measured evidence from design hypotheses. Do not treat historical experiment results as current release certification.

No repository license file is present in the supplied v16.8 archive; no license is asserted here. EvoSkill is acknowledged as an external inspiration, not a bundled dependency.

---

<div align="center">

**Game Studio OS** — Design with intent. Implement with discipline. Verify with evidence.

[Back to top](#game-studio-os)

</div>
