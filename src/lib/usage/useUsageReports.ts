import { useEffect } from 'react';
import { AppState } from 'react-native';
import { sendUsage, trackUsage } from './usageEvents';

/** Coming back sooner than this is the same visit: someone went to do the step. */
export const SAME_VISIT_MS = 30 * 60 * 1000;

/** Notes each visit of whoever is signed in, and sends what is waiting as they come and go. */
export function useUsageReports(userId: string | null): void {
  useEffect(() => {
    if (!userId) return undefined;
    let leftAt: number | null = null;
    const visit = () => trackUsage('app_opened').then(sendUsage);
    void visit();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        leftAt = Date.now();
        void sendUsage();
      } else if (state === 'active' && leftAt !== null) {
        const isNewVisit = Date.now() - leftAt >= SAME_VISIT_MS;
        leftAt = null;
        void (isNewVisit ? visit() : sendUsage());
      }
    });
    return () => subscription.remove();
  }, [userId]);
}
