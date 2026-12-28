import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheet } from '../../../components/layout/BottomSheet';
import { reminderTimes } from '../../../lib/reminders/reminderTimes';
import { formatWallClock } from '../../../lib/time/duration';
import { useIs24Hour } from '../../../lib/time/useIs24Hour';
import { haptics } from '../../../lib/ui/haptics';

type ReminderSheetProps = {
  visible: boolean;
  isSet: boolean;
  onPick: (at: number) => void;
  onRemove: () => void;
  onClose: () => void;
};

export function ReminderSheet({ visible, isSet, onPick, onRemove, onClose }: ReminderSheetProps) {
  const { t } = useTranslation();
  const is24Hour = useIs24Hour();
  // Worked out when it opens: the sheet may have been waiting there since the morning.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const times = useMemo(() => reminderTimes(new Date()), [visible]);

  const choose = (action: () => void) => {
    haptics.press();
    onClose();
    action();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('reminder.question')}>
      {times.map(({ kind, at }) => (
        <TouchableOpacity
          key={kind}
          onPress={() => choose(() => onPick(at))}
          style={styles.time}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <Text style={styles.label}>
            {t(
              kind === 'morning' && new Date(at).getDate() === new Date().getDate()
                ? 'reminder.thisMorning'
                : `reminder.${kind}`
            )}
          </Text>
          <Text style={styles.clock}>{formatWallClock(new Date(at), is24Hour)}</Text>
        </TouchableOpacity>
      ))}
      {isSet ? (
        <TouchableOpacity
          onPress={() => choose(onRemove)}
          style={styles.remove}
          accessibilityRole="button"
        >
          <Text style={styles.removeText}>{t('reminder.remove')}</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.remove}>
          <Text style={styles.note}>{t('reminder.once')}</Text>
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  time: {
    minHeight: 56,
    marginBottom: 8,
    marginHorizontal: 12,
    borderRadius: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  label: {
    color: '#E5E5E5',
    fontSize: 16,
    fontWeight: '500',
  },
  clock: {
    color: '#A1A1AA',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  remove: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: '#E5E5E5',
    fontSize: 15,
    fontWeight: '500',
  },
  note: {
    color: '#A1A1AA',
    fontSize: 13,
  },
});
