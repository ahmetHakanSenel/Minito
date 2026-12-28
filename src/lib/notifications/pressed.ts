import { notifications } from './native';
import { REMINDER_ID } from './reminder';
import { STEP_ID } from './sessionEnd';

/**
 * Calls back when a notification about an unfinished plan is pressed, also when that press is what
 * started the app: its reminder, or the end of the time set for one of its steps.
 */
export function onPlanNotificationPressed(
  callback: (kind: 'reminder' | 'step') => void
): () => void {
  const api = notifications();
  if (!api) return () => {};
  const handle = (id: string | undefined) => {
    if (id !== REMINDER_ID && id !== STEP_ID) return;
    // Otherwise the same press would be answered again the next time a screen asks.
    api.clearLastNotificationResponse();
    callback(id === REMINDER_ID ? 'reminder' : 'step');
  };
  handle(api.getLastNotificationResponse()?.notification.request.identifier);
  const subscription = api.addNotificationResponseReceivedListener((response) =>
    handle(response.notification.request.identifier)
  );
  return () => subscription.remove();
}
