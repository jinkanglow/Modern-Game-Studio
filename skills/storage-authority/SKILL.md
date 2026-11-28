---
name: storage-authority
description: Lost save or duplicate transaction. Trace authoritative writer, commit boundary and idempotency key.
---

# storage-authority — production workflow

## Diagnose
Trace authoritative writer, commit boundary and idempotency key. Inspect target source, tests, engine and reproducible symptoms. Record expected versus observed behavior and affected invariant.

## Execute
1. Run `npm run skill:production -- plan storage-authority` from the OS root. Identify target project separately; template evidence is not target evidence.
2. Run `npm run skill:production -- check storage-authority` for the registered baseline. Preserve failure.
3. Select diagnostic by hypothesis: `runtime:wal` for lost save or duplicate transaction. Inject failure at commit boundaries; reconcile after restart.
4. For additional tools inspect `agents/tools.json` and invoke `npm run skill:run -- TOOL` only with explicit scope. Available: check:storage-authority, runtime:wal, runtime:wal-lifecycle, runtime:authority, runtime:archive-stream. Inspect stdout, stderr and receipt; EXECUTED is not PASS.
5. Make the smallest justified target change, add a regression and rerun the same workload. Use the target project's approved test command separately.

## Stop and qualify
Never run destructive tests on player saves. Missing prerequisites, timeout, source drift or failed tests block affected claims. Report baseline, change, measured delta, unresolved risk and next test. No automatic install, deployment or destructive operations. Reuse existing implementation; add abstraction only for a demonstrated need. For release require full regression, build verification and production gate.

## Knowledge
Consult the matching entries in `agents/knowledge-v150.json` and `agents/decision-v152.json` for mechanism, applicability and counterexamples; inherited provenance is not fresh source verification.

## Target-project qualification
Use `npm run skill:project -- discover <target>` before selecting target tools. Use `npm run skill:project -- route <symptom> <observations...>` only with observed evidence; a hypothesis is not a diagnosis. For trusted native-web projects, with explicit permission, run `npm run skill:project -- qualify <target> --authorize` using the fixed qualification.test.mjs entry. Capture failing and passing tests without changing assertions. Other engines require their own runner; OS fixture results are not target evidence. This runner is not a security sandbox.

## Target challenge evidence
Use `npm run skill:challenge` for authored diagnostic examples and `npm run skill:browser-challenge` for actual Native Web interaction evidence (Python Playwright and Chromium required). These are reference fixtures, not proof of target project correctness. Require a failing target probe and unchanged acceptance criteria before claiming repair. Do not infer agent effectiveness from authored cases.

## Campaign integration
Replay saved commands and compare complete state; do not infer crash durability.
Run `npm run skill:production -- diagnose storage-authority game:vertical-slice` for the native reference campaign. This does not qualify an external engine. Browser check: `npm run skill:browser-slice`.

## Mechanism decision gate

Keep purchase and reward authority in Campaign and Economy. Run `npm run skill:design-intelligence` for paired reference evidence; do not qualify external games from it.

## Evidence-driven evolution
Use `game:strategy` for paired campaign outcomes and `skill:evolution` for held-out policy checks. Reject candidates that turn a completed objective into a timeout, even if local counterplay metrics improve. Treat scripted policy results as reference evidence, not agent skill qualification. Do not overwrite production skills from candidate output.
