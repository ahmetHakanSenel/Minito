import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Reads a message out as it appears, for someone who cannot see it. Android does this for a view
 * with `accessibilityLiveRegion`, which iOS does not know, so the view needs that as well.
 */
export function useAnnounce(message: string | null): void {
  useEffect(() => {
    if (message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
