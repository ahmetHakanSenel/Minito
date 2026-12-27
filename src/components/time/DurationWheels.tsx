import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import WheelPicker from '@quidone/react-native-wheel-picker';
import { useTranslation } from 'react-i18next';
import { joinDuration, splitDuration, type DurationParts } from '../../lib/time/duration';
import { haptics } from '../../lib/ui/haptics';

const ROW_HEIGHT = 44;
const VISIBLE_ROWS = 5;
// A fast flick crosses rows quicker than the motor can click. The cap keeps the ticks distinct:
// see the note in lib/ui/haptics on why Android's pulse needs this much room.
const TICK_MIN_INTERVAL_MS = 90;

type Field = keyof DurationParts;

type DurationWheelsProps = {
  /** Whole seconds. */
  value: number;
  /** Called once a wheel has come to rest. */
  onChange: (seconds: number) => void;
  /**
   * The value in the window while a wheel still turns, for a button pressed mid-spin. Keep it in
   * a ref: state here would redraw the screen on every row and make the wheel stutter.
   */
  onTurning?: (seconds: number) => void;
  /** Hours wheel shows 0 … maxHours. Omit for a minutes + seconds dial. */
  maxHours?: number;
};

/**
 * Hours (optional), minutes and seconds: three ordinary wheels in one well, read across a single
 * window with each unit beside its number.
 *
 * The wheel itself is @quidone/react-native-wheel-picker, which leaves the movement entirely to
 * the platform's scrolling. Three home-made ones came before it, and each reimplemented a little
 * of that movement and felt it.
 */
export function DurationWheels({ value, onChange, onTurning, maxHours }: DurationWheelsProps) {
  const { t } = useTranslation();
  const parts = splitDuration(value);

  // Two wheels can stop in the same moment; each has to add to the other's latest value.
  const latestRef = useRef(value);
  const lastTickRef = useRef(0);
  // A preset turns the wheels too, and that travel is neither felt nor anyone's choice.
  const isByHandRef = useRef(false);
  useEffect(() => {
    if (value === latestRef.current) return;
    latestRef.current = value;
    isByHandRef.current = false;
  }, [value]);

  const merge = useCallback((field: Field, next: number) => {
    latestRef.current = joinDuration({ ...splitDuration(latestRef.current), [field]: next });
    return latestRef.current;
  }, []);

  const handleTurning = useCallback(
    (field: Field, next: number) => {
      if (!isByHandRef.current) return;
      onTurning?.(merge(field, next));
      const now = Date.now();
      if (now - lastTickRef.current < TICK_MIN_INTERVAL_MS) return;
      lastTickRef.current = now;
      haptics.tick();
    },
    [merge, onTurning]
  );

  const handleSettled = useCallback(
    (field: Field, next: number) => onChange(merge(field, next)),
    [merge, onChange]
  );

  const shared = { onTurning: handleTurning, onSettled: handleSettled };

  return (
    <View
      style={styles.well}
      onTouchStart={() => {
        isByHandRef.current = true;
      }}
    >
      <View pointerEvents="none" style={styles.window} />
      {maxHours !== undefined ? (
        <>
          <Wheel
            {...shared}
            field="hours"
            count={maxHours + 1}
            value={Math.min(parts.hours, maxHours)}
            label={t('wheel.hours')}
          />
          <Unit label={t('wheel.hoursShort')} />
        </>
      ) : null}
      <Wheel
        {...shared}
        field="minutes"
        count={60}
        value={parts.minutes}
        label={t('wheel.minutes')}
      />
      <Unit label={t('wheel.minutesShort')} />
      <Wheel
        {...shared}
        field="seconds"
        count={60}
        value={parts.seconds}
        label={t('wheel.seconds')}
      />
      <Unit label={t('wheel.secondsShort')} />
    </View>
  );
}

type WheelProps = {
  field: Field;
  count: number;
  value: number;
  label: string;
  onTurning: (field: Field, value: number) => void;
  onSettled: (field: Field, value: number) => void;
};

const ADJUST_ACTIONS = [{ name: 'increment' }, { name: 'decrement' }];

const Wheel = React.memo(function Wheel({
  field,
  count,
  value,
  label,
  onTurning,
  onSettled,
}: WheelProps) {
  const data = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        value: index,
        label: field === 'hours' ? String(index) : String(index).padStart(2, '0'),
      })),
    [count, field]
  );
  const handleChanging = useCallback(
    ({ item }: { item: { value: number } }) => onTurning(field, item.value),
    [field, onTurning]
  );
  const handleChanged = useCallback(
    ({ item }: { item: { value: number } }) => onSettled(field, item.value),
    [field, onSettled]
  );

  return (
    // To a screen reader the wheel is one adjustable value, not sixty lines of numbers.
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: count - 1, now: value }}
      accessibilityActions={ADJUST_ACTIONS}
      onAccessibilityAction={(event) => {
        const next = value + (event.nativeEvent.actionName === 'increment' ? 1 : -1);
        if (next >= 0 && next < count) onSettled(field, next);
      }}
    >
      <WheelPicker
        data={data}
        value={value}
        onValueChanging={handleChanging}
        onValueChanged={handleChanged}
        enableScrollByTapOnItem
        itemHeight={ROW_HEIGHT}
        visibleItemCount={VISIBLE_ROWS}
        width={field === 'hours' ? 52 : 68}
        itemTextStyle={styles.rowText}
        renderOverlay={null}
      />
    </View>
  );
});

function Unit({ label }: { label: string }) {
  return (
    // The wheel beside it already says its unit in full to a screen reader.
    <Text
      style={styles.unit}
      maxFontSizeMultiplier={1.15}
      importantForAccessibility="no"
      accessibilityElementsHidden
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  well: {
    alignSelf: 'stretch',
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: '#12121C',
  },
  window: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: '50%',
    marginTop: -ROW_HEIGHT / 2,
    height: ROW_HEIGHT,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  rowText: {
    fontSize: 25,
    fontWeight: '600',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  unit: {
    minWidth: 26,
    marginRight: 8,
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.55)',
  },
});
