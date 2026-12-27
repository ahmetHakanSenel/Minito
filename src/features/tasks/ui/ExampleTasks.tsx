import React, { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react-native';
import { useCaps } from '../../../lib/i18n/caps';
import type { BreakdownContent } from '../../../repositories/taskRepository';
import { exampleTasks } from '../examples';

/** Where the recent tasks will be, for as long as there are none. */
export function ExampleTasks({ onStart }: { onStart: (content: BreakdownContent) => void }) {
  const { t } = useTranslation();
  const caps = useCaps();
  const examples = useMemo(() => exampleTasks(t), [t]);

  return (
    <View className="px-4 mt-7">
      <Text className="text-textMuted text-[11px] font-semibold tracking-widest mb-1">
        {caps(t('examples.title'))}
      </Text>
      {examples.map(({ content, minutes }, index) => (
        <TouchableOpacity
          key={content.title}
          onPress={() => onStart(content)}
          activeOpacity={0.7}
          accessibilityRole="button"
          className={`flex-row items-center py-3.5 ${index > 0 ? 'border-t border-white/5' : ''}`}
        >
          <View className="flex-1 mr-3">
            <Text className="text-textMain text-[15px] font-medium">{content.title}</Text>
            <Text className="text-textMuted text-xs mt-1">
              {t('examples.size', { steps: content.steps.length, minutes })}
            </Text>
          </View>
          <ChevronRight size={16} color="#52525B" strokeWidth={2} />
        </TouchableOpacity>
      ))}
    </View>
  );
}
