import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Reads a message out as it appears, for someone who cannot see it.
 *
 * `accessibilityLiveRegion` does not do this for a view that arrives together with its text:
 * Android only speaks of a change inside one that was there before, and iOS does not know it. So
 * the view must not have it as well, or a text that does change is read twice.
 */
export function useAnnounce(message: string | null): void {
  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
