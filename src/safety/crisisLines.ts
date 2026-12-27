/**
 * Support lines by the phone's region. Each number was read on the organisation's own website on
 * 26 December 2026 (docs/RUNBOOK.md, "Crisis lines"). A wrong number here is worse than none, so
 * a region without a checked line gets the general text only.
 */
export type CrisisLine = {
  name: string;
  /** As people in that country write it. */
  display: string;
  /** Digits only, for the dialler. */
  phone: string;
};

const CRISIS_LINES: Readonly<Record<string, CrisisLine>> = {
  US: { name: '988 Suicide & Crisis Lifeline', display: '988', phone: '988' },
  CA: { name: '9-8-8 Suicide Crisis Helpline', display: '988', phone: '988' },
  GB: { name: 'Samaritans', display: '116 123', phone: '116123' },
  IE: { name: 'Samaritans', display: '116 123', phone: '116123' },
  AU: { name: 'Lifeline', display: '13 11 14', phone: '131114' },
  NZ: { name: '1737', display: '1737', phone: '1737' },
};

export function crisisLineFor(regionCode: string | null | undefined): CrisisLine | null {
  return CRISIS_LINES[regionCode?.toUpperCase() ?? ''] ?? null;
}
