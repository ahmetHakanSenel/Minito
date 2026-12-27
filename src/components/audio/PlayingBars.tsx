import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { inSteps, wave } from '../../lib/aurora/wave';

const CYCLE_MS = 6000;
// The bars move for as long as a sound plays, which can be hours. Twelve steps a second are
// plenty for something this small, and leave the phone at rest in between.
const STEPS_PER_SECOND = 12;
// Different speeds keep the bars out of lockstep, which would read as mechanical.
const BARS = [
  { rest: 0.45, repeats: 7 },
  { rest: 0.6, repeats: 5 },
  { rest: 0.4, repeats: 8 },
];

type PlayingBarsProps = {
  height: number;
  /** False while nobody can see them, so they cost nothing. */
  moving: boolean;
};

/** Three small bars that mark the sound now playing. */
export function PlayingBars({ height, moving }: PlayingBarsProps) {
  const reducedMotion = useReducedMotion();
  const [{ beat, scales }] = useState(() => {
    const value = new Animated.Value(0);
    return {
      beat: value,
      scales: BARS.map(({ rest, repeats }) => value.interpolate(wave(rest, 1, { repeats }))),
    };
  });

  useEffect(() => {
    if (!moving || reducedMotion) return undefined;
    // The native driver, for the reason given in AuroraBackground: this one never ends either.
    const loop = Animated.loop(
      Animated.timing(beat, {
        toValue: 1,
        duration: CYCLE_MS,
        easing: inSteps(CYCLE_MS, STEPS_PER_SECOND),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [beat, moving, reducedMotion]);

  return (
    <View style={[styles.row, { height }]}>
      {scales.map((scaleY, index) => (
        <Animated.View key={index} style={[styles.bar, { height, transform: [{ scaleY }] }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
});
