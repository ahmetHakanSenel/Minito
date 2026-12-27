import { breakTask } from '../../../lib/api/breakTask';
import { FallbackReason } from '../../../safety';
import { suggestSubtasks } from '../suggestSubtasks';

jest.mock('../../../lib/api/breakTask', () => ({ breakTask: jest.fn() }));

const mockedBreakTask = jest.mocked(breakTask);

const step = (title: string) => ({
  id: title,
  title,
  instruction: '',
  estimatedMinutes: 2,
  difficulty: 'easy' as const,
});

describe('suggestSubtasks', () => {
  it('offers the step titles of a real plan, each once', async () => {
    mockedBreakTask.mockResolvedValue({
      success: true,
      source: 'model',
      steps: [step('Dosyayı aç'), step('Başlıkları yaz'), step('Dosyayı aç')],
    });

    await expect(suggestSubtasks('Bitirme tezi')).resolves.toEqual({
      status: 'ready',
      titles: ['Dosyayı aç', 'Başlıkları yaz'],
    });
  });

  it.each(['offline', 'fallback'] as const)(
    'does not pass %s steps off as suggestions for this project',
    async (source) => {
      mockedBreakTask.mockResolvedValue({ success: true, source, steps: [step('Genel adım')] });

      await expect(suggestSubtasks('Bitirme tezi')).resolves.toEqual({ status: 'unavailable' });
    }
  );

  it('says when it is the permission that is missing', async () => {
    mockedBreakTask.mockResolvedValue({ success: true, source: 'withheld', steps: [step('Adım')] });

    await expect(suggestSubtasks('Bitirme tezi')).resolves.toEqual({ status: 'needsConsent' });
  });

  it.each([
    [true, 'crisis'],
    [undefined, 'crisis'],
    [false, 'refused'],
  ])('answers flagged text with crisis=%s as %s', async (crisis, status) => {
    mockedBreakTask.mockResolvedValue({
      success: false,
      fallbackReason: FallbackReason.CONTENT_FLAGGED,
      crisis,
    });

    await expect(suggestSubtasks('…')).resolves.toEqual({ status });
  });

  it('tells a used-up allowance apart from everything else that can fail', async () => {
    mockedBreakTask.mockResolvedValueOnce({
      success: false,
      fallbackReason: FallbackReason.RATE_DOWN,
    });
    await expect(suggestSubtasks('Bitirme tezi')).resolves.toEqual({ status: 'limited' });

    mockedBreakTask.mockResolvedValueOnce({
      success: false,
      fallbackReason: FallbackReason.VALIDATION,
    });
    await expect(suggestSubtasks('Bitirme tezi')).resolves.toEqual({ status: 'unavailable' });
  });
});
