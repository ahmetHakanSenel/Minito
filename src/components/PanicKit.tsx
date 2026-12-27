import React, { useState } from 'react';
import { Linking, View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { Phone } from 'lucide-react-native';
import { useAnnounce } from '../lib/ui/useAnnounce';
import { crisisLineFor } from '../safety/crisisLines';
import { PanicKit as PanicKitType } from '../safety/emergencyService';

interface PanicKitProps {
  panicKit: PanicKitType;
}

export const PanicKit: React.FC<PanicKitProps> = ({ panicKit }) => {
  const { t } = useTranslation();
  const line = crisisLineFor(getLocales()[0]?.regionCode);
  const [isCallFailed, setCallFailed] = useState(false);
  const callFailed = isCallFailed && line ? t('panic.callFailed', { number: line.display }) : null;
  useAnnounce(callFailed);

  // Opens the dialler with the number in it; the person decides whether to call.
  const call = async (phone: string) => {
    try {
      await Linking.openURL(`tel:${phone}`);
      setCallFailed(false);
    } catch {
      // A tablet has no dialler. Silence here would read as nobody being there.
      setCallFailed(true);
    }
  };

  const headline = panicKit.headline || t('panic.headline');
  const description = t('panic.description', {
    defaultValue: 'Take your time. These steps are here to help you feel grounded.',
  });
  const footer = t('panic.footer', {
    defaultValue: "Remember: You're not alone. It's okay to ask for help.",
  });

  return (
    <ScrollView className="flex-1 bg-background px-4 py-6">
      <View className="mb-6">
        <Text className="text-textMain text-2xl font-bold mb-2">{headline}</Text>
        <Text className="text-textMuted text-base">{description}</Text>
      </View>

      {line && (
        <View className="mb-6">
          <TouchableOpacity
            onPress={() => void call(line.phone)}
            accessibilityRole="button"
            className="bg-primary rounded-2xl p-5 flex-row items-center"
          >
            <Phone size={24} color="#FFFFFF" strokeWidth={2} />
            <View className="ml-4 flex-1">
              <Text className="text-white text-lg font-bold">
                {t('panic.callLine', { number: line.display })}
              </Text>
              <Text className="text-white text-sm">{line.name}</Text>
            </View>
          </TouchableOpacity>
          {callFailed ? (
            <Text className="text-textMain text-base mt-3" accessibilityLiveRegion="polite">
              {callFailed}
            </Text>
          ) : null}
        </View>
      )}

      {panicKit.steps.map((step, index) => (
        <View key={step.id} className="bg-surface rounded-2xl p-5 mb-4 border border-white/10">
          <View className="flex-row items-start mb-3">
            <View className="bg-primary rounded-full w-8 h-8 items-center justify-center mr-3">
              <Text className="text-white font-bold text-sm">{index + 1}</Text>
            </View>
            <Text className="text-textMain text-lg font-semibold flex-1">
              {step.title ||
                t(`panic.steps.${step.id}.title`, {
                  defaultValue: step.title,
                })}
            </Text>
          </View>
          <Text className="text-textMuted text-base leading-6 ml-11">
            {step.body ||
              t(`panic.steps.${step.id}.body`, {
                defaultValue: step.body,
              })}
          </Text>
        </View>
      ))}

      <View className="mt-4 p-4 bg-surface rounded-xl border border-white/10">
        <Text className="text-textMuted text-sm text-center">{footer}</Text>
      </View>
    </ScrollView>
  );
};
