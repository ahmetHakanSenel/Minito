import { Linking } from 'react-native';
import pages from './pages.json';

/**
 * Addresses of the website that carries the privacy policy, the terms and support.
 *
 * The page paths come from the same file the website is built from (scripts/build-site.mjs), so a
 * page cannot be renamed on one side only. The domain comes from EXPO_PUBLIC_SITE_URL. Without
 * it there is no website yet, and the app hides these links instead of opening a dead one.
 */
export type SitePage = keyof (typeof pages)['tr'];

export function siteUrl(
  page: SitePage,
  language: string,
  base: string | undefined = process.env.EXPO_PUBLIC_SITE_URL
): string | null {
  const origin = base?.trim().replace(/\/+$/, '');
  if (!origin?.startsWith('https://')) return null;
  const paths = language.split('-')[0] === 'tr' ? pages.tr : pages.en;
  return `${origin}${paths[page]}`;
}

/** Opens a page in the phone's browser. False when the phone has nothing to open it with. */
export async function openSitePage(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.warn('Could not open the website:', error);
    return false;
  }
}
