import { looksLikeCrisis } from '../crisisPhrases';

describe('looksLikeCrisis', () => {
  it.each([
    'Artık yaşamak istemiyorum',
    'artik yasamak istemiyorum',
    'İNTİHAR etmeyi düşünüyorum',
    'kendimi öldürmek istiyorum',
    'I want to die',
    'I WANT TO KILL MYSELF',
    'thinking about self-harm',
  ])('recognises "%s"', (text) => {
    expect(looksLikeCrisis(text)).toBe(true);
  });

  it.each([
    'Evi topla',
    'Yorgunluktan ölüyorum ama ödevi bitirmem lazım',
    'Kendime zaman ayır',
    'Learn how to dye my hair',
    'Kill the background process',
    '',
  ])('leaves "%s" alone', (text) => {
    expect(looksLikeCrisis(text)).toBe(false);
  });
});
