import { breakTask } from '../../lib/api/breakTask';
import { FallbackReason } from '../../safety';
import { TITLE_LIMITS } from './model';

export type SubtaskSuggestions =
  | { status: 'ready'; titles: string[] }
  /** Self-harm in the text: the person is shown crisis support, whatever they came to do. */
  | { status: 'crisis' }
  | { status: 'refused' }
  /** The person has not allowed AI; nothing was sent. */
  | { status: 'needsConsent' }
  /** Out of plans for now. */
  | { status: 'limited' }
  | { status: 'unavailable' };

/**
 * First steps for a project, from the same model and under the same limits as a plan.
 *
 * Ready-made steps count as unavailable here. On the home screen they get someone moving; in a
 * project they would only be filler that has to be deleted again.
 */
export async function suggestSubtasks(projectTitle: string): Promise<SubtaskSuggestions> {
  const result = await breakTask(projectTitle);
  if (!result.success) {
    switch (result.fallbackReason) {
      case FallbackReason.CONTENT_FLAGGED:
        // As on the home screen: a server too old to say counts as a crisis.
        return { status: result.crisis === false ? 'refused' : 'crisis' };
      case FallbackReason.RATE_DOWN:
        return { status: 'limited' };
      default:
        return { status: 'unavailable' };
    }
  }
  if (result.source === 'withheld') return { status: 'needsConsent' };
  if (result.source === 'offline' || result.source === 'fallback') {
    return { status: 'unavailable' };
  }
  const titles = result.steps.map((step) => step.title.trim().slice(0, TITLE_LIMITS.task));
  return { status: 'ready', titles: [...new Set(titles)].filter(Boolean) };
}
