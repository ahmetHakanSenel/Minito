import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearStepTimer,
  loadStepTimer,
  saveStepTimer,
  type StepClock,
} from '../../../lib/focus/stepTimer';

/**
 * Keeps the timer of the current step alive outside the screen. Leaving the plan keeps it going;
 * moving to another step ends it.
 *
 * `stepKey` tells steps apart on this screen, `step` is what the saved timer is recognised by.
 */
export function useStepTimer(
  plan: { taskId?: string; input: string },
  stepKey: string,
  step: string,
  onRestored: () => void
) {
  const { taskId, input } = plan;
  const [restored, setRestored] = useState<{ stepKey: string; clock: StepClock } | null>(null);
  const [isLoaded, setLoaded] = useState(false);

  useEffect(() => {
    let isActive = true;
    loadStepTimer({ taskId, input }, step)
      .catch(() => null)
      .then((clock) => {
        if (!isActive) return;
        if (clock) {
          setRestored({ stepKey, clock });
          onRestored();
        }
        setLoaded(true);
      });
    return () => {
      isActive = false;
    };
    // Once: only the step the plan opens on can have a timer from before.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shownKey = useRef(stepKey);
  useEffect(() => {
    if (shownKey.current === stepKey) return;
    shownKey.current = stepKey;
    void clearStepTimer().catch(() => {});
  }, [stepKey]);

  const handleClock = useCallback(
    (clock: StepClock | null) => {
      if (clock) {
        void saveStepTimer({ taskId, input }, step, clock).catch(() => {});
        return;
      }
      setRestored(null);
      void clearStepTimer().catch(() => {});
    },
    [taskId, input, step]
  );

  return {
    /** Until this is known, a timer drawn on the step might have to jump to where it was. */
    isLoaded,
    restored: restored?.stepKey === stepKey ? restored.clock : undefined,
    handleClock,
  };
}
