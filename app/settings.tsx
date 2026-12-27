import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeArea } from '../src/components/layout/SafeArea';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { useCaps } from '../src/lib/i18n/caps';
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  Globe,
  HelpCircle,
  AlarmClock,
  LogOut,
  Music,
  Shield,
  UserPlus,
  Bell,
  Vibrate,
} from 'lucide-react-native';
import { useAuth } from '../src/features/auth/controller/AuthContext';
import { useLeaveAccount } from '../src/features/auth/controller/useLeaveAccount';
import { SUPPORTED_LANGUAGES } from '../src/lib/i18n';
import { useChangeLanguage } from '../src/lib/i18n/I18nProvider';
import { useDialog } from '../src/components/feedback/Dialog';
import { useOpenSitePage } from '../src/components/feedback/useOpenSitePage';
import { haptics } from '../src/lib/ui/haptics';
import { goBack } from '../src/lib/ui/navigation';
import { useHapticsPreference } from '../src/features/settings/useHapticsPreference';
import { useEndAlert } from '../src/features/settings/useEndAlert';
import { useChimePreference } from '../src/features/settings/useChimePreference';
import { useProjects } from '../src/context/ProjectContext';
import { getFocusSessions, rewriteFocusSessions } from '../src/lib/stats/sessionStore';
import { siteUrl, type SitePage } from '../src/lib/site/links';
import { buildDemoSessions, isDemoSession } from '../src/lib/stats/demoSessions';

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'EN',
  tr: 'TR',
};

// Read aloud, each in its own language: two letters say little to someone who cannot see them.
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  tr: 'Türkçe',
};

type SettingRowProps = {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
  danger?: boolean;
};

