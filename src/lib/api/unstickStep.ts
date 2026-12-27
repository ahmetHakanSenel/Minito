import i18n from '../i18n/config';
import { normalizeSteps, type BreakdownStep } from '../breakdownSteps';
import { looksLikeCrisis } from '../../safety';
import { loadAiConsent } from '../storage/aiConsentStore';
import { edgeFunctionUrl, postBreakTask, type StuckReason } from './breakTask';

export type UnstickResult =
  /** `note` is one kind sentence shown with the first of the new steps. */
  | { status: 'ready'; note: string; steps: BreakdownStep[]; source: 'model' | 'local' }
  | { status: 'crisis' };

// Shorter than for a plan. Someone who has just stopped is a moment away from leaving, and the
// phone has steps of its own to offer.
const TIMEOUT_MS = 12_000;
const MIN_STEPS = 2;
const TITLE_MAX = 200;
const INSTRUCTION_MAX = 400;

/** The phone's own way past a step, one for each reason. It keeps the step itself in view. */
function localSteps(step: BreakdownStep, reason: StuckReason): UnstickResult {
  const text = (key: 'note' | 'first' | 'then') => i18n.t(`stuck.local.${reason}.${key}`);
  const instruction = i18n.t('stuck.original', { step: step.title });
  return {
    status: 'ready',
    source: 'local',
    note: text('note'),
    steps: normalizeSteps([
      { id: 'step-1', title: text('first'), instruction, difficulty: 'easy' },
      { id: 'step-2', title: text('then'), instruction, difficulty: 'easy' },
    ]),
  };
}

/**
 * Smaller steps in place of the one someone stopped at, shaped by why they stopped.
 *
 * Never throws and never refuses: no permission, no connection, a limit or a server that predates
 * this request all end in the phone's own steps. An error message is the last thing a person who
 * has just admitted to being stuck should get. Only a crisis answers with something else.
 */
export async function unstickStep(
  task: string,
  step: BreakdownStep,
  reason: StuckReason
): Promise<UnstickResult> {
  const url = edgeFunctionUrl();
  if (!url || !task.trim() || (await loadAiConsent()) !== 'granted') {
    return looksLikeCrisis(task) ? { status: 'crisis' } : localSteps(step, reason);
  }

  try {
    const data = await postBreakTask(
      url,
      {
        input: task.trim(),
        stuck: {
          title: step.title.slice(0, TITLE_MAX),
          instruction: step.instruction.slice(0, INSTRUCTION_MAX),
          reason,
        },
      },
      TIMEOUT_MS
    );
    // As for a plan: a server that does not say counts as a crisis.
    if (data?.fallback_reason === 'CONTENT_FLAGGED' && data.crisis !== false) {
      return { status: 'crisis' };
    }
    const steps = normalizeSteps(data?.unstuck?.steps);
    const note = data?.unstuck?.note;
    if (data?.success && steps.length >= MIN_STEPS) {
      return {
        status: 'ready',
        source: 'model',
        note: typeof note === 'string' ? note.trim() : '',
        steps,
      };
    }
  } catch (error) {
    console.warn('unstickStep API call failed:', error);
  }
  return localSteps(step, reason);
}
