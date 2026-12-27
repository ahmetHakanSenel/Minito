import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useCaps } from '../../lib/i18n/caps';

/** One question and its answer. Every part of the insights page sits on the same surface. */
export function InsightCard({ title, children }: { title: string; children: ReactNode }) {
  const caps = useCaps();
  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        {caps(title)}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    padding: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  title: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.2,
    marginBottom: 16,
  },
});
