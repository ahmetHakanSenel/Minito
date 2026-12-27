import { getSupabase } from '../data/supabase/client';
import type { UsageEvent } from '../lib/usage/usageEvents';

/**
 * Stores usage events for the signed-in person. The table is closed to clients; the function
 * behind this takes a fixed set of names and ignores what it has already stored, so sending a
 * batch again is harmless.
 */
async function record(events: UsageEvent[]): Promise<void> {
  const { error } = await getSupabase().rpc('record_usage_events', { p_events: events });
  if (error) throw error;
}

export const usageRepository = { record };
