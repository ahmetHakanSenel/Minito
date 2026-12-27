import React, { useState, useEffect } from 'react';
import { TextInput, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { haptics } from '../lib/ui/haptics';
import { PRESS_SPRING, SETTLE_SPRING } from '../lib/ui/motion';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { SoftGlow } from './SoftGlow';

interface TaskInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  isLoading?: boolean;
  placeholder?: string;
  onFocus?: () => void;
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

// The edge function's own ceiling for a task. Beyond it the text would be refused, so the
// field stops there and says so rather than letting someone write into nothing.
const TASK_MAX_LENGTH = 500;
// The counter stays out of the way until the limit is close enough to matter.
const COUNTER_VISIBLE_AT = 400;

export const TaskInput: React.FC<TaskInputProps> = ({
  value,
  onChangeText,
  onSubmit,
  isLoading = false,
  placeholder,
  onFocus,
}) => {
  const { t } = useTranslation();
  const inputPlaceholder = placeholder || t('home.inputPlaceholder');
  const [hasFocused, setHasFocused] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const buttonScale = useSharedValue(1);

  // Input glow animation
  const glowOpacity = useSharedValue(0.3); // Default subtle glow

  // Update glow based on focus state
  useEffect(() => {
    if (isFocused) {
      // Focus state: increase glow. Opacity that overshoots reads as a flicker, so it settles.
      glowOpacity.value = withSpring(0.8, SETTLE_SPRING);
    } else {
      // Default state: subtle glow
      glowOpacity.value = withSpring(0.3, SETTLE_SPRING);
    }
  }, [glowOpacity, isFocused]);

  // Haptic feedback on first focus (when user starts typing)
  const handleFocus = () => {
    setIsFocused(true);
    onFocus?.();
    if (!hasFocused) {
      haptics.selection();
      setHasFocused(true);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  // The heaviest tap in the app marks the moment an AI breakdown is committed.
  const handleSubmit = () => {
    haptics.commit();
    onSubmit();
  };

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: buttonScale.value,
      },
    ],
  }));

  const glowLayerStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <View className="w-full px-4">
      <View style={styles.inputWrapper}>
        {/* Ambient focus glow — fades to nothing, leaves no edge on OLED */}
        <Animated.View style={[StyleSheet.absoluteFill, glowLayerStyle]} pointerEvents="none">
          <SoftGlow color="#8B5CF6" intensity={0.5} spread={26} />
        </Animated.View>

        <View style={styles.inputInner}>
          <TextInput
            className="bg-surface text-textMain rounded-2xl px-4 py-4 text-base"
            value={value}
            onChangeText={onChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={inputPlaceholder}
            placeholderTextColor="#A1A1AA"
            accessibilityLabel={t('home.inputLabel')}
            multiline
            maxLength={TASK_MAX_LENGTH}
            editable={!isLoading}
            style={{
              color: '#E5E5E5',
              minHeight: 120,
              // A line of its own for the counter below, which a full last line would run into.
              paddingBottom: value.length >= COUNTER_VISIBLE_AT ? 30 : 14,
              textAlignVertical: 'top',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.1)',
            }}
          />
          {value.length >= COUNTER_VISIBLE_AT ? (
            <Text
              className="absolute right-3 bottom-2 text-xs text-textMuted"
              accessibilityLabel={t('home.charactersLeft', {
                count: TASK_MAX_LENGTH - value.length,
              })}
            >
              {value.length} / {TASK_MAX_LENGTH}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Primary action: starts a breakdown, with the app's one heavy haptic */}
      <AnimatedTouchableOpacity
        onPressIn={() => {
          buttonScale.value = withSpring(0.96, PRESS_SPRING);
        }}
        onPressOut={() => {
          buttonScale.value = withSpring(1, PRESS_SPRING);
        }}
        onPress={handleSubmit}
        disabled={!value.trim() || isLoading}
        accessibilityRole="button"
        // Without a label Android goes on calling it "busy" after it is done.
        accessibilityLabel={isLoading ? t('home.breaking') : t('home.breakButton')}
        accessibilityState={{ disabled: !value.trim() || isLoading, busy: isLoading }}
        className={`mt-4 rounded-2xl py-4 px-6 items-center justify-center ${
          value.trim() && !isLoading ? 'bg-primary' : 'bg-white/10 opacity-50'
        }`}
        style={buttonStyle}
      >
        <Text className="text-white text-center font-semibold text-lg">
          {isLoading ? t('home.breaking') : t('home.breakButton')}
        </Text>
      </AnimatedTouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  inputWrapper: {
    position: 'relative',
  },
  inputInner: {
    position: 'relative',
    zIndex: 1,
  },
});
