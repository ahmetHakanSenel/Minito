import type {
  BreakdownContent,
  ReadyMadeReason,
  TaskBreakdown,
} from '../../repositories/taskRepository';

export type FocusLaunchOptions = {
  taskId?: string;
  resumeStepIndex?: number;
  requestId?: string;
  /** Set when the steps are general ones, so the focus screen can say so, and why. */
  readyMadeReason?: ReadyMadeReason;
  /** One of the app's own examples: finishing it is the moment to ask for a task of theirs. */
  isExample?: boolean;
};

/** The focus route for a breakdown. Shared by every screen that can start one. */
export function focusRoute(
  content: BreakdownContent,
  { taskId, resumeStepIndex, requestId, readyMadeReason, isExample }: FocusLaunchOptions = {}
) {
  return {
    pathname: '/focus' as const,
    params: {
      steps: JSON.stringify(content.steps),
      input: content.title,
      empathyBridge: content.empathyBridge ?? '',
      firstStepHook: content.firstStepHook ?? '',
      ...(content.stoppingPoint ? { stoppingPoint: content.stoppingPoint } : {}),
      ...(requestId ? { requestId } : {}),
      ...(taskId ? { taskId } : {}),
      ...(readyMadeReason ? { readyMadeReason } : {}),
      ...(isExample ? { example: '1' } : {}),
      ...(resumeStepIndex !== undefined ? { resumeStepIndex: String(resumeStepIndex) } : {}),
    },
  };
}

/**
 * How a saved breakdown reopens. A finished one replays from the start and leaves its recorded
 * progress alone; an unfinished one picks up at the first step not yet done.
 */
export function historyRoute(item: TaskBreakdown) {
  if (item.completedAt !== null) {
    return focusRoute(item);
  }
  const resumeStepIndex =
    item.completedStepCount > 0
      ? Math.min(item.completedStepCount, item.steps.length - 1)
      : undefined;
  return focusRoute(item, { taskId: item.id, resumeStepIndex });
}
