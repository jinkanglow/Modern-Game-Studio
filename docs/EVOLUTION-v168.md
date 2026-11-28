# v16.8 — Local policy evolution

Inspired by https://github.com/sentient-agi/EvoSkill (no upstream code bundled or installed). This is a deterministic policy experiment, not an integration of the upstream agent runner.

Run `npm run skill:strategy` for paired development scenarios and `npm run skill:evolution` for separate seed evaluation. The latter rejects a candidate if any baseline win becomes a non-win. No automatic production mutation or promotion is implemented. The evaluator and candidate share a local trust boundary. Separate seeds are not a blind independent benchmark.

The timed policy increases successful parries but stalls against Attrition. Retain the existing production policy. The next change should preserve an attack opportunity after a successful counter, then repeat the same tests. Enemy tactical identities and new equipment mechanics are not implemented in this release; existing profiles and equipment are evaluated rather than replaced.
