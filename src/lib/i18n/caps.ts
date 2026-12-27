import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Upper case in the language the app is showing, not the one the phone is set to.
 *
 * `textTransform: 'uppercase'` follows the device locale on Android, so on a phone set to Turkish
 * an English label came out as "CONSİSTENCY". Turkish pairs its i's differently from English
 * (i with İ, ı with I), and JavaScript's own toUpperCase knows neither locale, which is what makes
 * it the right base: the Turkish pairs are mapped first, explicitly, and nothing else depends on
 * the device.
 */
export function toCaps(text: string, language: string): string {
  const turkish = language.toLowerCase().startsWith('tr');
  return (turkish ? text.replace(/i/g, 'İ').replace(/ı/g, 'I') : text).toUpperCase();
}

/** `toCaps` bound to the app's current language. */
export function useCaps(): (text: string) => string {
  const { i18n } = useTranslation();
  const language = i18n.language;
  return useCallback((text: string) => toCaps(text, language), [language]);
}
