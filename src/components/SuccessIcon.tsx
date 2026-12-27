import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { SoftGlow } from './SoftGlow';

/** The mark over something finished, a session or a whole plan: a tick in the logo star's light. */
export function SuccessIcon({ size = 64 }: { size?: number }) {
  return (
    <View style={styles.container}>
      <SoftGlow color="#E8B96A" intensity={0.55} spread={size * 0.9} />
      <Check size={size} color="#FFFFFF" strokeWidth={1.5} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
