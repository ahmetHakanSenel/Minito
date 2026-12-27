import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../../../components/feedback/Dialog';
import { UserDataError } from '../../../lib/api/userData';
import { haptics } from '../../../lib/ui/haptics';
import { eraseGuest } from '../deviceData';
import { useAuth } from './AuthContext';

/**
 * Signing out, asked the same way wherever it is offered.
 *
 * For a guest it is not the same act. Nothing can sign them back in, so their plans would stay on
 * the server with no one able to read or delete them. Leaving therefore deletes them, and the
 * question says so.
 */
export function useLeaveAccount() {
  const { t } = useTranslation();
  const dialog = useDialog();
  const { user, isGuest, signOut } = useAuth();
  const [isLeaving, setIsLeaving] = useState(false);

  const leave = useCallback(async () => {
    const confirmed = await dialog.confirm(
      isGuest
        ? {
            title: t('account.leaveTitle'),
            message: t('account.leaveMessage'),
            confirmLabel: t('account.leaveConfirm'),
            cancelLabel: t('account.stay'),
            destructive: true,
          }
        : {
            title: t('settings.signOutConfirmTitle'),
            message: t('settings.signOutConfirmMessage'),
            confirmLabel: t('settings.signOut'),
            cancelLabel: t('common.cancel'),
            destructive: true,
          }
    );
    if (!confirmed) return;

    const fail = (message: string) => {
      haptics.error();
      return dialog.alert({ title: t('common.error'), message: t(message) });
    };
    setIsLeaving(true);
    try {
      if (isGuest && user) {
        try {
          await eraseGuest(user.id);
        } catch (error) {
          // Without an answer from the server there is no knowing whether it was deleted.
          await fail(
            error instanceof UserDataError ? 'errors.deleteFailed' : 'errors.deleteUnconfirmed'
          );
          return;
        }
      }
      // The root auth guard moves to the login screen once the session is cleared.
      await signOut().catch(() =>
        // A guest's plans are gone by now, and saying they are not would be untrue.
        fail(isGuest ? 'privacy.deleteAccount.stillSignedIn' : 'errors.signOutFailed')
      );
    } finally {
      setIsLeaving(false);
    }
  }, [dialog, isGuest, signOut, t, user]);

  return { leave, isLeaving };
}
