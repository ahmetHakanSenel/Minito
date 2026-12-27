import en from '../../../lib/i18n/locales/en.json';
import tr from '../../../lib/i18n/locales/tr.json';
import { normalizeSteps } from '../../../lib/breakdownSteps';

describe.each([
  ['English', en],
  ['Turkish', tr],
])('the example tasks in %s', (_, locale) => {
  it.each(locale.examples.tasks.map((task) => [task.title, task] as const))(
    '"%s" is a whole plan with an easy way in',
    (_title, task) => {
      const steps = normalizeSteps(task.steps);
      expect(steps).toHaveLength(task.steps.length);
      expect(steps.length).toBeGreaterThanOrEqual(3);
      expect(steps.length).toBeLessThanOrEqual(5);
      for (const step of steps) {
        expect(step.instruction).not.toBe('');
        expect(step.estimatedMinutes).not.toBeNull();
        expect(step.difficulty).not.toBeNull();
      }
      expect(steps[0].difficulty).toBe('easy');
      expect(steps[0].estimatedMinutes).toBeLessThanOrEqual(3);
      expect(task.empathyBridge && task.firstStepHook && task.stoppingPoint).toBeTruthy();
    }
  );
});

it('offers the same plans in both languages', () => {
  const shape = (locale: typeof en) =>
    locale.examples.tasks.map((task) =>
      task.steps.map((step) => [step.estimatedMinutes, step.difficulty])
    );
  expect(shape(tr)).toEqual(shape(en));
});
