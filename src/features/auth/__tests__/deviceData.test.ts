import { deleteUserAccount, isAccountGone, UserDataError } from '../../../lib/api/userData';
import { clearAccountFiles } from '../../../lib/storage/accountStore';
import { clearExports } from '../../../lib/storage/exportFile';
import { clearPlannerState } from '../../planner/plannerStorage';
import { eraseAccount, eraseGuest } from '../deviceData';

jest.mock('../../../lib/api/userData', () => {
  class UserDataError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  }
  return { UserDataError, deleteUserAccount: jest.fn(async () => {}), isAccountGone: jest.fn() };
});
jest.mock('../../../lib/storage/accountStore', () => ({ clearAccountFiles: jest.fn() }));
jest.mock('../../../lib/storage/exportFile', () => ({ clearExports: jest.fn() }));
jest.mock('../../planner/plannerStorage', () => ({ clearPlannerState: jest.fn() }));

const mockedDelete = jest.mocked(deleteUserAccount);

beforeEach(() => jest.clearAllMocks());

describe('eraseGuest', () => {
  it('keeps the device copy when the server could not delete the account', async () => {
    for (const error of [new Error('offline'), new UserDataError('down', 503)]) {
      mockedDelete.mockRejectedValueOnce(error);
      await expect(eraseGuest('g')).rejects.toBe(error);
    }
    expect(clearPlannerState).not.toHaveBeenCalled();
    expect(clearAccountFiles).not.toHaveBeenCalled();
  });

  it('can finish what an interrupted attempt began', async () => {
    mockedDelete.mockRejectedValueOnce(new UserDataError('Unauthorized', 401));
    await eraseGuest('g');
    expect(clearPlannerState).toHaveBeenCalledWith('g');
    expect(clearAccountFiles).toHaveBeenCalledWith('g');
  });
});

describe('eraseAccount', () => {
  it('finishes when the server deleted the account but its answer was lost', async () => {
    for (const error of [new Error('timeout'), new UserDataError('Unauthorized', 401)]) {
      jest.clearAllMocks();
      mockedDelete.mockRejectedValueOnce(error);
      jest.mocked(isAccountGone).mockResolvedValueOnce(true);
      await eraseAccount('u');
      expect(clearPlannerState).toHaveBeenCalledWith('u');
      expect(clearAccountFiles).toHaveBeenCalledWith('u');
      expect(clearExports).toHaveBeenCalledWith(0);
    }
  });

  it('does not take a session ended elsewhere for a deleted account', async () => {
    const error = new UserDataError('Unauthorized', 401);
    mockedDelete.mockRejectedValueOnce(error);
    jest.mocked(isAccountGone).mockResolvedValueOnce(false);
    await expect(eraseAccount('u')).rejects.toBe(error);
    expect(clearPlannerState).not.toHaveBeenCalled();
    expect(clearAccountFiles).not.toHaveBeenCalled();
  });
});
