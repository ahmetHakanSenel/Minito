import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StatusBar } from 'react-native';
import { SafeArea } from '../src/components/layout/SafeArea';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { ZoomIn, FadeIn } from 'react-native-reanimated';
import { SuccessIcon } from '../src/components';
import { BreakdownFeedback } from '../src/features/tasks/ui/BreakdownFeedback';
import { goHome } from '../src/lib/ui/navigation';

const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedText = Animated.createAnimatedComponent(Text);

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function SuccessScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{
    totalSteps: string;
    input: string;
    requestId?: string;
    example?: string;
  }>();
  // A malformed param must not reach the copy as "NaN steps".
  const totalSteps = Number.parseInt(params.totalSteps ?? '', 10) || 0;

  // Not the same sentence every time, and none of them a cheer: it says what is true now.
  const lines = t('success.lines', { returnObjects: true }) as string[];
  const [pick] = useState(() => Math.random());
  const line = lines[Math.floor(pick * lines.length)];

  const handleGoHome = () => {
    goHome(router);
  };

  return (
    <SafeArea
      style={{ flex: 1, backgroundColor: 'transparent', zIndex: 10 }}
      edges={['top', 'bottom']}
    >
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingTop: 40,
          // The sound button can be scrolled clear of.
          paddingBottom: 80,
        }}
      >
        <View className="items-center px-6">
          {/* The mark arrives first; the rest follows quickly, so the way on is never kept waiting */}
          <AnimatedView
            entering={ZoomIn.springify().damping(12).mass(0.8).stiffness(150)}
            style={{ marginBottom: 48 }}
          >
            <SuccessIcon />
          </AnimatedView>

          {/* Motivational text - Fades in after icon */}
          <AnimatedText
            entering={FadeIn.delay(60).duration(220)}
            className="text-textMain text-3xl font-bold text-center mb-4"
            accessibilityRole="header"
          >
            {line}
          </AnimatedText>
          {params.input && totalSteps > 0 ? (
            <AnimatedText
              entering={FadeIn.delay(120).duration(220)}
              className="text-textMuted text-lg text-center"
            >
              {t('success.subtitle', { count: totalSteps, title: params.input })}
            </AnimatedText>
          ) : null}

          <AnimatedView entering={FadeIn.delay(180).duration(220)} style={{ marginTop: 32 }}>
            <TouchableOpacity
              onPress={handleGoHome}
              className="bg-primary rounded-2xl py-4 px-8 mb-8"
              accessibilityRole="button"
            >
              <Text className="text-white text-lg font-semibold">
                {t(params.example ? 'success.writeOwn' : 'success.breakAnother')}
              </Text>
            </TouchableOpacity>
          </AnimatedView>

          {/* The quietest possible moment to ask whether the plan actually fit. */}
          <BreakdownFeedback requestId={params.requestId} />
        </View>
      </ScrollView>
    </SafeArea>
  );
}
