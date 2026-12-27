import type { BreakdownStep } from '../../../lib/breakdownSteps';
import { replaceStep, shiftCompleted } from '../replaceStep';

const step = (id: string): BreakdownStep => ({
  id,
  title: id,
  instruction: '',
  estimatedMinutes: null,
  difficulty: null,
});
const ids = (steps: BreakdownStep[]) => steps.map(({ id }) => id);

describe('replaceStep', () => {
  const plan = [step('step-1'), step('step-2'), step('step-3')];
  const smaller = [step('step-1'), step('step-2')];

  it('puts the smaller steps where the old one was, with ids of their own', () => {
    const changed = replaceStep(plan, 1, smaller);
    expect(ids(changed)).toEqual(['step-1', 'step-2.1', 'step-2.2', 'step-3']);
    // Stuck again, on one of the smaller ones.
    expect(ids(replaceStep(changed, 1, smaller))).toEqual([
      'step-1',
      'step-2.1.1',
      'step-2.1.2',
      'step-2.2',
      'step-3',
    ]);
  });

  it('leaves the plan alone when there is nothing to put in', () => {
    expect(replaceStep(plan, 1, [])).toBe(plan);
    expect(replaceStep(plan, 9, smaller)).toBe(plan);
  });
});

describe('shiftCompleted', () => {
  it('moves later steps along and forgets the one that was replaced', () => {
    expect([...shiftCompleted(new Set([0, 1, 2]), 1, 3)]).toEqual([0, 4]);
  });
});
