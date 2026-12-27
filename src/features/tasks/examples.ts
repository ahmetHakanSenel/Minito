import type { TFunction } from 'i18next';
import { normalizeSteps } from '../../lib/breakdownSteps';
import type { BreakdownContent } from '../../repositories/taskRepository';

export type ExampleTask = { content: BreakdownContent; minutes: number };

type ExampleText = Omit<BreakdownContent, 'steps'> & { steps: unknown };

/**
 * Three real tasks for someone who has just arrived. They open at once: written by hand and kept
 * in the app, so the first small step needs no wait, no connection and no decision about AI.
 */
export function exampleTasks(t: TFunction): ExampleTask[] {
  const texts = t('examples.tasks', { returnObjects: true });
  if (!Array.isArray(texts)) return [];
  return (texts as ExampleText[]).map((text) => {
    const steps = normalizeSteps(text.steps);
    return {
      content: { ...text, steps },
      minutes: steps.reduce((sum, step) => sum + (step.estimatedMinutes ?? 0), 0),
    };
  });
}
