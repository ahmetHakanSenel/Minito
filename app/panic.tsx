import React from 'react';
import { View, StatusBar, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react-native';
import { PanicKit } from '../src/components';
import { PanicKit as PanicKitType } from '../src/safety/emergencyService';
import { FallbackReason } from '../src/safety';
import { haptics } from '../src/lib/ui/haptics';
import { goBack } from '../src/lib/ui/navigation';

/**
 * Panic screen content is always rendered from the device's own locale.
 * The server only signals the CONTENT_FLAGGED reason — it never ships
 * copy, so an English user can never receive Turkish crisis text.
 */
export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function PanicScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const close = () => {
    haptics.tap();
    goBack(router);
  };

  const panicKit: PanicKitType = {
    reason: FallbackReason.CONTENT_FLAGGED,
    headline: t('panic.headline'),
    tone: 'calm',
    steps: [
      {
        id: 'pause',
        title: t('panic.steps.pause.title'),
        body: t('panic.steps.pause.body'),
      },
      {
        id: 'grounding',
        title: t('panic.steps.grounding.title'),
        body: t('panic.steps.grounding.body'),
      },
      {
        id: 'support',
        title: t('panic.steps.support.title'),
        body: t('panic.steps.support.body'),
      },
    ],
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" />
      {/* iOS has no back button, and a screen nobody can leave is no help to someone in distress. */}
      <View className="flex-row justify-end px-2 pt-2">
        <TouchableOpacity
          onPress={close}
          className="w-[48px] h-[48px] items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        >
          <X size={24} color="#FFFFFF" strokeWidth={2} />
        </TouchableOpacity>
      </View>
      {/* NO ADS ALLOWED in Panic Kit screen - Core Law */}
      <PanicKit panicKit={panicKit} />
    </SafeAreaView>
  );
}
