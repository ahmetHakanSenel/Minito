import { deleteUserAccount, isAccountGone, UserDataError } from '../../lib/api/userData';
import { clearAccountFiles } from '../../lib/storage/accountStore';
import { clearExports } from '../../lib/storage/exportFile';
import { clearPlannerState } from '../planner/plannerStorage';

/** Removes everything this phone keeps for an account that no longer exists. */
export async function clearDeviceData(userId: string): Promise<void> {
  clearExports(0);
  await Promise.all([clearPlannerState(userId), clearAccountFiles(userId)]);
}

/**
 * Deletes an account, on the server and then here. The answer can be lost on the way back after the
 * server has done its part, so a failure is checked before it is believed.
 */
export async function eraseAccount(userId: string): Promise<void> {
  await deleteUserAccount().catch(async (error: unknown) => {
    if (!(await isAccountGone())) throw error;
  });
  await clearDeviceData(userId);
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
