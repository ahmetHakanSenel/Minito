import { clearExports, writeExport } from '../exportFile';

const mockCache = new Map<string, string>();

jest.mock('expo-file-system', () => {
  class File {
    name: string;
    constructor(_directory: string, name: string) {
      this.name = name;
    }
    create() {
      mockCache.set(this.name, '');
    }
    write(content: string) {
      mockCache.set(this.name, content);
    }
    delete() {
      mockCache.delete(this.name);
    }
  }
  class Directory {
    list() {
      return [...mockCache.keys()].map((name) => new File('cache', name));
    }
  }
  return { Directory, File, Paths: { cache: 'cache' } };
});

const HOUR = 60 * 60 * 1000;

it('clears old copies, and leaves a fresh one to the app still reading it', () => {
  const [old, fresh] = [Date.now() - 2 * HOUR, Date.now() - 1000].map(
    (at) => `minito-export-${at}.json`
  );
  for (const name of [old, fresh, 'image.png']) mockCache.set(name, '');

  const written = writeExport({ a: 1 });
  expect([...mockCache.keys()]).toEqual([fresh, 'image.png', written.name]);
  expect(JSON.parse(mockCache.get(written.name) ?? '')).toEqual({ a: 1 });

  clearExports(0);
  expect([...mockCache.keys()]).toEqual(['image.png']);
});
