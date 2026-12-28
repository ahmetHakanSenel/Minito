import React, { useCallback, useEffect } from 'react';
import {
  Animated,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  BackHandler,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Calendar, Headphones, BarChart3, Settings, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../features/auth/controller/AuthContext';
import { haptics } from '../lib/ui/haptics';
import { homeMenu, useHomeMenuOpen } from '../lib/ui/homeMenu';
import { useIsSheetOpen } from '../lib/ui/openSheets';
import { useReveal } from '../lib/ui/useReveal';

const CARD_GAP = 12;

export type MenuScreen = 'planner' | 'sounds' | 'stats' | 'settings';

const ACTIONS: { screen: MenuScreen; icon: LucideIcon; label: string }[] = [
  { screen: 'planner', icon: Calendar, label: 'planner.title' },
  { screen: 'sounds', icon: Headphones, label: 'audio.title' },
  { screen: 'stats', icon: BarChart3, label: 'stats.title' },
  { screen: 'settings', icon: Settings, label: 'settings.title' },
];

interface DashboardModalProps {
  onNavigate: (screen: MenuScreen) => void;
}

/**
 * What the menu is drawn over. Android's screen reader would otherwise walk on into the screen
 * that nobody can see; iOS keeps to the menu by itself. A component of its own, so that opening
 * the menu does not redraw what is inside.
 */
export function BehindDashboard({ children }: { children: React.ReactNode }) {
  const isMenuOpen = useHomeMenuOpen();
  // The reminder question comes up over the same screen.
  const isSheetOpen = useIsSheetOpen();
  const isCovered = isMenuOpen || isSheetOpen;
  return (
    <View
      style={styles.behind}
      importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}
    >
      {children}
    </View>
  );
}

/**
 * The home menu. It stays open under the screen it leads to, so going back lands on it again.
 *
 * Not a Modal: on Android a Modal is a window of its own, and on this app's edge-to-edge layout
 * that window was drawn a status bar's height too high, so the title and the close button sat
 * under the clock whatever inset they were given. Drawn over the screen instead, in the app's
 * own window, the screen's safe area holds, exactly as it does for the home screen beneath.
 */
export const DashboardModal: React.FC<DashboardModalProps> = ({ onNavigate }) => {
  const { t } = useTranslation();
  const { displayName, user } = useAuth();
  const insets = useSafeAreaInsets();
  const visible = useHomeMenuOpen();
  const progress = useReveal(visible);

  // A guest's e-mail is an empty string, not a missing one.
  const name = displayName || user?.email || t('dashboard.guest');
  const subtitle = user?.email && user.email !== name ? user.email : null;

  // The home screen going away (signing out) takes its menu with it.
  useEffect(() => homeMenu.close, []);

  // Android's back button closes the menu, but only while it is the screen in front.
  useFocusEffect(
    useCallback(() => {
      if (!visible) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        homeMenu.close();
        return true;
      });
      return () => subscription.remove();
    }, [visible])
  );

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  return (
    <Animated.View
      style={[styles.overlay, { opacity: progress }]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
      accessibilityViewIsModal={visible}
    >
      <Animated.View
        style={[
          styles.content,
          { paddingTop: insets.top, paddingBottom: insets.bottom, transform: [{ translateY }] },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.identity}>
            <Text style={styles.name} numberOfLines={1} accessibilityRole="header">
              {name}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => {
              haptics.tap();
              homeMenu.close();
            }}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          >
            <X size={20} color="#FFFFFF" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.actionsGrid}>
            {ACTIONS.map(({ screen, icon: Icon, label }) => (
              <TouchableOpacity
                key={screen}
                style={styles.actionCard}
                onPress={() => {
                  haptics.tap();
                  onNavigate(screen);
                }}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={t(label)}
              >
                <Icon size={26} color="#FFFFFF" strokeWidth={1.75} />
                {/* Past this a name no longer fits its tile and breaks in the middle. */}
                <Text style={styles.actionLabel} maxFontSizeMultiplier={1.4}>
                  {t(label)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  behind: {
    flex: 1,
  },
  // Opaque: at anything less, the words of the screen underneath showed through the tiles.
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    elevation: 100,
    backgroundColor: '#07070F',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  // Lines up with the home screen's header, so the close button lands on the menu button.
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    marginBottom: 28,
  },
  identity: {
    flex: 1,
    marginRight: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.55)',
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CARD_GAP,
  },
  actionCard: {
    flexBasis: '46%',
    flexGrow: 1,
    minHeight: 132,
    borderRadius: 24,
    padding: 20,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
