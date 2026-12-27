import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { SafeArea } from '../src/components/layout/SafeArea';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react-native';
import { useAuth } from '../src/features/auth/controller/AuthContext';
import { exportUserData, UserDataError } from '../src/lib/api/userData';
import { useLeaveAccount } from '../src/features/auth/controller/useLeaveAccount';
import { eraseAccount } from '../src/features/auth/deviceData';
import * as Sharing from 'expo-sharing';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { loadAiConsent, saveAiConsent } from '../src/lib/storage/aiConsentStore';
import { writeExport } from '../src/lib/storage/exportFile';
import { getPreferences, loadPreferences } from '../src/lib/storage/preferencesStore';
import { getFocusSessions } from '../src/lib/stats/sessionStore';
import { setUsageReports } from '../src/lib/usage/usageEvents';
import { useDialog } from '../src/components/feedback/Dialog';
import { haptics } from '../src/lib/ui/haptics';
import { goBack } from '../src/lib/ui/navigation';
import { PRESS_SPRING } from '../src/lib/ui/motion';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

/** One button style for the whole screen. Declared here, not in render, so its press
 * animation keeps its state between renders. */
const Button = ({
  onPress,
  title,
  variant = 'primary',
  loading = false,
  disabled = false,
}: {
  onPress: () => void;
  title: string;
  variant?: 'primary' | 'danger' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
}) => {
  const scale = useSharedValue(1);
  const buttonStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const bgColor =
    variant === 'danger' ? 'bg-red-600' : variant === 'secondary' ? 'bg-white/10' : 'bg-primary';

  return (
    <AnimatedTouchableOpacity
      onPressIn={() => {
        scale.value = withSpring(0.96, PRESS_SPRING);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, PRESS_SPRING);
      }}
      onPress={onPress}
      disabled={disabled || loading}
      className={`${bgColor} rounded-xl py-4 px-6 ${disabled && !loading ? 'opacity-50' : ''}`}
      style={buttonStyle}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color="white" />
      ) : (
        <Text className="text-white text-center font-semibold text-lg">{title}</Text>
      )}
    </AnimatedTouchableOpacity>
  );
};

