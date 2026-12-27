import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { openSitePage } from '../../lib/site/links';
import { useDialog } from './Dialog';

/** Opens a page of the website, or gives its address when the phone cannot. */
export function useOpenSitePage(): (url: string) => Promise<void> {
  const { t } = useTranslation();
  const dialog = useDialog();
  return useCallback(
    async (url) => {
      if (await openSitePage(url)) return;
      await dialog.alert({ title: t('errors.pageTitle'), message: t('errors.page', { url }) });
    },
    [dialog, t]
  );
}
