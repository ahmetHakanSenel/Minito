import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { AudioTrack } from '../../context';
import { PlayingBars } from './PlayingBars';

/** A sine from edge to edge of the 48-unit square, drawn as smooth half waves. */
function sine(y: number, height: number, halfWave: number, start = 0): string {
  let path = `M${start} ${y}`;
  for (let x = start, up = true; x < 48; x += halfWave, up = !up) {
    const peak = y + (up ? -height : height);
    path += ` C${x + halfWave * 0.36} ${peak} ${x + halfWave * 0.64} ${peak} ${x + halfWave} ${y}`;
  }
  return path;
}

type Line = { d: string; opacity: number; width?: number };
const lines = (...paths: Line[]) =>
  paths.map(({ d, opacity, width = 1.6 }) => (
    <Path key={d} d={d} strokeOpacity={opacity} strokeWidth={width} />
  ));
const rings = (cx: number, cy: number, radii: number[]) =>
  radii.map((r, index) => (
    <Circle key={`${cx}-${r}`} cx={cx} cy={cy} r={r} strokeOpacity={0.9 - index * 0.25} />
  ));

/** One drawing per sound, each a picture of what is heard. */
const DRAWINGS: Record<string, React.ReactNode> = {
  // Low and even: long, heavy swells that settle towards the bottom.
  deep_brown: lines(
    { d: sine(20, 3, 24), opacity: 0.3, width: 1.6 },
    { d: sine(27, 3, 24), opacity: 0.55, width: 2.2 },
    { d: sine(35, 3, 24), opacity: 0.9, width: 3 }
  ),
  // Drifting: horizons rising one behind another.
  infinite_drift: rings(24, 46, [16, 24, 32]),
  // Water finding its way down.
  rushing_river: lines(
    { d: 'M13 0 C5 14 23 22 15 34 C12 39 11 44 12 48', opacity: 0.45 },
    { d: 'M23 0 C15 14 33 22 25 34 C22 39 21 44 22 48', opacity: 0.95, width: 2 },
    { d: 'M33 0 C25 14 43 22 35 34 C32 39 31 44 32 48', opacity: 0.45 }
  ),
  // One slow wave, and its echo.
  theta_focus: lines(
    { d: sine(24, 13, 24), opacity: 0.95, width: 2 },
    { d: sine(24, 13, 24, -8), opacity: 0.35 }
  ),
  // Two tones, one for each ear, and the beat where they meet.
  slow_binaural: (
    <>
      {rings(18, 24, [10, 16])}
      {rings(30, 24, [10, 16])}
    </>
  ),
  // A steady beat spreading out.
  ambient_pulse: (
    <>
      <Circle cx={24} cy={24} r={3} fill="#FFFFFF" stroke="none" />
      {rings(24, 24, [9, 15, 21])}
    </>
  ),
  // Strings, struck at different lengths.
  modern_classical: lines(
    { d: 'M12 17 V31', opacity: 0.5, width: 2 },
    { d: 'M18 11 V37', opacity: 0.75, width: 2 },
    { d: 'M24 15 V33', opacity: 0.95, width: 2 },
    { d: 'M30 9 V39', opacity: 0.75, width: 2 },
    { d: 'M36 19 V29', opacity: 0.5, width: 2 }
  ),
};

type SoundArtProps = {
  track: AudioTrack;
  size: number;
  radius: number;
  isPlaying: boolean;
  /** Whether the art is on screen at all; a hidden list must not animate. */
  onScreen?: boolean;
};

/** A sound's cover. While it plays, the drawing steps back behind the moving bars. */
export function SoundArt({ track, size, radius, isPlaying, onScreen = true }: SoundArtProps) {
  // Gradient ids share one namespace, and useId's colons are not valid in a url() reference.
  const id = `sound${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <View style={[styles.art, { width: size, height: size, borderRadius: radius }]}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={track.color} stopOpacity={0.95} />
            <Stop offset="1" stopColor={track.color} stopOpacity={0.4} />
          </LinearGradient>
        </Defs>
        <Rect width={48} height={48} fill={`url(#${id})`} />
        <G
          stroke="#FFFFFF"
          strokeWidth={1.6}
          strokeLinecap="round"
          fill="none"
          opacity={isPlaying ? 0.22 : 0.9}
        >
          {DRAWINGS[track.id]}
        </G>
      </Svg>
      {isPlaying && (
        <View style={styles.bars}>
          <PlayingBars height={size * 0.36} moving={onScreen} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  art: {
    overflow: 'hidden',
    backgroundColor: '#0B0B14',
  },
  bars: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
