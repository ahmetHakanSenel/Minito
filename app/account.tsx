import React from 'react';
import { StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { SafeArea } from '../src/components/layout/SafeArea';
import { useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react-native';
import { useDialog } from '../src/components/feedback/Dialog';
import { AuthForm } from '../src/features/auth/ui/AuthForm';
import { haptics } from '../src/lib/ui/haptics';
import { goBack } from '../src/lib/ui/navigation';

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

/** Where a guest turns into an account holder, keeping everything they have made so far. */
export default function AccountScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const dialog = useDialog();

  const handleDone = () => {
    // Signing up takes a moment. Someone who has already left stays where they went.
    if (navigation.isFocused()) goBack(router);
    void dialog.alert({ title: t('account.doneTitle'), message: t('account.doneMessage') });
  };

  return (
    <SafeArea className="flex-1 bg-background" edges={['top']}>
      <StatusBar barStyle="light-content" />
      <View className="flex-row items-center px-2 pt-2">
        <TouchableOpacity
          onPress={() => {
            haptics.tap();
            goBack(router);
          }}
          className="w-[48px] h-[48px] items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
        </TouchableOpacity>
      </View>
      <AuthForm purpose="upgrade" onDone={handleDone}>
        <Text
          className="text-textMain text-3xl font-bold text-center mb-2"
          accessibilityRole="header"
        >
          {t('account.title')}
        </Text>
        <Text className="text-textMuted text-base text-center mb-8">{t('account.subtitle')}</Text>
      </AuthForm>
    </SafeArea>
  );
}
