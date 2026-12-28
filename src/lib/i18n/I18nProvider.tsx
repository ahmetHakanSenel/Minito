import React, { useEffect, useState, ReactNode } from 'react';
import i18n, { initI18n, saveLanguagePreference } from './config';
import { I18nextProvider } from 'react-i18next';

interface I18nProviderProps {
  children: ReactNode;
}

/**
 * I18n Provider Component
 * Initializes i18n and provides language context
 */
export function I18nProvider({ children }: I18nProviderProps) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initialize = async () => {
      try {
        await initI18n();
        setIsReady(true);
      } catch (error) {
        console.error('Failed to initialize i18n:', error);
        setIsReady(true); // Continue anyway (fail-soft)
      }
    };

    initialize();
  }, []);

  // A moment under the splash screen; a spinner here would only flash between it and the app.
  if (!isReady) return null;

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

/**
 * Hook to change language
 */
export function useChangeLanguage() {
  const changeLanguage = async (language: string) => {
    try {
      await i18n.changeLanguage(language);
      await saveLanguagePreference(language as any);
    } catch (error) {
      console.error('Failed to change language:', error);
    }
  };

  return { changeLanguage };
}