function SettingRow({ icon, label, onPress, danger = false }: SettingRowProps) {
  return (
    <TouchableOpacity
      style={[styles.settingItem, !onPress && styles.settingItemOff]}
      onPress={() => {
        haptics.tap();
        onPress?.();
      }}
      disabled={!onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityState={{ disabled: !onPress }}
    >
      <View style={[styles.settingIcon, danger && styles.settingIconDanger]}>{icon}</View>
      <Text style={[styles.settingLabel, danger && styles.settingLabelDanger]}>{label}</Text>
      {!danger && <ChevronRight size={20} color="rgba(255,255,255,0.3)" />}
    </TouchableOpacity>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function SettingsScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const caps = useCaps();
  const dialog = useDialog();
  const { isGuest } = useAuth();
  const { leave, isLeaving } = useLeaveAccount();
  const { changeLanguage } = useChangeLanguage();
  const { enabled: hapticsEnabled, setEnabled: setHapticsEnabled } = useHapticsPreference();
  const { enabled: chimeEnabled, setEnabled: setChimeEnabled } = useChimePreference();
  const endAlert = useEndAlert();
  const openSitePage = useOpenSitePage();
  const { projects } = useProjects();
  const currentLanguage = (i18n.language || 'en').split('-')[0];
  const openOn = (page: SitePage) => {
    const url = siteUrl(page, currentLanguage);
    return url ? () => void openSitePage(url) : undefined;
  };
  const openPolicy = openOn('privacy');
  const openTerms = openOn('terms');
  const openSupport = openOn('support');
  const version = Constants.expoConfig?.version ?? '1.0.0';

  const handleBack = () => {
    haptics.tap();
    goBack(router);
  };

  // Development builds only: fills Insights with generated sessions, or takes them out again. The
  // words are not translated because no one outside development ever sees them.
  const handleDemoInsights = async () => {
    const hasDemo = (await getFocusSessions()).some(isDemoSession);
    const confirmed = await dialog.confirm({
      title: 'Demo insights',
      message: hasDemo
        ? 'Remove the generated focus sessions? Real ones stay.'
        : 'Add twelve weeks of generated focus sessions, attributed to your first three projects?',
      confirmLabel: hasDemo ? 'Remove' : 'Add',
      cancelLabel: t('common.cancel'),
      destructive: hasDemo,
    });
    if (!confirmed) return;
    const demo = hasDemo
      ? []
      : buildDemoSessions({ now: Date.now(), projectIds: projects.slice(0, 3).map((p) => p.id) });
    await rewriteFocusSessions((sessions) => [
      ...sessions.filter((session) => !isDemoSession(session)),
      ...demo,
    ]);
    haptics.success();
  };

  return (
    <SafeArea style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} accessibilityRole="header">
          {t('settings.title')}
        </Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {caps(t('settings.preferences'))}
        </Text>
        <View style={styles.section}>
          <View style={styles.settingItem}>
            <View style={styles.settingIcon}>
              <Globe size={20} color="#FFFFFF" strokeWidth={2} />
            </View>
            <Text style={styles.settingLabel}>{t('settings.language')}</Text>
            <View style={styles.segment}>
              {SUPPORTED_LANGUAGES.map((language) => {
                const isActive = currentLanguage === language;
                return (
                  <TouchableOpacity
                    key={language}
                    onPress={() => {
                      haptics.selection();
                      changeLanguage(language);
                    }}
                    style={[styles.segmentButton, isActive && styles.segmentButtonActive]}
                    hitSlop={{ top: 10, bottom: 10 }}
                    accessibilityRole="button"
                    accessibilityLabel={LANGUAGE_NAMES[language] ?? language}
                    accessibilityState={{ selected: isActive }}
                  >
                    {/* Bigger than this it leaves too little room for the word beside it. */}
                    <Text
                      style={[styles.segmentText, isActive && styles.segmentTextActive]}
                      maxFontSizeMultiplier={1.3}
                    >
                      {LANGUAGE_LABELS[language] ?? language}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          <View style={styles.settingItem}>
            <View style={styles.settingIcon}>
              <Vibrate size={20} color="#FFFFFF" strokeWidth={2} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>{t('settings.haptics')}</Text>
              <Text style={styles.settingHint}>{t('settings.hapticsHint')}</Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={(next) => void setHapticsEnabled(next)}
              trackColor={{ false: 'rgba(255, 255, 255, 0.15)', true: '#8B5CF6' }}
              thumbColor="#FFFFFF"
              accessibilityLabel={t('settings.haptics')}
            />
          </View>
          <View style={styles.settingItem}>
            <View style={styles.settingIcon}>
              <Music size={20} color="#FFFFFF" strokeWidth={2} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>{t('settings.chime')}</Text>
              <Text style={styles.settingHint}>{t('settings.chimeHint')}</Text>
            </View>
            <Switch
              value={chimeEnabled}
              onValueChange={(next) => void setChimeEnabled(next)}
              trackColor={{ false: 'rgba(255, 255, 255, 0.15)', true: '#8B5CF6' }}
              thumbColor="#FFFFFF"
              accessibilityLabel={t('settings.chime')}
            />
          </View>
          {endAlert.isAvailable ? (
            <View style={styles.settingItem}>
              <View style={styles.settingIcon}>
                <Bell size={20} color="#FFFFFF" strokeWidth={2} />
              </View>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>{t('settings.endAlert')}</Text>
                <Text style={styles.settingHint}>{t('settings.endAlertHint')}</Text>
              </View>
              <Switch
                value={endAlert.enabled}
                onValueChange={(next) => void endAlert.setEnabled(next)}
                trackColor={{ false: 'rgba(255, 255, 255, 0.15)', true: '#8B5CF6' }}
                thumbColor="#FFFFFF"
                accessibilityLabel={t('settings.endAlert')}
              />
            </View>
          ) : null}
          {endAlert.isAllowed && !endAlert.isOnTime ? (
            <SettingRow
              icon={<AlarmClock size={20} color="#FFFFFF" strokeWidth={2} />}
              label={t('settings.onTime')}
              onPress={endAlert.openOnTimeSettings}
            />
          ) : null}
        </View>

        <Text style={styles.sectionTitle} accessibilityRole="header">
          {caps(t('settings.support'))}
        </Text>
        <View style={styles.section}>
          <SettingRow
            icon={<Shield size={20} color="#FFFFFF" strokeWidth={2} />}
            label={t('settings.privacy')}
            onPress={() => router.navigate('/privacy')}
          />
          {openPolicy && (
            <SettingRow
              icon={<FileText size={20} color="#FFFFFF" strokeWidth={2} />}
              label={t('settings.privacyPolicy')}
              onPress={openPolicy}
            />
          )}
          {openTerms && (
            <SettingRow
              icon={<FileText size={20} color="#FFFFFF" strokeWidth={2} />}
              label={t('settings.terms')}
              onPress={openTerms}
            />
          )}
          {openSupport && (
            <SettingRow
              icon={<HelpCircle size={20} color="#FFFFFF" strokeWidth={2} />}
              label={t('settings.help')}
              onPress={openSupport}
            />
          )}
        </View>

        <Text style={styles.sectionTitle} accessibilityRole="header">
          {caps(t('settings.account'))}
        </Text>
        <View style={styles.section}>
          {isGuest && (
            <SettingRow
              icon={<UserPlus size={20} color="#FFFFFF" strokeWidth={2} />}
              label={t('account.create')}
              onPress={() => router.navigate('/account')}
            />
          )}
          <SettingRow
            icon={
              isLeaving ? (
                <ActivityIndicator size="small" color="#EF4444" />
              ) : (
                <LogOut size={20} color="#EF4444" strokeWidth={2} />
              )
            }
            label={t('settings.signOut')}
            onPress={isLeaving ? undefined : () => void leave()}
            danger
          />
        </View>

        <Text style={styles.disclaimer}>{t('settings.notMedical')}</Text>

        {__DEV__ ? (
          <TouchableOpacity onLongPress={() => void handleDemoInsights()} delayLongPress={600}>
            <Text style={styles.version}>{t('settings.version', { version })}</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.version}>{t('settings.version', { version })}</Text>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 8,
  },
  section: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    marginBottom: 24,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  settingItemOff: {
    opacity: 0.5,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  settingIconDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  settingLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  settingText: {
    flex: 1,
    marginRight: 12,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  settingHint: {
    marginTop: 2,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.45)',
  },
  settingLabelDanger: {
    color: '#EF4444',
  },
  segment: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  segmentButton: {
    minWidth: 48,
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  segmentButtonActive: {
    backgroundColor: '#8B5CF6',
  },
  segmentText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  disclaimer: {
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(255, 255, 255, 0.55)',
    textAlign: 'center',
  },
  version: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.3)',
    textAlign: 'center',
    marginTop: 8,
  },
});
