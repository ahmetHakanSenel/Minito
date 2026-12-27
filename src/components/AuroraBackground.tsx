import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';
import { useReducedMotion } from 'react-native-reanimated';
import { usePathname } from 'expo-router';
import { useAuroraContext } from '../lib/aurora';
import { DRIFT_CYCLE_MS, DRIFT_STEPS_PER_SECOND, inSteps, wave } from '../lib/aurora/wave';

const PULSE_CYCLE_MS = 2400;

/**
 * React Native's own animations on purpose, not Reanimated's: with the native driver they set the
 * view's opacity and position directly. Reanimated commits a new view tree for each step, which is
 * fine for a gesture and far too much for something that never ends.
 */
function createLights() {
  const drift = new Animated.Value(0);
  const pulse = new Animated.Value(0);
  const pulseStrength = new Animated.Value(0);

  const opacity = (breath: ReturnType<typeof wave>, peak: number) =>
    Animated.add(
      drift.interpolate(breath),
      Animated.multiply(pulseStrength, pulse.interpolate(wave(0, peak)))
    );

  return {
    drift,
    pulse,
    pulseStrength,
    primaryStyle: {
      opacity: opacity(wave(0.32, 0.48, { repeats: 2 }), 0.24),
      transform: [
        { translateX: drift.interpolate(wave(0, 30)) },
        { translateY: drift.interpolate(wave(0, 25, { offset: 0.92 })) },
        { scale: 1.08 },
      ],
    },
    anchorStyle: {
      opacity: opacity(wave(0.28, 0.42, { repeats: 2, offset: 0.88 }), 0.2),
      transform: [
        { translateX: drift.interpolate(wave(0, -28, { offset: 0.86 })) },
        { translateY: drift.interpolate(wave(0, -22, { offset: 0.8 })) },
        { scale: 1.08 },
      ],
    },
  };
}

export const AuroraBackground: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const { isCompletionPulse } = useAuroraContext();
  const reducedMotion = useReducedMotion();
  // The timer covers it with solid black, possibly for hours: nothing should move under there.
  const isCovered = usePathname() === '/timer';
  const [{ drift, pulse, pulseStrength, primaryStyle, anchorStyle }] = useState(createLights);

  // The slow drift and breathing, always on.
  useEffect(() => {
    if (reducedMotion || isCovered) return undefined;
    const loop = Animated.loop(
      Animated.timing(drift, {
        toValue: 1,
        duration: DRIFT_CYCLE_MS,
        easing: inSteps(DRIFT_CYCLE_MS, DRIFT_STEPS_PER_SECOND),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [drift, reducedMotion, isCovered]);

  // A finished plan makes the light pulse faster. It fades in and out over the breathing.
  useEffect(() => {
    if (!isCompletionPulse || reducedMotion) return undefined;
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: PULSE_CYCLE_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const fade = (toValue: number) =>
      Animated.timing(pulseStrength, { toValue, duration: 500, useNativeDriver: true });
    loop.start();
    fade(1).start();
    return () => {
      fade(0).start(() => loop.stop());
    };
  }, [isCompletionPulse, pulse, pulseStrength, reducedMotion]);

  const blobSize = {
    width: width * 0.9,
    height: height * 0.9,
  };

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Deep Void Base - NOT pure black */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Rect width={width} height={height} fill="#050510" />
      </Svg>

      {/* Primary Blob (Violet/Purple) - Top-Left, bleeding in from off-screen */}
      <Animated.View
        style={[
          styles.cluster,
          {
            left: -width * 0.45,
            top: -height * 0.15,
            width: blobSize.width,
            height: blobSize.height,
          },
          primaryStyle,
        ]}
      >
        <Svg width="100%" height="100%">
          <Defs>
            {/*
              Centred at 50%/50% with r=50% so the last (fully transparent)
              stop lands exactly on the rect boundary. Any off-centre centre
              or larger radius leaves residual opacity along the near edges,
              which reads as a hard line against true black on OLED.
            */}
            <RadialGradient id="primary1" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#A78BFA" stopOpacity="0.50" />
              <Stop offset="45%" stopColor="#8B5CF6" stopOpacity="0.22" />
              <Stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="primary2" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.34" />
              <Stop offset="55%" stopColor="#A78BFA" stopOpacity="0.14" />
              <Stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#primary1)" />
          <Rect width="100%" height="100%" fill="url(#primary2)" />
        </Svg>
      </Animated.View>

      {/* Anchor Blob (Dark Blue) - Bottom-Right */}
      <Animated.View
        style={[
          styles.cluster,
          {
            right: -width * 0.45,
            bottom: -height * 0.15,
            width: blobSize.width,
            height: blobSize.height,
          },
          anchorStyle,
        ]}
      >
        <Svg width="100%" height="100%">
          <Defs>
            {/* Same rule as the primary blob: fade must complete on the edge */}
            <RadialGradient id="anchor1" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#3B82F6" stopOpacity="0.40" />
              <Stop offset="45%" stopColor="#2563EB" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#1E40AF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="anchor2" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#60A5FA" stopOpacity="0.28" />
              <Stop offset="55%" stopColor="#3B82F6" stopOpacity="0.12" />
              <Stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#anchor1)" />
          <Rect width="100%" height="100%" fill="url(#anchor2)" />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  cluster: {
    position: 'absolute',
    zIndex: 0,
  },
});
