import { useCallback, useEffect, useRef, type RefObject } from 'react';
import {
  Keyboard,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  type View,
} from 'react-native';

const VISIBILITY_MARGIN = 16;
const SETTLE_MS = 300;

/**
 * Scrolls just enough to keep `targetRef` above the keyboard. It re-checks on ScrollView
 * layout because KeyboardAvoidingView shrinks the viewport only after the keyboard event.
 * The view needs `behavior="padding"` on Android too: drawn edge to edge, the window keeps its
 * size under the keyboard, and a ScrollView that did not shrink has nothing to scroll.
 */
export function useKeepAboveKeyboard(
  scrollRef: RefObject<ScrollView | null>,
  targetRef: RefObject<View | null>
) {
  const scrollOffset = useRef(0);
  const keyboardTop = useRef<number | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToTarget = useCallback(() => {
    const top = keyboardTop.current;
    if (top === null) {
      return;
    }
    targetRef.current?.measureInWindow((_x, y, _width, height) => {
      const overlap = y + height + VISIBILITY_MARGIN - top;
      if (overlap > 0) {
        scrollRef.current?.scrollTo({ y: scrollOffset.current + overlap, animated: true });
      }
    });
  }, [scrollRef, targetRef]);

  // Android scrolls to the focused field by itself while the viewport shrinks, and that can cut
  // this scroll short with the button still covered. So it looks once more when all is still.
  const ensureTargetVisible = useCallback(() => {
    scrollToTarget();
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(scrollToTarget, SETTLE_MS);
  }, [scrollToTarget]);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      ensureTargetVisible();
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      keyboardTop.current = null;
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
      if (settleTimer.current) clearTimeout(settleTimer.current);
    };
  }, [ensureTargetVisible]);

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffset.current = event.nativeEvent.contentOffset.y;
  }, []);

  // The content grows too: a longer text or an error above the button would push it back under.
  return { onScroll, onLayout: ensureTargetVisible, onContentSizeChange: ensureTargetVisible };
}
