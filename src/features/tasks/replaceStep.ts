import type { BreakdownStep } from '../../lib/breakdownSteps';

/** The plan with smaller steps where `index` was. Their ids grow from the id of the old step. */
export function replaceStep(
  steps: BreakdownStep[],
  index: number,
  smaller: BreakdownStep[]
): BreakdownStep[] {
  const replaced = steps[index];
  if (!replaced || smaller.length === 0) return steps;
  return [
    ...steps.slice(0, index),
    ...smaller.map((step, n) => ({ ...step, id: `${replaced.id}.${n + 1}` })),
    ...steps.slice(index + 1),
  ];
}

/**
 * Finished steps after the plan grew at `index`. Later ones move along with their steps. The
 * replaced one is dropped: someone who went back and got stuck has not done it.
 */
export function shiftCompleted(
  completed: ReadonlySet<number>,
  index: number,
  replacedBy: number
): Set<number> {
  return new Set(
    [...completed]
      .filter((done) => done !== index)
      .map((done) => (done > index ? done + replacedBy - 1 : done))
  );
}
