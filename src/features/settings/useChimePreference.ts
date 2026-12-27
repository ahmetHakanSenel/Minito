import { useCallback, useState } from 'react';
import { isChimeEnabled, playChime, setChimeEnabled } from '../../lib/audio/chime';
import { updatePreferences } from '../../lib/storage/preferencesStore';

export function useChimePreference() {
  const [enabled, setEnabled] = useState(isChimeEnabled);

  const update = useCallback(async (next: boolean) => {
    setEnabled(next);
    setChimeEnabled(next);
    // Turning it on is answered with the sound itself, so nobody has to wait out a timer to hear it.
    if (next) playChime();
    await updatePreferences({ chime: next });
  }, []);

  return { enabled, setEnabled: update };
}
