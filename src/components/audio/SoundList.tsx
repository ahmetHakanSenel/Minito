import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Pause, Play } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AUDIO_TRACKS, useAudioContext } from '../../context';
import { haptics } from '../../lib/ui/haptics';
import { SoundArt } from './SoundArt';

type SoundListProps = {
  /** Whether the list is on screen at all; a hidden list must not animate. */
  onScreen?: boolean;
};

/** Every sound, one tap to play and one to pause. The sounds page and the sheet both show this. */
export function SoundList({ onScreen = true }: SoundListProps) {
  const { t } = useTranslation();
  const { currentTrack, isPlaying, toggle } = useAudioContext();

  return (
    <View style={styles.list}>
      {AUDIO_TRACKS.map((track) => {
        const isActive = currentTrack?.id === track.id;
        const isSounding = isActive && isPlaying;
        const Glyph = isSounding ? Pause : Play;
        // Solid, because a translucent fill shows its own outline.
        const glyphColor = isActive ? '#FFFFFF' : '#777785';
        return (
          <TouchableOpacity
            key={track.id}
            style={[styles.row, isActive && styles.rowActive]}
            onPress={() => {
              haptics.selection();
              void toggle(track.id);
            }}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`${t(`audio.tracks.${track.id}.name`)}. ${t(
              `audio.tracks.${track.id}.description`
            )}`}
            accessibilityState={{ selected: isActive }}
            accessibilityHint={isSounding ? t('audio.pauseHint') : t('audio.playHint')}
          >
            <SoundArt
              track={track}
              size={52}
              radius={14}
              isPlaying={isSounding}
              onScreen={onScreen}
            />
            <View style={styles.text}>
              <Text style={styles.name} numberOfLines={1}>
                {t(`audio.tracks.${track.id}.name`)}
              </Text>
              <Text style={styles.description} numberOfLines={1}>
                {t(`audio.tracks.${track.id}.description`)}
              </Text>
            </View>
            <Glyph size={18} color={glyphColor} fill={glyphColor} strokeWidth={1.5} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 18,
    borderRadius: 22,
  },
  rowActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  text: {
    flex: 1,
    marginHorizontal: 14,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  description: {
    marginTop: 3,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.55)',
  },
});
