import { unstickStep } from '../unstickStep';
import { STUCK_REASONS } from '../breakTask';
import { tracedAxios } from '../../requestTracing';
import { getSupabase } from '../../../data/supabase/client';
import { loadAiConsent } from '../../storage/aiConsentStore';

jest.mock('../../requestTracing', () => ({
  tracedAxios: { post: jest.fn() },
  newRequestId: jest.fn(() => 'client-trace-id'),
}));
jest.mock('../../../data/supabase/client', () => {
  const client = { auth: { getSession: jest.fn() } };
  return { getSupabase: jest.fn(() => client) };
});
jest.mock('../../storage/aiConsentStore', () => ({ loadAiConsent: jest.fn() }));
jest.mock('../../deviceId', () => ({ getDeviceId: jest.fn(async () => 'device-hash') }));
jest.mock('../../i18n/config', () => ({
  __esModule: true,
  default: { language: 'en', t: (key: string) => key },
}));

const mockedPost = jest.mocked(tracedAxios.post);
const step = {
  id: 'step-2',
  title: 'Wipe the counter',
  instruction: 'All of it.',
  estimatedMinutes: 5,
  difficulty: 'medium' as const,
};
const small = (n: number) => ({ id: `step-${n}`, title: `Small ${n}`, estimated_minutes: 1 });
const local = { status: 'ready', source: 'local' };

beforeAll(() => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(loadAiConsent).mockResolvedValue('granted');
  jest.mocked(getSupabase().auth.getSession).mockResolvedValue({
    data: { session: { access_token: 'jwt' } },
    error: null,
  } as never);
});

describe('unstickStep', () => {
  it('sends the step and the reason, and returns the smaller steps', async () => {
    mockedPost.mockResolvedValue({
      data: { success: true, unstuck: { note: ' That was a lot. ', steps: [small(1), small(2)] } },
    });

    await expect(unstickStep('Clean the kitchen', step, 'too_big')).resolves.toMatchObject({
      status: 'ready',
      source: 'model',
      note: 'That was a lot.',
      steps: [{ title: 'Small 1' }, { title: 'Small 2' }],
    });
    expect(mockedPost).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        input: 'Clean the kitchen',
        stuck: { title: 'Wipe the counter', instruction: 'All of it.', reason: 'too_big' },
      }),
      expect.anything()
    );
  });

  it('sends nothing without permission, and still helps', async () => {
    jest.mocked(loadAiConsent).mockResolvedValue('declined');
    for (const reason of STUCK_REASONS) {
      const result = await unstickStep('Clean the kitchen', step, reason);
      expect(result).toMatchObject({ ...local, note: `stuck.local.${reason}.note` });
    }
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it.each([
    // An older server ignores `stuck` and sends a whole new plan, which must not land mid-plan.
    ['a server that predates the request', { success: true, breakdown: { steps: [small(1)] } }],
    ['a reply too small to replace a step', { success: true, unstuck: { steps: [small(1)] } }],
    ['a refusal that is no crisis', { fallback_reason: 'CONTENT_FLAGGED', crisis: false }],
  ])('uses its own steps for %s', async (_case, data) => {
    mockedPost.mockResolvedValue({ data });
    await expect(unstickStep('Clean', step, 'too_big')).resolves.toMatchObject(local);
  });

  it('uses its own steps when the request fails or nobody is signed in', async () => {
    mockedPost.mockRejectedValueOnce(new Error('Network Error'));
    await expect(unstickStep('Clean', step, 'dread')).resolves.toMatchObject(local);

    jest.mocked(getSupabase().auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    });
    await expect(unstickStep('Clean', step, 'dread')).resolves.toMatchObject(local);
  });

  it('answers a crisis with support, on the server and on the phone', async () => {
    mockedPost.mockResolvedValue({ data: { success: false, fallback_reason: 'CONTENT_FLAGGED' } });
    await expect(unstickStep('Clean', step, 'dread')).resolves.toEqual({ status: 'crisis' });

    jest.mocked(loadAiConsent).mockResolvedValue('declined');
    await expect(unstickStep('I want to die', step, 'dread')).resolves.toEqual({
      status: 'crisis',
    });
  });
});
