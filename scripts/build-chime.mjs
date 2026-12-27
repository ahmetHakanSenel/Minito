#!/usr/bin/env node
/**
 * Draws the sound that ends a timer: two soft bell notes, a fifth apart. Made here from sine waves
 * rather than taken from a sound library, so there is no licence to keep track of.
 *
 *   node scripts/build-chime.mjs      (needs ffmpeg)
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RATE = 44_100;
const SECONDS = 3.2;
// A bell's partials are not whole multiples; these are what make it ring rather than hum.
const PARTIALS = [
  { ratio: 1, gain: 1, decay: 1.1 },
  { ratio: 2, gain: 0.42, decay: 0.75 },
  { ratio: 2.76, gain: 0.16, decay: 0.4 },
  { ratio: 5.4, gain: 0.05, decay: 0.16 },
];
const NOTES = [
  { hz: 523.25, at: 0, gain: 0.8 },
  { hz: 783.99, at: 0.42, gain: 0.7 },
];

const samples = new Float64Array(RATE * SECONDS);
for (const note of NOTES) {
  for (let i = Math.floor(note.at * RATE); i < samples.length; i += 1) {
    const t = i / RATE - note.at;
    // A few milliseconds of rise: a note that starts at full height clicks.
    const attack = Math.min(1, t / 0.008);
    for (const { ratio, gain, decay } of PARTIALS) {
      samples[i] +=
        note.gain *
        gain *
        attack *
        Math.exp(-t / decay) *
        Math.sin(2 * Math.PI * note.hz * ratio * t);
    }
  }
}

const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
const fadeFrom = samples.length - RATE * 0.3;
const pcm = Buffer.alloc(samples.length * 2);
samples.forEach((value, i) => {
  const fade = i < fadeFrom ? 1 : (samples.length - i) / (samples.length - fadeFrom);
  pcm.writeInt16LE(Math.round((value / peak) * 0.85 * fade * 32_767), i * 2);
});

const dir = mkdtempSync(join(tmpdir(), 'chime-'));
const raw = join(dir, 'chime.pcm');
writeFileSync(raw, pcm);
const input = ['-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', raw];
execFileSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', ...input, '-c:a', 'aac', '-b:a', '96k', 'assets/audio/chime.m4a'],
  {
    stdio: 'inherit',
  }
);
// The same sound for the notification that ends a session while the app is away. It is played by
// the phone, not by the app, so it has to be a file both systems accept, named the Android way.
execFileSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', ...input, '-ar', '22050', 'assets/audio/session_end.wav'],
  { stdio: 'inherit' }
);
rmSync(dir, { recursive: true });
