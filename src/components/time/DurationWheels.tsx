import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import WheelPicker from '@quidone/react-native-wheel-picker';
import { useTranslation } from 'react-i18next';
import { joinDuration, splitDuration, type DurationParts } from '../../lib/time/duration';
import { haptics } from '../../lib/ui/haptics';

const ROW_HEIGHT = 44;
const VISIBLE_ROWS = 5;
// A fast flick crosses rows quicker than the motor can click. The cap keeps the ticks distinct:
// see the note in lib/ui/haptics on why Android's pulse needs this much room.
const TICK_MIN_INTERVAL_MS = 90;
// Below this width three wheels and their units no longer fit side by side at full size.
const NARROW_SCREEN = 360;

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
  const isNarrow = useWindowDimensions().width < NARROW_SCREEN && maxHours !== undefined;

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

  const shared = { onTurning: handleTurning, onSettled: handleSettled, isNarrow };

  return (
    <View
      style={styles.well}
      onTouchStart={() => {
        isByHandRef.current = true;
      }}
    >
      <View pointerEvents="none" style={styles.windowFrame}>
        <View style={styles.window} />
      </View>
      {maxHours !== undefined ? (
        <>
          <Wheel
            {...shared}
            field="hours"
            count={maxHours + 1}
            value={Math.min(parts.hours, maxHours)}
            label={t('wheel.hours')}
          />
          <Unit label={t('wheel.hoursShort')} isNarrow={isNarrow} />
        </>
      ) : null}
      <Wheel
        {...shared}
        field="minutes"
        count={60}
        value={parts.minutes}
        label={t('wheel.minutes')}
      />
      <Unit label={t('wheel.minutesShort')} isNarrow={isNarrow} />
      <Wheel
        {...shared}
        field="seconds"
        count={60}
        value={parts.seconds}
        label={t('wheel.seconds')}
      />
      <Unit label={t('wheel.secondsShort')} isNarrow={isNarrow} />
    </View>
  );
}

type WheelProps = {
  field: Field;
  count: number;
  value: number;
  label: string;
  isNarrow: boolean;
  onTurning: (field: Field, value: number) => void;
  onSettled: (field: Field, value: number) => void;
};

const ADJUST_ACTIONS = [{ name: 'increment' }, { name: 'decrement' }];

// The library's own row grows with the phone's text size while the wheel's rows stay as tall as
// they are, so the numbers slid out of the window. They are large enough as they stand.
const renderRow = ({ item }: { item: { value: number; label?: string } }) => (
  <Text style={styles.rowText} allowFontScaling={false}>
    {item.label ?? item.value}
  </Text>
);

const Wheel = React.memo(function Wheel({
  field,
  count,
  value,
  label,
  isNarrow,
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
      // iOS turns a range into a percentage, and nobody picks 42% of an hour. Android reads the
      // number, and only announces a change while it has a range.
      accessibilityValue={
        Platform.OS === 'ios' ? { text: String(value) } : { min: 0, max: count - 1, now: value }
      }
      accessibilityActions={ADJUST_ACTIONS}
      onAccessibilityAction={(event) => {
        const next = value + (event.nativeEvent.actionName === 'increment' ? 1 : -1);
        if (next >= 0 && next < count) onSettled(field, next);
      }}
    >
      {/* Its rows can be tapped, so TalkBack would still stop at every number inside. */}
      <View importantForAccessibility="no-hide-descendants">
        <WheelPicker
          data={data}
          value={value}
          onValueChanging={handleChanging}
          onValueChanged={handleChanged}
          enableScrollByTapOnItem
          itemHeight={ROW_HEIGHT}
          visibleItemCount={VISIBLE_ROWS}
          width={field === 'hours' ? (isNarrow ? 40 : 52) : isNarrow ? 52 : 68}
          renderItem={renderRow}
          renderOverlay={null}
        />
      </View>
    </View>
  );
});

function Unit({ label, isNarrow }: { label: string; isNarrow: boolean }) {
  return (
    // The wheel beside it already says its unit in full to a screen reader.
    <Text
      style={[styles.unit, isNarrow && styles.unitNarrow]}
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
  // Centred by layout: `top: '50%'` leaves out the well's own padding, which put the window that
  // much above the numbers.
  windowFrame: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  window: {
    height: ROW_HEIGHT,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  rowText: {
    lineHeight: ROW_HEIGHT,
    textAlign: 'center',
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
  unitNarrow: {
    minWidth: 22,
    marginRight: 2,
  },
});
