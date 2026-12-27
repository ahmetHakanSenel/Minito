import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { haptics } from '../../lib/ui/haptics';
import { SETTLE_SPRING } from '../../lib/ui/motion';
import { current, dismiss, enqueue, type DialogRequest, type PendingDialog } from './dialogQueue';

export type { DialogRequest } from './dialogQueue';

/**
 * The app's own dialog, in place of the platform alert.
 *
 * `Alert.alert` draws whatever the operating system draws: on Android a white Material box with
 * blue capitalised text, in the middle of an app that is dark, purple and lower case. It is the
 * one surface the app did not design, and it appeared at the moments that matter most — deleting
 * a task, deleting an account.
 *
 * It is called the way the platform alert was, as a function rather than as state a screen has to
 * hold, because that is what the call sites need. `confirm` resolves to what the person chose, so
 * a handler reads as one straight line instead of a callback inside an options array.
 */

// ─── The hook ───────────────────────────────────────────────────────────────────────────────────

type DialogApi = {
  /** A question. Resolves true when confirmed, false when cancelled or dismissed. */
  confirm: (request: DialogRequest & { cancelLabel?: string }) => Promise<boolean>;
  /** The same, for when putting the question off is not an answer to it: null on the back button. */
  ask: (request: DialogRequest & { cancelLabel?: string }) => Promise<boolean | null>;
  /** A statement. Resolves once it has been acknowledged. */
  alert: (request: Omit<DialogRequest, 'cancelLabel' | 'destructive'>) => Promise<void>;
};

const DialogContext = createContext<DialogApi | null>(null);

export function useDialog(): DialogApi {
  const api = useContext(DialogContext);
  if (!api) throw new Error('useDialog must be used within a DialogProvider');
  return api;
}

// ─── The provider ───────────────────────────────────────────────────────────────────────────────

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [queue, setQueue] = useState<PendingDialog[]>([]);
  const nextId = useRef(0);

  const ask = useCallback((request: DialogRequest) => {
    return new Promise<boolean | null>((resolve) => {
      nextId.current += 1;
      setQueue((pending) => enqueue(pending, { ...request, id: nextId.current, resolve }));
    });
  }, []);

  const api = useMemo<DialogApi>(
    () => ({
      confirm: async (request) => (await ask(request)) === true,
      ask,
      alert: async (request) => {
        await ask(request);
      },
    }),
    [ask]
  );

  const close = useCallback((answer: boolean | null) => {
    setQueue((pending) => dismiss(pending, answer));
  }, []);

  const open = current(queue);
  const hasCancel = open?.cancelLabel !== undefined;

  return (
    <DialogContext.Provider value={api}>
      {children}

      <Modal
        visible={open !== null}
        transparent
        animationType="none"
        statusBarTranslucent
        // Android's back button. Only a caller of `ask` can tell it from the cancel button.
        onRequestClose={() => close(null)}
      >
        {open ? (
          <Animated.View
            entering={FadeIn.duration(160)}
            exiting={FadeOut.duration(120)}
            style={[
              styles.overlay,
              { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
            ]}
          >
            <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />

            <Animated.View
              // Keyed by id so a queued dialog animates in as a new one rather than
              // swapping its text underneath the reader.
              key={open.id}
              entering={ZoomIn.springify()
                .damping(SETTLE_SPRING.damping)
                .stiffness(SETTLE_SPRING.stiffness)
                .mass(SETTLE_SPRING.mass)}
              style={styles.card}
              accessibilityViewIsModal
              accessibilityRole="alert"
            >
              {/* At a large text size a long message is taller than the screen. It scrolls, so the
                  buttons below it are always there to be pressed. */}
              <ScrollView style={styles.words} bounces={false}>
                <Text style={styles.title}>{open.title}</Text>
                {open.message ? <Text style={styles.message}>{open.message}</Text> : null}
              </ScrollView>

              <View style={styles.actions}>
                {hasCancel ? (
                  <TouchableOpacity
                    onPress={() => {
                      haptics.tap();
                      close(false);
                    }}
                    style={styles.cancel}
                    accessibilityRole="button"
                    accessibilityLabel={open.cancelLabel}
                  >
                    <Text style={styles.cancelText}>{open.cancelLabel}</Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  onPress={() => {
                    if (open.destructive) haptics.warning();
                    else haptics.press();
                    close(true);
                  }}
                  style={styles.confirm}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={open.confirmLabel ?? t('common.ok')}
                >
                  <LinearGradient
                    colors={open.destructive ? DESTRUCTIVE : AFFIRMATIVE}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.confirmFill}
                  >
                    <Text style={styles.confirmText}>{open.confirmLabel ?? t('common.ok')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Animated.View>
        ) : null}
      </Modal>
    </DialogContext.Provider>
  );
};

const AFFIRMATIVE = ['#8B5CF6', '#6D28D9'] as const;
const DESTRUCTIVE = ['#F87171', '#DC2626'] as const;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    flexShrink: 1,
    padding: 24,
    borderRadius: 24,
    backgroundColor: 'rgba(30, 30, 46, 0.98)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    // Lifts the card off the blur on Android, which does not draw the shadow below.
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOpacity: 0.4,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 },
      },
      android: { elevation: 12 },
    }),
  },
  words: {
    flexGrow: 0,
    flexShrink: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  message: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(255, 255, 255, 0.65)',
  },
  actions: {
    marginTop: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
  },
  cancel: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  confirm: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  confirmFill: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 22,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
