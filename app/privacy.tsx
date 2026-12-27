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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react-native';
import { useAuth } from '../src/features/auth/controller/AuthContext';
import { deleteUserAccount, exportUserData } from '../src/lib/api/userData';
import { useLeaveAccount } from '../src/features/auth/controller/useLeaveAccount';
import { clearDeviceData } from '../src/features/auth/deviceData';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { loadAiConsent, saveAiConsent } from '../src/lib/storage/aiConsentStore';
import { getPreferences } from '../src/lib/storage/preferencesStore';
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
      className={`${bgColor} rounded-xl py-4 px-6 mb-4`}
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
  value: boolean;
  onChange: (value: boolean) => void;
}) => (
  <View className="bg-surface rounded-2xl p-6 mb-6">
    <View className="flex-row items-center justify-between mb-2">
      <Text className="text-textMain text-base font-medium flex-1 mr-4">{title}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: 'rgba(255, 255, 255, 0.15)', true: '#8B5CF6' }}
        thumbColor="#FFFFFF"
        accessibilityLabel={title}
      />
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
  const [isAiAllowed, setIsAiAllowed] = useState(false);
  const [isUsageReported, setIsUsageReported] = useState(getPreferences().usageReports);

  useEffect(() => {
    void loadAiConsent().then((answer) => setIsAiAllowed(answer === 'granted'));
  }, []);

  const handleAiConsent = (isAllowed: boolean) => {
    haptics.tap();
    setIsAiAllowed(isAllowed);
    void saveAiConsent(isAllowed ? 'granted' : 'declined');
  };

  const handleUsageReports = (isOn: boolean) => {
    haptics.tap();
    setIsUsageReported(isOn);
    void setUsageReports(isOn).catch(() => {});
  };

  const handleExportData = async () => {
    if (!user) {
      await dialog.alert({ title: t('common.error'), message: t('errors.exportFailed') });
      return;
    }

    try {
      setExporting(true);
      haptics.press();

      const data = await exportUserData();

      const exportFile = new File(Paths.cache, `minito-export-${Date.now()}.json`);
      exportFile.create();
      exportFile.write(JSON.stringify(data, null, 2));

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(exportFile.uri);
        haptics.success();
        await dialog.alert({
          title: t('common.success'),
          message: t('privacy.exportData.success', {
            defaultValue: 'Your data has been exported and is ready to share',
          }),
        });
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

      const deletedUserId = user.id;
      await deleteUserAccount();
      // The server copy is gone; what this phone keeps goes with it.
      await clearDeviceData(deletedUserId);
      await signOut();

      haptics.success();
      await dialog.alert({
        title: t('common.success'),
        message: t('privacy.deleteAccount.success', {
          defaultValue: 'Your account has been deleted',
        }),
      });
      router.replace('/');
    } catch (error) {
      console.error('Delete error:', error);
      haptics.error();
      await dialog.alert({ title: t('common.error'), message: t('errors.deleteFailed') });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <StatusBar barStyle="light-content" />

      <View className="flex-row items-center px-2 pt-2">
        <TouchableOpacity
          onPress={() => {
            haptics.tap();
            goBack(router);
          }}
          className="w-11 h-11 items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1">
        <View className="flex-1 px-6 pb-8 pt-2">
          <Text className="text-textMain text-3xl font-bold mb-2">{t('privacy.title')}</Text>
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
                onChange={handleAiConsent}
              />
              <Choice
                title={t('privacy.usage.title')}
                text={t('privacy.usage.text')}
                value={isUsageReported}
                onChange={handleUsageReports}
              />
            </>
          )}

          {/* GDPR Section */}
          <View className="mb-8">
            <Text className="text-textMain text-xl font-semibold mb-4">{t('privacy.gdpr')}</Text>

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
                disabled={!user}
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
                disabled={!user}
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
    </SafeAreaView>
  );
}
