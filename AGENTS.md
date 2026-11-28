# Game Studio OS agent instructions

Use `npm run skill:plan -- "<task>"` to select domain skills, then read the referenced SKILL.md files. Use `npm run skill:list` for the full catalog. Execute the required targeted checks before and after changes via `npm run skill:run -- <tool-id>`. Inspect receipts and domain reports; EXECUTED is not qualification. Do not silently retry failures or claim unexecuted gates. Run full isolated regression for release. Interactive tools require direct invocation and explicit scope. No external engine or agent integration is assumed.

For dependency-aware checks use `npm run skill:workflow -- plan "<task>"` and `npm run skill:workflow -- run "<task>" <id>`. A blocked pending step requires explicit `--retry` after inspection. Source changes require a new workflow ID. This runner does not edit code or qualify production.

## Unified knowledge execution (v15.1)
Use `npm run skill:unified -- plan "<task>"` to inspect rule-selected tools and dependencies. Run with a unique workflow ID; do not silently retry pending steps. MEASURED is not PASS. Inspect domain reports and run full regression after changes. Do not run independent workflows concurrently against shared report paths.

For balance and AI decision evidence use `npm run skill:decision -- plan "task"` and the isolated `run balance COUNT ID` or `run plan COUNT ID` commands. Inspect the actual report; MEASURED is not a production qualification. Do not treat UNKNOWN as impossible. Other tools still use the existing unified workflow.

For balance and AI experiments use `npm run skill:adaptive -- run balance <id> 20` or `npm run skill:adaptive -- run "npc behavior" <id> 20`. Inspect the report; MEASURED is not qualification. Do not claim independent impossibility from solver exhaustion.

## v15.4 experimental qualification
For balance or AI uncertainty, run `npm run skill:qualification -- run <id> 2`. Use paired factorial cells and disjoint holdout; exploratory p-values are not release gates. Exact solver is limited to 12 ticks and the discrete arena model. Retry interrupted pure experiments explicitly with `--retry`. Other domains retain existing tools.

## v15.5
Use `npm run skill:experiment -- calibrate 8`, `diagnose 42`, or `run <id> <count>`. Bounded sequential search, descriptive factorial contrasts, Holm correction and deterministic semantic recovery. No production qualification implied.

## v15.6 mechanism diagnostics
`npm run skill:mechanism -- run experiment-001 2` executes local factorial, frontier and economy experiments with semantic replay. Resume with `--retry`.

For economic stress, recipe cycles, paired combat interventions and runtime transition checks use `npm run skill:stability -- stress 500` (or `cycles`, `combat 42`, `solver 30`). Do not infer population-level balance or formal solver equivalence from these bounded experiments. Recovery revalidates existing reports by recomputation.

## v15.9 domain tools
Use `npm run skill:control -- plan "economy campaign"` to inspect the domain mapping. Use `run` with a unique ID and sufficient step budget. Do not interpret model exhaustion as an unconditional proof or local reports as independent attestation.

### v16.0
Use `npm run skill:intelligence -- run "economy campaign" <id> 1` for budgeted baseline and domain execution. Treat COMPLETE as execution completion, not qualification. Inspect each result status; local hashes do not establish independent semantic authenticity.

### v16.1 qualification
Use `skill:qualification` for economic constraint search and signed role checks. Do not treat a local signature as independent attestation. Reject incomplete qualification and keep private signing keys outside the repository.

## v16.2
Use adaptive-v162.mjs for economic calibration and per-skill qualification. Do not claim independent evidence without external authority permissions.

## Production skill entry point (v16.3)
Use the current SKILL.md for each domain and `npm run skill:production -- plan SKILL TARGET`. Establish baseline, select a diagnostic by hypothesis, make minimal target changes and rerun target tests. Do not equate OS fixture results with target qualification. Do not execute external project scripts without authorization.

## v16.4 target qualification
Use the target qualification instructions in the active SKILL.md. Never treat OS fixture output as evidence about an external game. Explicitly authorize trusted target code execution; do not run unknown code. Keep tests unchanged across repairs and report blocked adapters.

## v16.5 challenge workflow
Use the challenge commands as reference probes only. Verify actual target source and unchanged acceptance criteria before claiming a repair. Do not treat authored fault labels as independent root-cause evidence or agent benchmark results.

## Campaign integration
Use `npm run skill:vertical-slice` for native integration evidence; never substitute it for external target tests.

## v16.7 decision gate
Use `npm run skill:design-intelligence` for paired campaign measurements. Do not infer counterplay from wins or human enjoyment from scripted policies. Preserve 400 historical tests; current baseline 402. Prefer existing mechanics and isolate opportunity costs before adding features.

## v16.8 decision gate

Do not promote a policy solely on counter counts. Require objective completion and separate seed validation. See docs/EVOLUTION-v168.md.