/** Something the person decides about their data, with what it means underneath. */
const Choice = ({
  title,
  text,
  value,
  onChange,
}: {
  title: string;
  text: string;
  /** Null until it has been read: a switch that shows off and then jumps on says two things. */
  value: boolean | null;
  onChange: (value: boolean) => void;
}) => (
  <View className="bg-surface rounded-2xl p-6 mb-6">
    <View className="flex-row items-center justify-between mb-2">
      <Text className="text-textMain text-base font-medium flex-1 mr-4">{title}</Text>
      {value === null ? null : (
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: 'rgba(255, 255, 255, 0.15)', true: '#8B5CF6' }}
          thumbColor="#FFFFFF"
          accessibilityLabel={title}
        />
      )}
    </View>
    <Text className="text-textMuted text-sm">{text}</Text>
  </View>
);

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function PrivacyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const dialog = useDialog();
  const { user, isGuest, signOut } = useAuth();
  const { leave, isLeaving } = useLeaveAccount();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isAiAllowed, setIsAiAllowed] = useState<boolean | null>(null);
  const [isUsageReported, setIsUsageReported] = useState(getPreferences().usageReports);

  // One way out at a time: the account may be gone before the other has begun.
  const isGoing = deleting || isLeaving;

  useEffect(() => {
    void loadAiConsent().then((answer) => setIsAiAllowed(answer === 'granted'));
  }, []);

  const handleAiConsent = async (isAllowed: boolean) => {
    haptics.tap();
    setIsAiAllowed(isAllowed);
    if (await saveAiConsent(isAllowed ? 'granted' : 'declined')) return;
    // The switch shows what holds, not what was asked for: off would promise that nothing is sent.
    setIsAiAllowed((await loadAiConsent()) === 'granted');
    await dialog.alert({ title: t('common.error'), message: t('aiConsent.saveFailed') });
  };

  const handleUsageReports = async (isOn: boolean) => {
    haptics.tap();
    setIsUsageReported(isOn);
    if (await setUsageReports(isOn).catch(() => false)) return;
    // As above: the switch shows what holds.
    setIsUsageReported((await loadPreferences()).usageReports);
    await dialog.alert({ title: t('common.error'), message: t('aiConsent.saveFailed') });
  };

  const handleExportData = async () => {
    if (!user) {
      await dialog.alert({ title: t('common.error'), message: t('errors.exportFailed') });
      return;
    }

    try {
      setExporting(true);
      haptics.press();

      const data = {
        ...(await exportUserData()),
        // Kept on the phone only, so the server cannot include it.
        this_phone: {
          focus_sessions: await getFocusSessions(),
          ai_consent: await loadAiConsent(),
        },
      };

      if (await Sharing.isAvailableAsync()) {
        // The share sheet speaks for itself. It closes the same way when it is cancelled, so there
        // is no telling here whether the copy went anywhere.
        await Sharing.shareAsync(writeExport(data).uri);
      } else {
        await dialog.alert({ title: t('common.error'), message: t('errors.exportFailed') });
      }
    } catch (error) {
      console.error('Export error:', error);
      haptics.error();
      await dialog.alert({ title: t('common.error'), message: t('errors.exportFailed') });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) {
      await dialog.alert({ title: t('common.error'), message: t('errors.deleteFailed') });
      return;
    }

    const confirmed = await dialog.confirm({
      title: t('privacy.deleteAccount.confirmTitle'),
      message: t('privacy.deleteAccount.confirmMessage'),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      destructive: true,
    });
    if (!confirmed) return;

    try {
      setDeleting(true);
      haptics.commit();

      await eraseAccount(user.id);
      // Past this point the account is gone, whatever happens to the sign-out.
      const isSignedOut = await signOut().then(
        () => true,
        () => false
      );

      haptics.success();
      await dialog.alert({
        title: t('common.success'),
        message: t(
          isSignedOut ? 'privacy.deleteAccount.success' : 'privacy.deleteAccount.stillSignedIn'
        ),
      });
      if (isSignedOut) router.replace('/');
    } catch (error) {
      console.error('Delete error:', error);
      haptics.error();
      await dialog.alert({
        title: t('common.error'),
        // Without an answer from the server there is no knowing whether it was deleted.
        message: t(
          error instanceof UserDataError ? 'errors.deleteFailed' : 'errors.deleteUnconfirmed'
        ),
      });
    } finally {
      setDeleting(false);
    }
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

      <ScrollView className="flex-1">
        {/* Room to scroll the last lines clear of the sound button. */}
        <View className="flex-1 px-6 pb-[100px] pt-2">
          <Text className="text-textMain text-3xl font-bold mb-2" accessibilityRole="header">
            {t('privacy.title')}
          </Text>
          <Text className="text-textMuted text-base mb-8">{t('privacy.subtitle')}</Text>

          {/* User Info */}
          {user && (
            <View className="bg-surface rounded-2xl p-6 mb-6">
              <Text className="text-textMuted text-sm mb-2">{t('privacy.signedInAs')}</Text>
              <Text className="text-textMain text-lg font-semibold mb-1">
                {user.email || t(isGuest ? 'account.guest' : 'dashboard.guest')}
              </Text>
              <Text className="text-textMuted text-xs">
                {t('privacy.userId')}: {user.id.substring(0, 8)}...
              </Text>
            </View>
          )}

          {user && (
            <>
              <Choice
                title={t('aiConsent.setting')}
                text={t('aiConsent.message')}
                value={isAiAllowed}
                onChange={(isAllowed) => void handleAiConsent(isAllowed)}
              />
              <Choice
                title={t('privacy.usage.title')}
                text={t('privacy.usage.text')}
                value={isUsageReported}
                onChange={(isOn) => void handleUsageReports(isOn)}
              />
            </>
          )}

          {/* GDPR Section */}
          <View className="mb-8">
            <Text className="text-textMain text-xl font-semibold mb-4" accessibilityRole="header">
              {t('privacy.gdpr')}
            </Text>

            <View className="bg-surface rounded-2xl p-6 mb-4">
              <Text className="text-textMain text-base font-medium mb-2">
                {t('privacy.exportData.title')}
              </Text>
              <Text className="text-textMuted text-sm mb-4">
                {t('privacy.exportData.description')}
              </Text>
              <Button
                onPress={() => void handleExportData()}
                title={t('privacy.exportData.button')}
                variant="secondary"
                loading={exporting}
                disabled={!user || isGoing}
              />
            </View>

            <View className="bg-surface rounded-2xl p-6">
              <Text className="text-textMain text-base font-medium mb-2">
                {t('privacy.deleteAccount.title')}
              </Text>
              <Text className="text-textMuted text-sm mb-4">
                {t('privacy.deleteAccount.description')}
              </Text>
              <Button
                onPress={() => void handleDeleteAccount()}
                title={t('privacy.deleteAccount.button')}
                variant="danger"
                loading={deleting}
                disabled={!user || isGoing || exporting}
              />
            </View>
          </View>

          {/* Sign Out */}
          {user && (
            <View className="mb-8">
              <Button
                onPress={() => void leave()}
                title={t('privacy.signOut')}
                variant="secondary"
                loading={isLeaving}
                disabled={isGoing || exporting}
              />
            </View>
          )}

          {/* Privacy Notice */}
          <View className="bg-surface/50 rounded-2xl p-6">
            <Text className="text-textMuted text-xs leading-5">
              <Text className="font-semibold">{t('privacy.privacyNotice.title')}</Text>{' '}
              {t('privacy.privacyNotice.text')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeArea>
  );
}
