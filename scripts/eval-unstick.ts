import {
  createMeter,
  DEFAULT_OPENAI_MODEL,
  openAiProvider,
  REQUEST_BUDGET_MS,
  withBudget,
} from '../supabase/functions/break-task/providers.ts';
import { languageOfPlan } from '../supabase/functions/break-task/pipeline.ts';
import {
  runUnstickPipeline,
  type Stuck,
  UNSTICK_PROMPT_VERSION,
} from '../supabase/functions/break-task/unstick.ts';

/**
 * Offline evaluation of the help for a stuck step: twelve made-up steps, three for each reason,
 * through the real pipeline. The numbers only say whether the contract holds. Whether the steps
 * fit the reason is for a person to read, so they are printed as well as saved.
 */

type Case = { id: string; language: 'tr' | 'en'; task: string; stuck: Stuck };

const apiKey = Deno.env.get('OPENAI_API_KEY');
if (!apiKey) {
  console.error('Set OPENAI_API_KEY first.');
  Deno.exit(1);
}

const cases: Case[] = JSON.parse(await Deno.readTextFile('docs/eval/stuck.json'));
const provider = openAiProvider(apiKey, DEFAULT_OPENAI_MODEL);
const results: Record<string, unknown>[] = [];

// Four at a time: quick, and far below any rate limit.
for (let i = 0; i < cases.length; i += 4) {
  const batch = await Promise.all(
    cases.slice(i, i + 4).map(async ({ id, language, task, stuck }) => {
      const meter = createMeter();
      const outcome = await runUnstickPipeline(
        withBudget(provider, Date.now() + REQUEST_BUDGET_MS, meter),
        { task, stuck }
      );
      const value = outcome?.value ?? null;
      return {
        id,
        reason: stuck.reason,
        stuck: stuck.title,
        source: outcome?.source ?? 'unreachable',
        languageMatch: value ? (languageOfPlan(value) ?? value.language) === language : null,
        aiLatencyMs: meter.aiLatencyMs,
        tokens: outcome?.tokens.total ?? 0,
        issues: outcome?.issues ?? [],
        unstuck: value,
      };
    })
  );
  for (const result of batch) {
    results.push(result);
    console.log(`\n${result.id} · ${result.reason} · "${result.stuck}" · ${result.source}`);
    console.log(`  ${result.unstuck?.note ?? '(none)'}`);
    for (const step of result.unstuck?.steps ?? []) {
      console.log(`  - ${step.title} (${step.estimated_minutes}) ${step.instruction}`);
    }
  }
}

const count = (key: string, value: unknown) => results.filter((r) => r[key] === value).length;
const summary = {
  prompt_version: UNSTICK_PROMPT_VERSION,
  model: provider.model,
  ran_at: new Date().toISOString(),
  cases: results.length,
  first_try: count('source', 'model'),
  repaired: count('source', 'repaired'),
  no_answer: count('source', 'fallback') + count('source', 'unreachable'),
  language_match: count('languageMatch', true),
  slowest_ms: Math.max(...results.map((r) => Number(r.aiLatencyMs))),
};
console.log('\n', summary);

const file = `docs/eval/results/${UNSTICK_PROMPT_VERSION}_${provider.model}_${summary.ran_at.replace(/[:.]/g, '-')}.json`;
await Deno.writeTextFile(file, JSON.stringify({ summary, results }, null, 2) + '\n');
console.log(`Written to ${file}`);
