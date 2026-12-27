import React, { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Animated,
  BackHandler,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { sheetOpened } from '../../lib/ui/openSheets';
import { useReveal } from '../../lib/ui/useReveal';

// A pull this far, or a flick this fast, means "away".
const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 0.6;

type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Drawn at the root, over every screen, and not inside the one that opened it. */
  coversApp?: boolean;
  children: ReactNode;
};

/**
 * A sheet that is always mounted and slides in on the frame after the tap. Not a Modal: opening one
 * creates a second window on Android, which is slow and gets its own idea of the system bars.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  coversApp = false,
  children,
}: BottomSheetProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [sheetHeight, setSheetHeight] = useState(windowHeight);
  const [drag] = useState(() => new Animated.Value(0));
  const progress = useReveal(visible);

  useEffect(() => {
    if (!visible) return undefined;
    drag.setValue(0);
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [drag, onClose, visible]);

  useEffect(() => (visible ? sheetOpened(coversApp) : undefined), [coversApp, visible]);

  const pan = useMemo(() => {
    const settle = () =>
      Animated.spring(drag, {
        toValue: 0,
        damping: 28,
        stiffness: 300,
        mass: 1,
        useNativeDriver: true,
      }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => dy > 4 && dy > Math.abs(dx),
      onPanResponderMove: (_, { dy }) => drag.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, { dy, vy }) => {
        if (dy > DISMISS_DISTANCE || vy > DISMISS_VELOCITY) onClose();
        else settle();
      },
      onPanResponderTerminate: settle,
    });
  }, [drag, onClose]);

  const translateY = Animated.add(
    progress.interpolate({ inputRange: [0, 1], outputRange: [sheetHeight, 0] }),
    drag
  );

  return (
    <View
      style={styles.layer}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
      accessibilityViewIsModal={visible}
    >
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          { paddingBottom: Math.max(insets.bottom, 16) + 8, transform: [{ translateY }] },
        ]}
        onLayout={(event) => setSheetHeight(event.nativeEvent.layout.height)}
      >
        <View style={styles.header} {...pan.panHandlers}>
          <View style={styles.handle} />
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
        </View>
        <ScrollView
          style={{ maxHeight: windowHeight * 0.66 }}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    zIndex: 200,
    overflow: 'hidden',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(3, 3, 10, 0.7)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 10,
    backgroundColor: '#12121C',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  header: {
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
