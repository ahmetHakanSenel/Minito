# Offline evaluation

A fixed set of tasks, run through the real pipeline, so prompt and model changes can be compared
by measurement instead of impression. A full run costs a few cents and takes about a minute.

## Running

```bash
# No API key, no network: checks the harness itself and exercises all three outcomes
npm run eval:ai -- --dry-run

# A real run against the configured provider
OPENAI_API_KEY=sk-... npm run eval:ai

# Compare a model or a provider
OPENAI_API_KEY=sk-... npm run eval:ai -- --model gpt-6.1-terra

# Compare how long the model may think
OPENAI_API_KEY=sk-... npm run eval:ai -- --effort low
GEMINI_API_KEY=... npm run eval:ai -- --provider gemini --model gemini-2.0-flash
```

In PowerShell, quote the separator (`npm run eval:ai '--' --effort low`). Unquoted, PowerShell drops
it and the flags never reach the script, which now stops instead of measuring the default.

Each run prints a summary and writes
`docs/eval/results/<prompt-version>_<model>-<effort>_<timestamp>.json`.
Commit the results of real runs: they are the evidence behind a prompt or model decision.

## What the numbers mean

| Metric | Reading it |
| ------ | ---------- |
| `first_try_pass_rate` | How often the model honours the contract unaided. The headline quality number |
| `repair_rate` | How often one repair round-trip was needed. Every point here is latency and tokens |
| `fallback_rate` | How often both attempts failed and the user got a generic plan |
| `language_match_rate` | Did the model answer in the language of the task |
| `first_step_easy_rate` | Is step 1 actually an easy one, which is the whole product promise |
| `first_step_within_2_min_rate` | Is step 1 short enough to begin without deciding to begin |
| `plans_over_30_min` | Plans longer than one sitting, which the prompt asks the model to cut |
| `plans_with_a_step_over_5_min` | Allowed for one uninterrupted action, but a rising number means steps are growing |
| `truncated_replies` | Replies that hit the output ceiling (`finish_reason: length`). Any of these means raising `MAX_OUTPUT_TOKENS` or shortening the contract |
| `cached_prompt_tokens` | Whether the provider is serving our static system prompt from its cache |
| `p50` / `p95_ai_latency_ms` | Model time only, excluding our own overhead. Nearest-rank percentiles; with 20 tasks, p95 is the 19th value |
| `max_ai_latency_ms` | The slowest task. A value above the 9 s call timeout means an attempt timed out and was retried |
| `estimated_cost_usd` | Rough, from a hardcoded price table. Verify prices before quoting them |

## Changing the task set

`tasks.json` holds 20 tasks: 10 Turkish, 10 English, across the categories the offline fallback
also covers, plus deliberately awkward ones (a single word, a vague feeling, a question rather
than a task). Keep the set stable — its value comes from comparability across runs. Adding tasks
is fine; rewriting existing ones invalidates older results.

## What this cannot tell you

Structural quality only. Whether the plan sounds human, and whether it actually got someone
started, needs real users (`feedback_score`) or a person reading the output. Each result carries
the whole `plan` for that: for a tone or model change, read ten by hand before trusting the rates.

## Baseline

`results/task-breakdown-v4_gpt-6-luna-none_*.json` is the current baseline. The two v3 files are the
same settings run twice, so the difference between them is the noise to expect.

| | v2, `gpt-4o-mini` | v3, `gpt-6-luna`, run 1 | v3, run 2 | v4 |
| --- | --- | --- | --- | --- |
| Valid on the first try | 20/20 | 20/20 | 20/20 | 20/20 |
| Right language | 20/20 | 20/20 | 20/20 | 20/20 |
| Model time p50 / p95 | 3.5 s / 6.5 s | 3.0 s / 4.3 s | 3.1 s / 4.1 s | 2.8 s / 4.0 s |
| Slowest task | 11.9 s | 4.8 s | 4.1 s | 4.2 s |
| First step within 2 minutes | not recorded | 20/20 | 20/20 | 20/20 |
| Plans over 30 minutes | not recorded | 1 | 1 | 0 |
| Plans with a step over 5 minutes | not recorded | 15 | 12 | 15 |

All 40 v3 plans and all 20 v4 plans were also read by hand. v4 fixes the two weak spots of v3: the
exam plan (`tr-study-1`) came down from 35-37 minutes to 30, and the first step no longer repeats the
hook. No v4 plan invents a fact or ends without a clear stop. What is left is small: an occasional
hook that suits a desk more than a phone ("rest your hand beside the mouse"), and three Turkish plans
that use the whole 30 minutes. `--effort low` has not been measured.

## Help with a stuck step

`npm run eval:unstick` sends the twelve steps in `stuck.json`, three for each reason a person can
give, and prints the answers. The contract is checked by the numbers; whether the answer fits the
reason is for a person to read. `too_big` should cover the same step, `unclear` should say how,
`dread` should lower the stakes, and `blocked` should not guess what is missing.

Run of 26 December 2026 with `step-unstick-v1`: 12/12 valid on the first try and in the right
language, slowest 3.5 s. All twelve were read by hand and fit the reason given.

The v2 file's summary was recomputed from its own per-task results after a percentile bug was fixed:
the harness used to report the sample maximum as p95. Its slowest task had its first call time out
at 9 s and succeed on the retry.
