import { deleteUserAccount, UserDataError } from '../../lib/api/userData';
import { clearAccountFiles } from '../../lib/storage/accountStore';
import { clearPlannerState } from '../planner/plannerStorage';

/** Removes everything this phone keeps for an account that no longer exists. */
export async function clearDeviceData(userId: string): Promise<void> {
  await Promise.all([clearPlannerState(userId), clearAccountFiles(userId)]);
}

/**
 * Deletes a guest and all they made, on the server and then here. The server goes first: if that
 * fails they are still signed in and nothing has been lost.
 */
export async function eraseGuest(userId: string): Promise<void> {
  await deleteUserAccount().catch((error: unknown) => {
    // Rejected as nobody: an earlier attempt deleted the account and then lost the connection
    // before signing out. Stopping here would keep them inside an account that is gone.
    if (!(error instanceof UserDataError && error.status === 401)) throw error;
  });
  await clearDeviceData(userId);
}
