import { useEffect, useRef } from 'react';
import { Accelerometer } from 'expo-sensors';
import { createPickupDetector, magnitude } from '../../lib/focus/pickupDetector';

// Ten readings a second is enough for a rule measured in seconds, and cheap enough to run for an
// hour. The rule itself lives in lib/focus/pickupDetector.
const SENSOR_INTERVAL_MS = 100;
// Settling the phone after starting, resuming or turning it is not a pickup.
const GRACE_MS = 5_000;

/** Calls back once each time the phone is picked up and used. `placement` changing means it was
 * just turned or set down on purpose, which starts the grace period again. */
export function usePickups(isActive: boolean, placement: string, onPickup: () => void): void {
  const graceUntilRef = useRef(0);
  const onPickupRef = useRef(onPickup);
  useEffect(() => {
    onPickupRef.current = onPickup;
  }, [onPickup]);

  useEffect(() => {
    graceUntilRef.current = Date.now() + GRACE_MS;
  }, [isActive, placement]);

  useEffect(() => {
    if (!isActive) return;
    const detector = createPickupDetector(Date.now());
    Accelerometer.setUpdateInterval(SENSOR_INTERVAL_MS);
    const subscription = Accelerometer.addListener((reading) => {
      const now = Date.now();
      // Samples during the grace period still feed the detector, so putting the phone down in it
      // drains the budget rather than leaving it primed to fire straight after.
      const isPickedUp = detector.sample(magnitude(reading), now);
      if (isPickedUp && now >= graceUntilRef.current) onPickupRef.current();
    });
    return () => subscription.remove();
  }, [isActive]);
}
