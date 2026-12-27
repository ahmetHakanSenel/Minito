import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../../../components/feedback/Dialog';
import { loadAiConsent, saveAiConsent } from '../../../lib/storage/aiConsentStore';
import { looksLikeCrisis } from '../../../safety';

/**
 * Asks once whether the person's text may go to the AI provider.
 *
 * It only asks. `breakTask` is what holds the text back, so a screen that forgets to call this
 * gets ready-made steps rather than sending text nobody agreed to.
 */
export function useAiConsent() {
  const { t } = useTranslation();
  const dialog = useDialog();

  return useCallback(
    async (text: string): Promise<void> => {
      if ((await loadAiConsent()) !== null) return;
      // Someone in crisis is not stopped for a permission; without one they still get support.
      if (looksLikeCrisis(text)) return;
      const isAllowed = await dialog.ask({
        title: t('aiConsent.title'),
        message: `${t('aiConsent.message')}\n\n${t('aiConsent.changeLater')}`,
        confirmLabel: t('aiConsent.allow'),
        cancelLabel: t('aiConsent.decline'),
      });
      // Put away without an answer. This once the text stays here, and it is asked again.
      if (isAllowed === null) return;
      if (await saveAiConsent(isAllowed ? 'granted' : 'declined')) return;
      // After a no, what follows is what was chosen anyway. After a yes it is not.
      if (isAllowed) {
        await dialog.alert({ title: t('common.error'), message: t('aiConsent.saveFailed') });
      }
    },
    [dialog, t]
  );
}
