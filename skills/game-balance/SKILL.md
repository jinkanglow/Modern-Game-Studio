---
name: game-balance
description: Dominant strategy or unfair difficulty. Compare matched seeds and policies; separate win rate from strategy diversity.
---

# game-balance — production workflow

## Diagnose
Compare matched seeds and policies; separate win rate from strategy diversity. Inspect target source, tests, engine and reproducible symptoms. Record expected versus observed behavior and affected invariant.

## Execute
1. Run `npm run skill:production -- plan game-balance` from the OS root. Identify target project separately; template evidence is not target evidence.
2. Run `npm run skill:production -- check game-balance` for the registered baseline. Preserve failure.
3. Select diagnostic by hypothesis: `balance` for dominant strategy or unfair difficulty. Compare baseline and intervention; reserve holdout seeds.
4. For additional tools inspect `agents/tools.json` and invoke `npm run skill:run -- TOOL` only with explicit scope. Available: check:game-balance, balance, adaptive, pressure, defense, combat:divergence. Inspect stdout, stderr and receipt; EXECUTED is not PASS.
5. Make the smallest justified target change, add a regression and rerun the same workload. Use the target project's approved test command separately.

## Stop and qualify
Do not optimize win rate alone. Missing prerequisites, timeout, source drift or failed tests block affected claims. Report baseline, change, measured delta, unresolved risk and next test. No automatic install, deployment or destructive operations. Reuse existing implementation; add abstraction only for a demonstrated need. For release require full regression, build verification and production gate.

## Knowledge
Consult the matching entries in `agents/knowledge-v150.json` and `agents/decision-v152.json` for mechanism, applicability and counterexamples; inherited provenance is not fresh source verification.

## Target-project qualification
Use `npm run skill:project -- discover <target>` before selecting target tools. Use `npm run skill:project -- route <symptom> <observations...>` only with observed evidence; a hypothesis is not a diagnosis. For trusted native-web projects, with explicit permission, run `npm run skill:project -- qualify <target> --authorize` using the fixed qualification.test.mjs entry. Capture failing and passing tests without changing assertions. Other engines require their own runner; OS fixture results are not target evidence. This runner is not a security sandbox.

## Target challenge evidence
Use `npm run skill:challenge` for authored diagnostic examples and `npm run skill:browser-challenge` for actual Native Web interaction evidence (Python Playwright and Chromium required). These are reference fixtures, not proof of target project correctness. Require a failing target probe and unchanged acceptance criteria before claiming repair. Do not infer agent effectiveness from authored cases.

## Campaign integration
Compare same seed and inputs before attributing effects to equipment.
Run `npm run skill:production -- diagnose game-balance game:vertical-slice` for the native reference campaign. This does not qualify an external engine. Browser check: `npm run skill:browser-slice`.

## Mechanism decision gate

Compare wins, HP, time and resource opportunity cost; report dominated policies. Run `npm run skill:design-intelligence` for paired reference evidence; do not qualify external games from it.

## Evidence-driven evolution
Use `game:strategy` for paired campaign outcomes and `skill:evolution` for held-out policy checks. Reject candidates that turn a completed objective into a timeout, even if local counterplay metrics improve. Treat scripted policy results as reference evidence, not agent skill qualification. Do not overwrite production skills from candidate output.
