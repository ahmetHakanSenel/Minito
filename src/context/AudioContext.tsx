import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioSource,
  type AudioStatus,
} from 'expo-audio';
import { Ambience, type AmbiencePlayer } from '../lib/audio/ambience';

export interface AudioTrack {
  /** Also the key under audio.tracks for the track's localized name and description. */
  id: string;
  /** Muted on purpose: seven saturated colours in one list shout over each other. */
  color: string;
  source: AudioSource;
}

export const AUDIO_TRACKS: AudioTrack[] = [
  {
    id: 'deep_brown',
    color: '#B98A62',
    source: require('../../assets/audio/continious-deepbrown.m4a'),
  },
  {
    id: 'infinite_drift',
    color: '#8F84E0',
    source: require('../../assets/audio/Infinite Drift.m4a'),
  },
  {
    id: 'rushing_river',
    color: '#6B9FD4',
    source: require('../../assets/audio/Rushing River Dreams.m4a'),
  },
  {
    id: 'theta_focus',
    color: '#62AE92',
    source: require('../../assets/audio/bineural-thetafrq.m4a'),
  },
  {
    id: 'slow_binaural',
    color: '#C27F9C',
    source: require('../../assets/audio/slow-bineural-6hz.m4a'),
  },
  {
    id: 'ambient_pulse',
    color: '#5FA8B5',
    source: require('../../assets/audio/ambient-60bpm-bineural.m4a'),
  },
  {
    id: 'modern_classical',
    color: '#B5A98C',
    source: require('../../assets/audio/modernclasical.m4a'),
  },
];

/**
 * `AudioPlayer` inherits `addListener` from expo-modules-core, which TypeScript cannot see here:
 * the package ships nested inside `expo` and is not meant to be installed directly. The shape is
 * declared locally instead of pulling in a dependency that Expo tells apps not to depend on.
 */
type ListeningPlayer = AudioPlayer & {
  addListener(
    event: 'playbackStatusUpdate',
    listener: (status: AudioStatus) => void
  ): { remove: () => void };
};

function createPlayer(trackId: string): AmbiencePlayer {
  const track = AUDIO_TRACKS.find((candidate) => candidate.id === trackId);
  if (!track) throw new Error(`Unknown track: ${trackId}`);
  const player = createAudioPlayer(track.source, { updateInterval: 1000 }) as ListeningPlayer;
  return Object.assign(player, {
    onceLoaded: (listener: () => void) => {
      const subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (!status.isLoaded) return;
        subscription.remove();
        listener();
      });
      return () => subscription.remove();
    },
  });
}

type AudioContextType = Pick<
  Ambience,
  'toggle' | 'beginSession' | 'setSessionTrack' | 'endSession'
> & {
  isPlaying: boolean;
  currentTrack: AudioTrack | null;
};

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [ambience] = useState(() => new Ambience(createPlayer));
  const { trackId, isPlaying } = useSyncExternalStore(ambience.subscribe, ambience.getState);

  useEffect(() => {
    // Ambience keeps playing while the person is off doing the step, which is the whole point.
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'duckOthers',
    }).catch((error) => console.warn('Failed to set up audio mode:', error));

    return ambience.release;
  }, [ambience]);

  const value = useMemo(
    () => ({
      isPlaying,
      currentTrack: AUDIO_TRACKS.find((track) => track.id === trackId) ?? null,
      toggle: ambience.toggle,
      beginSession: ambience.beginSession,
      setSessionTrack: ambience.setSessionTrack,
      endSession: ambience.endSession,
    }),
    [ambience, trackId, isPlaying]
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
};

export const useAudioContext = () => {
  const context = useContext(AudioContext);
  if (context === undefined) {
    throw new Error('useAudioContext must be used within an AudioProvider');
  }
  return context;
};
