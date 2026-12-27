import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const OPEN_MS = 200;
const CLOSE_MS = 140;

/**
 * Drives a surface that is always mounted and merely shown: 0 hidden, 1 shown.
 *
 * Building a panel on the tap that opens it is what made taps feel late: the phone vibrated, then
 * spent a noticeable moment creating views. The curve starts fast for the same reason, so the
 * first frame after the tap already shows movement.
 */
export function useReveal(visible: boolean): Animated.Value {
  const [progress] = useState(() => new Animated.Value(0));
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: reducedMotion ? 0 : visible ? OPEN_MS : CLOSE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reducedMotion, visible]);

  return progress;
}
