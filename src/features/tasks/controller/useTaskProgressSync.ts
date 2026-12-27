import { useCallback, useRef } from 'react';
import type { BreakdownStep } from '../../../lib/breakdownSteps';
import { taskRepository } from '../../../repositories/taskRepository';

/**
 * Best-effort sync: the focus flow must never stall or fail because of the network.
 *
 * `lastSynced` is what the server is known to have, so it moves only once a write has landed.
 * Moving it when the write was sent meant a write lost to a dead connection — the normal state of
 * a phone someone has left to go and do the step — was never sent again. Sending the same count
 * twice is harmless, because the repository only ever moves progress forward.
 *
 * `unsavedSteps` works the same way for a plan that changed. The steps go first, because progress
 * counted on the new plan means nothing next to the old one. A resumed session passes its steps in:
 * whether they reached the server before the app was closed is not known.
 */
export function useTaskProgressSync(
  taskId: string | undefined,
  initialCompletedCount: number,
  resumedSteps: BreakdownStep[] | null = null
) {
  const lastSynced = useRef(initialCompletedCount);
  const unsavedSteps = useRef(resumedSteps);

  const saveSteps = useCallback(async (id: string) => {
    const steps = unsavedSteps.current;
    if (!steps) return;
    await taskRepository.updateSteps(id, steps);
    // Unless the plan changed again while this was on its way.
    if (unsavedSteps.current === steps) unsavedSteps.current = null;
  }, []);

  const syncProgress = useCallback(
    (completedCount: number) => {
      if (!taskId || completedCount <= lastSynced.current) {
        return;
      }
      saveSteps(taskId)
        .then(() => taskRepository.recordProgress(taskId, completedCount))
        .then(() => {
          lastSynced.current = Math.max(lastSynced.current, completedCount);
        })
        .catch((error) => console.warn('Failed to sync task progress:', error));
    },
    [saveSteps, taskId]
  );

  const syncSteps = useCallback(
    (steps: BreakdownStep[]) => {
      unsavedSteps.current = steps;
      if (!taskId) {
        return;
      }
      saveSteps(taskId).catch((error) => console.warn('Failed to sync changed steps:', error));
    },
    [saveSteps, taskId]
  );

  const markCompleted = useCallback(
    (totalSteps: number) => {
      if (!taskId) {
        return;
      }
      lastSynced.current = totalSteps;
      saveSteps(taskId)
        .then(() => taskRepository.markCompleted(taskId, totalSteps))
        .catch((error) => console.warn('Failed to mark task completed:', error));
    },
    [saveSteps, taskId]
  );

  return { syncProgress, syncSteps, markCompleted };
}
