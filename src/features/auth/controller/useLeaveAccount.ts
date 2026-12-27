import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../../../components/feedback/Dialog';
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

    setIsLeaving(true);
    try {
      if (isGuest && user) await eraseGuest(user.id);
      // The root auth guard moves to the login screen once the session is cleared.
      await signOut();
    } catch {
      haptics.error();
      await dialog.alert({
        title: t('common.error'),
        message: t(isGuest ? 'errors.deleteFailed' : 'errors.signOutFailed'),
      });
    } finally {
      setIsLeaving(false);
    }
  }, [dialog, isGuest, signOut, t, user]);

  return { leave, isLeaving };
}
