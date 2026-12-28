import React, { useCallback, useState } from 'react';
import { Animated, Keyboard, Platform, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import { Headphones } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useAudioContext } from '../../context';
import { isShortcutReachable, isSoundShortcutVisible } from '../../lib/audio/shortcut';
import { haptics } from '../../lib/ui/haptics';
import { useHomeMenuOpen } from '../../lib/ui/homeMenu';
import { useSessionSetup } from '../../lib/ui/sessionSetup';
import { useIsSheetOpen } from '../../lib/ui/openSheets';
import { useReveal } from '../../lib/ui/useReveal';
import { BottomSheet } from '../layout/BottomSheet';
import { SoundArt } from './SoundArt';
import { SoundList } from './SoundList';

// Screens with something docked along the bottom, which the button would otherwise sit on top of.
const DOCKED_BAR_ROUTES = ['/planner'];
const DOCKED_BAR_HEIGHT = 60;
const SIZE = 52;

type FloatingAudioButtonProps = {
  /** The one drawn by the focus screen itself, which on iOS covers the one at the root. */
  isInFocus?: boolean;
};

/**
 * The way to a sound from wherever someone is working. Silent, it is one of the app's own round
 * buttons; playing, it becomes the cover of the sound. A tap opens the list, a long press pauses
 * and resumes without opening anything.
 */
export const FloatingAudioButton: React.FC<FloatingAudioButtonProps> = ({ isInFocus = false }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const isMenuOpen = useHomeMenuOpen();
  // The setup sheet has the sounds in it already.
  const { isOpen: isSetupOpen } = useSessionSetup();
  const { currentTrack, isPlaying, toggle } = useAudioContext();
  const isAnySheetOpen = useIsSheetOpen();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // Pausing on a screen that shows the button only for a playing sound must not take it away
  // from under the finger: it stays until the person moves on.
  const [heldOn, setHeldOn] = useState<string | null>(null);

  const isVisible =
    isShortcutReachable(pathname, isInFocus, Platform.OS) &&
    (isSoundShortcutVisible(pathname, isPlaying) ||
      (heldOn === pathname && isSoundShortcutVisible(pathname, true))) &&
    !(isMenuOpen && pathname === '/') &&
    !isSetupOpen &&
    !isAnySheetOpen;
  const reveal = useReveal(isVisible);
  const scale = reveal.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] });

  const openSheet = () => {
    haptics.tap();
    Keyboard.dismiss();
    setHeldOn(pathname);
    setIsSheetOpen(true);
  };
  const closeSheet = useCallback(() => setIsSheetOpen(false), []);

  const toggleCurrent = () => {
    if (!currentTrack) {
      openSheet();
      return;
    }
    haptics.press();
    setHeldOn(pathname);
    void toggle(currentTrack.id);
  };

  const bottom =
    Math.max(insets.bottom, 16) +
    16 +
    (DOCKED_BAR_ROUTES.includes(pathname) ? DOCKED_BAR_HEIGHT : 0);

  return (
    <>
      <Animated.View
        style={[styles.container, { bottom, opacity: reveal, transform: [{ scale }] }]}
        pointerEvents={isVisible ? 'auto' : 'none'}
        accessibilityElementsHidden={!isVisible}
        importantForAccessibility={isVisible ? 'yes' : 'no-hide-descendants'}
      >
        <TouchableOpacity
          style={styles.button}
          onPress={openSheet}
          onLongPress={toggleCurrent}
          delayLongPress={350}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={
            currentTrack && isPlaying
              ? t('audio.playing', { name: t(`audio.tracks.${currentTrack.id}.name`) })
              : t('audio.title')
          }
          accessibilityHint={currentTrack ? t('audio.longPressHint') : undefined}
        >
          {currentTrack && isPlaying ? (
            <SoundArt
              track={currentTrack}
              size={SIZE - 2}
              radius={SIZE / 2 - 1}
              isPlaying
              onScreen={isVisible}
            />
          ) : (
            <Headphones size={20} color="#FFFFFF" strokeWidth={2} />
          )}
        </TouchableOpacity>
      </Animated.View>

      <BottomSheet
        visible={isSheetOpen}
        onClose={closeSheet}
        title={t('audio.title')}
        coversApp={!isInFocus}
      >
        <SoundList onScreen={isSheetOpen} />
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 16,
    zIndex: 100,
  },
  // The menu button's look, on an opaque ground: this one floats over text.
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D1D28',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
  },
});

export default FloatingAudioButton;
