import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Canvas,
  Circle,
  Group,
  Paint,
  Blur,
  ColorMatrix,
  RadialGradient,
  vec,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  useDerivedValue,
  useFrameCallback,
  withTiming,
  Easing,
  useReducedMotion,
} from 'react-native-reanimated';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LIVING AURA ORB
//
// A single-cell organism made of three metaballs. The gooey merge is
// produced the correct way: heavy blur + alpha threshold (ColorMatrix)
// applied as a layer over the group. It has one mood and one colour: it
// grows with the time in it and never comments on it.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Amplitudes are kept small enough that the blurred silhouette stays inside
// the canvas: nothing may ever touch its edge, or OLED screens reveal the
// square bounds against true black.
const SPEED = 0.5;
const WOBBLE = 0.05;
const BREATH = 0.05;
const COLORS = ['#8B5CF6', '#6D28D9', '#4C1D95'] as const;
const GROW_MS = 1100;
// Just under a thirtieth of a second, so a frame that arrives a hair early still counts.
const ORB_TICK_MS = 32;

interface LivingAuraOrbProps {
  /** 0 to 1: how much time there is in it. */
  strength: number;
  size?: number;
}

export const LivingAuraOrb: React.FC<LivingAuraOrbProps> = ({ strength, size = 240 }) => {
  const reducedMotion = useReducedMotion();
  const center = size / 2;
  const baseRadius = size * 0.19;
  const amp = size * WOBBLE;

  const clock = useSharedValue(2.4); // non-zero start = pleasing asymmetric pose when static
  const fullness = useSharedValue(0);
  useEffect(() => {
    fullness.value = withTiming(Math.min(1, Math.max(0, strength)), {
      duration: GROW_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [fullness, strength]);

  // Every tick redraws the whole organism, so it ticks 30 times a second even on a 120 Hz screen.
  const pendingMs = useSharedValue(0);
  useFrameCallback((info) => {
    pendingMs.value += info.timeSincePreviousFrame ?? 16;
    if (pendingMs.value < ORB_TICK_MS) return;
    clock.value += (pendingMs.value / 1000) * SPEED;
    pendingMs.value = 0;
  }, !reducedMotion);

  // ── Metaball positions ────────────────────────────────────────────
  const ballAX = useDerivedValue(() => {
    const t = clock.value;
    return center + Math.cos(t * 0.9) * amp + Math.cos(t * 2.33) * amp * 0.4;
  });
  const ballAY = useDerivedValue(() => {
    const t = clock.value;
    return center + Math.sin(t * 1.1) * amp * 0.7 + Math.sin(t * 3.1) * amp * 0.3;
  });
  const ballBRadius = useDerivedValue(
    () => baseRadius * (1 + BREATH * Math.sin(clock.value * 1.7))
  );
  const ballCX = useDerivedValue(() => {
    const t = -clock.value * 0.6 + 2;
    return center + Math.cos(t) * amp * 0.9 + Math.cos(t * 2.7) * amp * 0.35;
  });
  const ballCY = useDerivedValue(() => {
    const t = -clock.value * 0.6 + 2;
    return center + Math.sin(t * 1.2) * amp * 0.6 + Math.sin(t * 2.1) * amp * 0.3;
  });

  // Never small enough to look like a poor result.
  const growth = useDerivedValue(() => [{ scale: 0.8 + 0.2 * fullness.value }]);
  const glowOpacity = useDerivedValue(() => 0.32 + 0.16 * fullness.value);

  // The metaball recipe: blur melts the circles together, then the
  // alpha threshold re-sharpens the union into one organic silhouette
  const gooLayer = (
    <Paint>
      <Blur blur={size * 0.075} />
      <ColorMatrix matrix={[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 24, -11]} />
    </Paint>
  );

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Canvas style={{ width: size, height: size }}>
        {/* Ambient glow — radial gradient that hits zero alpha at r=0.48*size,
            safely inside the canvas, so no square edge can ever appear */}
        <Circle cx={center} cy={center} r={size * 0.48} opacity={glowOpacity}>
          <RadialGradient
            c={vec(center, center)}
            r={size * 0.48}
            // Exactly zero before the canvas edge. A blurred circle's tail would clip at the
            // bounds and lift the whole square's black level, which OLED screens show.
            colors={[COLORS[0], COLORS[0], 'transparent']}
            positions={[0, 0.22, 1]}
          />
        </Circle>

        {/* The organism */}
        <Group layer={gooLayer} origin={vec(center, center)} transform={growth}>
          <Circle cx={ballAX} cy={ballAY} r={baseRadius * 1.05} color={COLORS[0]} />
          <Circle cx={center} cy={center} r={ballBRadius} color={COLORS[1]} />
          <Circle cx={ballCX} cy={ballCY} r={baseRadius * 0.85} color={COLORS[2]} />
        </Group>

        {/* Specular highlight for depth */}
        <Group>
          <Blur blur={size * 0.05} />
          <Circle
            cx={center - size * 0.07}
            cy={center - size * 0.09}
            r={baseRadius * 0.4}
            color="white"
            opacity={0.14}
          />
        </Group>
      </Canvas>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
