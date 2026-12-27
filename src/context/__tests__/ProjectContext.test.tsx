import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useAuth } from '../../features/auth/controller/AuthContext';
import { plannerRemote } from '../../features/planner/plannerRemote';
import { ProjectProvider, useProjects } from '../ProjectContext';

jest.mock('../../features/auth/controller/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../features/planner/plannerRemote', () => ({
  plannerRemote: { pushProjects: jest.fn(), pushTasks: jest.fn(), pull: jest.fn() },
}));
jest.mock('../../features/planner/plannerStorage', () => {
  const { EMPTY_PLANNER_STATE } = jest.requireActual('../../features/planner/model');
  return {
    loadPlannerState: async () => ({ state: EMPTY_PLANNER_STATE, hadLegacy: false }),
    createPlannerPersister: () => ({ save: async () => {} }),
    retireLegacyProjects: async () => {},
  };
});
jest.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
jest.mock('../../lib/ui/haptics', () => ({ haptics: {} }));
jest.mock('../../lib/i18n/config', () => ({}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let renderer: ReactTestRenderer;
let isAwaiting: boolean | undefined;

function Probe({ onRead }: { onRead: (value: boolean) => void }) {
  onRead(useProjects().isAwaitingFirstSync);
  return null;
}

async function open(isGuest: boolean) {
  jest.mocked(useAuth).mockReturnValue({ user: { id: 'me' }, isGuest } as never);
  await act(async () => {
    renderer = create(
      <ProjectProvider>
        <Probe onRead={(value) => (isAwaiting = value)} />
      </ProjectProvider>
    );
  });
}

/** Lets the sync that is waiting on its timer start. */
const runSync = () => act(() => jest.advanceTimersByTimeAsync(0));

beforeEach(() => {
  jest.useFakeTimers();
  isAwaiting = undefined;
});

afterEach(() => {
  act(() => renderer.unmount());
  jest.useRealTimers();
});

it('never keeps a guest waiting for projects from elsewhere', async () => {
  jest.mocked(plannerRemote.pull).mockReturnValue(new Promise(() => {}));
  await open(true);
  expect(isAwaiting).toBe(false);

  await runSync();
  expect(isAwaiting).toBe(false);
});

it('keeps an account waiting until its first sync has come through', async () => {
  let arrive = () => {};
  jest.mocked(plannerRemote.pull).mockReturnValue(
    new Promise((resolve) => {
      arrive = () => resolve({ projects: [], tasks: [] });
    })
  );
  await open(false);
  await runSync();
  expect(plannerRemote.pull).toHaveBeenCalled();
  expect(isAwaiting).toBe(true);

  await act(async () => arrive());
  expect(isAwaiting).toBe(false);
});
