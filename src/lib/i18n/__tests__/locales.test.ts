import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import en from '../locales/en.json';
import tr from '../locales/tr.json';

type Tree = { [key: string]: string | number | Tree | Tree[] | string[] };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const entries = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object') {
      // An array is a tree whose keys are its positions.
      for (const [nested, text] of flatten(value as Tree, path)) entries.set(nested, text);
    } else {
      entries.set(path, String(value));
    }
  }
  return entries;
}

function placeholders(text: string): string[] {
  return [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((match) => match[1]).sort();
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === '__tests__' || name === 'node_modules' ? [] : sourceFiles(path);
    }
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

const english = flatten(en as unknown as Tree);
const turkish = flatten(tr as unknown as Tree);
const root = join(__dirname, '..', '..', '..', '..');

describe('locales', () => {
  it('have exactly the same keys', () => {
    const missingInTurkish = [...english.keys()].filter((key) => !turkish.has(key));
    const missingInEnglish = [...turkish.keys()].filter((key) => !english.has(key));
    expect({ missingInTurkish, missingInEnglish }).toEqual({
      missingInTurkish: [],
      missingInEnglish: [],
    });
  });

  it('have no empty strings', () => {
    const empty = [...english, ...turkish].filter(([, text]) => text.trim() === '');
    expect(empty).toEqual([]);
  });

  // Minito talks like a friend. "siz" crept in on the screens written last, sign-in and privacy.
  it('call the reader "sen" everywhere in Turkish', () => {
    const formal =
      /\p{L}[ıiuü]n[ıiuü]z|(?<!\p{L})siz(?:e|i|in|den|de)?(?!\p{L})|(?<!\p{L})(?:deney|gir|ed|yap|ol|kullan|sil|indir|yönet|böl|onayla|kontrol ed)[y]?[ıiuü]n(?!\p{L})/iu;
    expect([...turkish].filter(([, text]) => formal.test(text))).toEqual([]);
  });

  // "No breakdowns yet" is what the app used to tell people who came to it overwhelmed.
  it('never call a plan a "breakdown" in English, where the word also means a collapse', () => {
    expect([...english].filter(([, text]) => /breakdown/i.test(text))).toEqual([]);
  });

  it('use the same interpolation placeholders in both languages', () => {
    const mismatched = [...english].filter(
      ([key, text]) => placeholders(text).join() !== placeholders(turkish.get(key) ?? '').join()
    );
    expect(mismatched.map(([key]) => key)).toEqual([]);
  });

  it('resolve every static translation key used in the code', () => {
    const files = [...sourceFiles(join(root, 'app')), ...sourceFiles(join(root, 'src'))];
    const missing = new Set<string>();
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      // `t('a.b')` and `i18n.t("a.b")`; dynamic keys are out of reach of a static check.
      for (const match of source.matchAll(/\bt\(\s*['"]([\w-]+(?:\.[\w-]+)+)['"]/g)) {
        // A plural lives under `_one` and `_other`; the count picks between them. A list is
        // asked for as a whole, so what exists is its first entry.
        const isKnown =
          english.has(match[1]) ||
          english.has(`${match[1]}_other`) ||
          [...english.keys()].some((key) => key.startsWith(`${match[1]}.0`));
        if (!isKnown) missing.add(`${match[1]} (${file.slice(root.length + 1)})`);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
