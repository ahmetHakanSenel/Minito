import { Directory, File, Paths } from 'expo-file-system';

/**
 * The copy of someone's data on its way to wherever they share it. It holds everything they wrote,
 * so it does not stay on the phone.
 *
 * It cannot go the moment the share sheet closes: the app that received it may still be reading.
 */
const PREFIX = 'minito-export-';
const STILL_IN_USE_MS = 60 * 60 * 1000;

export function clearExports(minAgeMs = STILL_IN_USE_MS): void {
  try {
    for (const item of new Directory(Paths.cache).list()) {
      if (!(item instanceof File) || !item.name.startsWith(PREFIX)) continue;
      const writtenAt = parseInt(item.name.slice(PREFIX.length), 10);
      if (!(Date.now() - writtenAt < minAgeMs)) item.delete();
    }
  } catch (error) {
    console.warn('exportFile: failed to clear old exports', error);
  }
}

export function writeExport(data: unknown): File {
  clearExports();
  const file = new File(Paths.cache, `${PREFIX}${Date.now()}.json`);
  file.create();
  file.write(JSON.stringify(data, null, 2));
  return file;
}
