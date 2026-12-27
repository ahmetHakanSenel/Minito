import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import pages from '../pages.json';
import { siteUrl } from '../links';

const root = join(__dirname, '../../../..');

describe('siteUrl', () => {
  it('opens the page in the language of the app', () => {
    expect(siteUrl('privacy', 'tr', 'https://example.test')).toBe('https://example.test/gizlilik/');
    expect(siteUrl('privacy', 'en-GB', 'https://example.test/')).toBe(
      'https://example.test/en/privacy/'
    );
  });

  it('falls back to English for a language the website does not have', () => {
    expect(siteUrl('terms', 'de', 'https://example.test')).toBe('https://example.test/en/terms/');
  });

  it('gives no link while there is no website, or it is not served securely', () => {
    expect(siteUrl('privacy', 'tr', undefined)).toBeNull();
    expect(siteUrl('privacy', 'tr', '  ')).toBeNull();
    expect(siteUrl('privacy', 'tr', 'http://example.test')).toBeNull();
  });
});

describe('the website', () => {
  it('has the same pages in both languages, each with its text', () => {
    expect(Object.keys(pages.en)).toEqual(Object.keys(pages.tr));
    for (const [language, paths] of Object.entries(pages)) {
      for (const name of Object.keys(paths)) {
        expect(existsSync(join(root, `site/pages/${language}/${name}.html`))).toBe(true);
      }
    }
  });

  it('says that Minito is not a medical device, on every page', () => {
    const layout = readFileSync(join(root, 'scripts/build-site.mjs'), 'utf8');
    expect(layout).toContain('Tıbbi cihaz değildir');
    expect(layout).toContain('It is not a medical device');
  });
});
