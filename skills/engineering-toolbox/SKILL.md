---
name: engineering-toolbox
description: Unknown tool or cross-domain task. Choose by evidence required, prerequisites and scope rather than tool count.
---

# engineering-toolbox — production workflow

## Diagnose
Choose by evidence required, prerequisites and scope rather than tool count. Inspect target source, tests, engine and reproducible symptoms. Record expected versus observed behavior and affected invariant.

## Execute
1. Run `npm run skill:production -- plan engineering-toolbox` from the OS root. Identify target project separately; template evidence is not target evidence.
2. Run `npm run skill:production -- check engineering-toolbox` for the registered baseline. Preserve failure.
3. Select diagnostic by hypothesis: `check:toolbox-v162` for unknown tool or cross-domain task. Inspect registered argv and report; route to domain owner.
4. For additional tools inspect `agents/tools.json` and invoke `npm run skill:run -- TOOL` only with explicit scope. Available: acceleration, data-benchmark, end-to-end, lifecycle:demo, play, release, robustness, roster, runner, runtime:adaptive, runtime:admit, runtime:commitment-paired, runtime:controlled, runtime:host, runtime:input-durable, runtime:input-million, runtime:input-mixed, runtime:input-pipeline, runtime:input-scale, runtime:qualification, runtime:repeated, runtime:stress, runtime:tournament, runtime:wal-million, runtime:wal-paired, sandbox, storage:group, test, check:toolbox-v162. Inspect stdout, stderr and receipt; EXECUTED is not PASS.
5. Make the smallest justified target change, add a regression and rerun the same workload. Use the target project's approved test command separately.

## Stop and qualify
Never execute untrusted project commands automatically. Missing prerequisites, timeout, source drift or failed tests block affected claims. Report baseline, change, measured delta, unresolved risk and next test. No automatic install, deployment or destructive operations. Reuse existing implementation; add abstraction only for a demonstrated need. For release require full regression, build verification and production gate.

## Knowledge
Consult the matching entries in `agents/knowledge-v150.json` and `agents/decision-v152.json` for mechanism, applicability and counterexamples; inherited provenance is not fresh source verification.

## Target-project qualification
Use `npm run skill:project -- discover <target>` before selecting target tools. Use `npm run skill:project -- route <symptom> <observations...>` only with observed evidence; a hypothesis is not a diagnosis. For trusted native-web projects, with explicit permission, run `npm run skill:project -- qualify <target> --authorize` using the fixed qualification.test.mjs entry. Capture failing and passing tests without changing assertions. Other engines require their own runner; OS fixture results are not target evidence. This runner is not a security sandbox.

## Target challenge evidence
Use `npm run skill:challenge` for authored diagnostic examples and `npm run skill:browser-challenge` for actual Native Web interaction evidence (Python Playwright and Chromium required). These are reference fixtures, not proof of target project correctness. Require a failing target probe and unchanged acceptance criteria before claiming repair. Do not infer agent effectiveness from authored cases.

## Campaign integration
Use the registered vertical slice as integration evidence, not a universal gate.
Run `npm run skill:production -- diagnose engineering-toolbox game:vertical-slice` for the native reference campaign. This does not qualify an external engine. Browser check: `npm run skill:browser-slice`.

## Mechanism decision gate

Select paired campaign experiment for strategy questions, transaction trace for duplication. Run `npm run skill:design-intelligence` for paired reference evidence; do not qualify external games from it.

## Evidence-driven evolution
Use `game:strategy` for paired campaign outcomes and `skill:evolution` for held-out policy checks. Reject candidates that turn a completed objective into a timeout, even if local counterplay metrics improve. Treat scripted policy results as reference evidence, not agent skill qualification. Do not overwrite production skills from candidate output.
