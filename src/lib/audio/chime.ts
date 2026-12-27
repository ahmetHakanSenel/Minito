import { createAudioPlayer } from 'expo-audio';

let enabled = true;

/** Applied app-wide from the saved preference. */
export function setChimeEnabled(value: boolean): void {
  enabled = value;
}

export function isChimeEnabled(): boolean {
  return enabled;
}

// The sound is 3.2 seconds long; the player is let go once it has certainly finished.
const LENGTH_MS = 4_000;

/**
 * Two soft bell notes when a timer ends. A phone on a stand is not in anyone's hand, so vibration
 * alone tells nobody that the time is up. Drawn by scripts/build-chime.mjs.
 */
export function playChime(): void {
  if (!enabled) return;
  try {
    const player = createAudioPlayer(require('../../../assets/audio/chime.m4a'));
    player.volume = 0.9;
    player.play();
    setTimeout(() => player.remove(), LENGTH_MS);
  } catch {
    // A phone that cannot play it still vibrates and still shows that the time is up.
  }
}
