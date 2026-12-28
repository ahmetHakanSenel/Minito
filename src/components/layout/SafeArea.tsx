import React from 'react';
import { View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type SafeAreaProps = ViewProps & { edges: readonly ('top' | 'bottom')[] };

/**
 * A screen kept clear of the status bar and the system's strip at the bottom. The library has a
 * SafeAreaView of its own, but on Android that one works its padding out natively after the first
 * layout, and now and then never does: a screen then opens with its title under the clock. The
 * insets read here are already known when the screen is first drawn.
 */
export function SafeArea({ edges, style, ...rest }: SafeAreaProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      {...rest}
      style={[
        style,
        edges.includes('top') && { paddingTop: insets.top },
        edges.includes('bottom') && { paddingBottom: insets.bottom },
      ]}
    />
  );
}
