import { AxiosError, AxiosHeaders } from 'axios';
import { AuthRetryableFetchError } from '@supabase/supabase-js';
import { breakTask } from '../breakTask';
import { tracedAxios } from '../../requestTracing';
import { getDeviceId } from '../../deviceId';
import { getSupabase } from '../../../data/supabase/client';
import { FallbackReason } from '../../../safety';
import { loadAiConsent } from '../../storage/aiConsentStore';

jest.mock('../../requestTracing', () => ({
  tracedAxios: { post: jest.fn() },
  newRequestId: jest.fn(() => 'client-trace-id'),
}));
jest.mock('../../../data/supabase/client', () => {
  const client = {
    auth: { getSession: jest.fn() },
  };
  return { getSupabase: jest.fn(() => client) };
});
jest.mock('../../storage/aiConsentStore', () => ({ loadAiConsent: jest.fn() }));
jest.mock('../../deviceId', () => ({ getDeviceId: jest.fn(async () => 'device-hash') }));
jest.mock('../../i18n/config', () => ({
  __esModule: true,
  default: { language: 'tr-TR' },
}));
jest.mock('../../offlineFallback', () => ({
  getOfflineFallbackSteps: jest.fn(() => [
    {
      id: 'step-1',
      title: 'Take one small step',
      instruction: '',
      estimatedMinutes: null,
      difficulty: null,
    },
  ]),
}));

const mockedPost = jest.mocked(tracedAxios.post);
const mockedGetSession = jest.mocked(getSupabase().auth.getSession);

function httpError(status: number, data: unknown = {}): AxiosError {
  const headers = new AxiosHeaders();
  return new AxiosError(`HTTP ${status}`, 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    statusText: '',
    headers,
    config: { headers },
    data,
  });
}

beforeAll(() => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(loadAiConsent).mockResolvedValue('granted');
  mockedGetSession.mockResolvedValue({
    data: { session: { access_token: 'jwt' } },
    error: null,
  } as never);
});

describe('breakTask', () => {
  it.each([null, 'declined'] as const)(
    'keeps the text on the phone while the permission is %s',
    async (consent) => {
      jest.mocked(loadAiConsent).mockResolvedValue(consent);

      await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
        success: true,
        source: 'withheld',
      });
      expect(mockedPost).not.toHaveBeenCalled();
    }
  );

  it('gives offline steps, not a sign-in, when an old session cannot be renewed', async () => {
    mockedGetSession.mockResolvedValue({
      data: { session: null },
      error: new AuthRetryableFetchError('Network request failed', 0),
    } as never);

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      success: true,
      source: 'offline',
    });
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('does not wait for as long as Auth keeps trying', async () => {
    jest.useFakeTimers();
    try {
      mockedGetSession.mockReturnValue(new Promise(() => {}) as never);
      const result = breakTask('Clean the kitchen');
      await jest.advanceTimersByTimeAsync(6_000);
      await expect(result).resolves.toMatchObject({ success: true, source: 'offline' });
    } finally {
      jest.useRealTimers();
    }
  });

  it('offers crisis support for text the server never saw', async () => {
    const crisis = { success: false, fallbackReason: FallbackReason.CONTENT_FLAGGED, crisis: true };

    mockedPost.mockRejectedValueOnce(new Error('Network Error'));
    await expect(breakTask('I want to die')).resolves.toMatchObject(crisis);

    jest.mocked(loadAiConsent).mockResolvedValue('declined');
    await expect(breakTask('I want to die')).resolves.toMatchObject(crisis);
  });

  // The server can only guess the language of a short task, and used to guess English. The app
  // has never had to guess: this is the language its own interface is in.
  it('tells the server what language the app is running in', async () => {
    mockedPost.mockResolvedValue({ data: { success: true, breakdown: undefined } });

    await breakTask('kargo');

    expect(mockedPost).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ input: 'kargo', language: 'tr' }),
      expect.anything()
    );
  });

  it('maps a structured response and keeps the server-issued request id for feedback', async () => {
    mockedPost.mockResolvedValue({
      data: {
        success: true,
        breakdown: {
          language: 'en',
          empathy_bridge: 'Kitchens feel endless, I know.',
          first_step_hook: 'Stand up.',
          steps: [
            {
              id: 'step-1',
              title: 'Carry three cups to the sink',
              instruction: 'No washing yet.',
              estimated_minutes: 2,
              difficulty: 'easy',
            },
          ],
          stopping_point: 'You can stop here.',
        },
        meta: {
          prompt_version: 'task-breakdown-v2',
          source: 'repaired',
          request_id: 'server-row-id',
        },
        token_usage: 420,
        latency_ms: 2300,
      },
    } as never);

    await expect(breakTask('  Clean the kitchen  ')).resolves.toEqual({
      success: true,
      empathyBridge: 'Kitchens feel endless, I know.',
      firstStepHook: 'Stand up.',
      stoppingPoint: 'You can stop here.',
      steps: [
        {
          id: 'step-1',
          title: 'Carry three cups to the sink',
          instruction: 'No washing yet.',
          estimatedMinutes: 2,
          difficulty: 'easy',
        },
      ],
      requestId: 'server-row-id',
      source: 'repaired',
      promptVersion: 'task-breakdown-v2',
      tokenUsage: 420,
      latencyMs: 2300,
    });

    // One tracing id, in the body and the header alike, so client and server logs line up.
    expect(mockedPost).toHaveBeenCalledWith(
      'https://project.supabase.co/functions/v1/break-task',
      { input: 'Clean the kitchen', request_id: 'client-trace-id', language: 'tr' },
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt',
          'x-request-id': 'client-trace-id',
        }),
      })
    );
  });

  it('refuses a success response whose steps are unusable', async () => {
    mockedPost.mockResolvedValue({
      data: { success: true, breakdown: { steps: [42, { title: '' }] } },
    } as never);

    // A malformed payload is a validation failure, not a plan with zero steps.
    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      success: false,
      fallbackReason: FallbackReason.VALIDATION,
    });
  });

  it('passes flagged content through as its own reason', async () => {
    mockedPost.mockResolvedValue({
      data: { success: false, fallback_reason: 'CONTENT_FLAGGED' },
    } as never);

    await expect(breakTask('something heavy')).resolves.toMatchObject({
      success: false,
      fallbackReason: FallbackReason.CONTENT_FLAGGED,
    });
  });

  it('carries whether flagged content is a crisis, and only when the server says', async () => {
    mockedPost.mockResolvedValueOnce({
      data: { success: false, fallback_reason: 'CONTENT_FLAGGED', crisis: false },
    } as never);
    await expect(breakTask('something')).resolves.toMatchObject({ crisis: false });

    mockedPost.mockResolvedValueOnce({
      data: { success: false, fallback_reason: 'CONTENT_FLAGGED' },
    } as never);
    const older = await breakTask('something');
    expect(older).not.toHaveProperty('crisis');
  });

  it('does not trust an unknown reason code from the network', async () => {
    mockedPost.mockResolvedValue({
      data: { success: false, fallback_reason: 'SOMETHING_NEW' },
    } as never);

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      fallbackReason: FallbackReason.VALIDATION,
    });
  });

  it.each([500, 503])('serves offline steps when the server answers %i', async (status) => {
    mockedPost.mockRejectedValue(httpError(status));

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      success: true,
      source: 'offline',
      steps: [{ title: 'Take one small step' }],
    });
  });

  it('serves offline steps when the request never gets an answer', async () => {
    mockedPost.mockRejectedValue(new AxiosError('timeout of 20000ms exceeded', 'ECONNABORTED'));

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({ source: 'offline' });
  });

  it('serves offline steps when no backend is configured', async () => {
    jest.mocked(getSupabase).mockImplementationOnce(() => {
      throw new Error('Supabase is not configured');
    });

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({ source: 'offline' });
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('surfaces rate limiting instead of hiding it behind offline steps', async () => {
    mockedPost.mockRejectedValue(httpError(429));

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      success: false,
      fallbackReason: FallbackReason.RATE_DOWN,
    });
  });

  it('passes on when the limit of this person opens, and whether they are a guest', async () => {
    mockedPost.mockRejectedValue(
      httpError(429, { limit: { scope: 'device', retry_after_seconds: 5400, is_guest: true } })
    );

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      fallbackReason: FallbackReason.RATE_DOWN,
      limit: { retryAfterSeconds: 5400, isGuest: true },
    });
  });

  // Someone on a crowded network has done nothing wrong and can do nothing about it.
  it.each(['network', 'system'])(
    'serves offline steps when the %s limit is full',
    async (scope) => {
      mockedPost.mockRejectedValue(
        httpError(429, { limit: { scope, retry_after_seconds: 60, is_guest: false } })
      );

      await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
        success: true,
        source: 'offline',
      });
    }
  );

  it('sends the hashed device id, and still asks when there is none', async () => {
    mockedPost.mockResolvedValue({ data: { success: true } });
    await breakTask('Clean the kitchen');
    expect(mockedPost.mock.calls[0][2]?.headers).toMatchObject({ 'x-device-id': 'device-hash' });

    jest.mocked(getDeviceId).mockResolvedValueOnce(null);
    await breakTask('Clean the kitchen');
    expect(mockedPost.mock.calls[1][2]?.headers).not.toHaveProperty('x-device-id');
  });

  it('reports a rejected session so the user can sign in again', async () => {
    mockedPost.mockRejectedValue(httpError(401));

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      success: false,
      fallbackReason: FallbackReason.AUTH_EXPIRED,
    });
  });

  it('does not call the server without a session', async () => {
    mockedGetSession.mockResolvedValueOnce({ data: { session: null }, error: null } as never);

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      success: false,
      fallbackReason: FallbackReason.AUTH_EXPIRED,
    });
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('treats other client errors as a rejected request', async () => {
    mockedPost.mockRejectedValue(httpError(400));

    await expect(breakTask('Clean the kitchen')).resolves.toMatchObject({
      fallbackReason: FallbackReason.VALIDATION,
    });
  });
});
