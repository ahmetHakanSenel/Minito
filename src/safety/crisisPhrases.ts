/**
 * Plain statements of self-harm, recognised on the phone.
 *
 * The server's moderation is the real check and catches far more. This one is for text that never
 * gets there, because there is no connection or the person has not allowed AI: "break it into five
 * minutes" is the wrong answer to someone who writes that they want to die. Showing support to
 * someone who did not need it is the smaller mistake, so an essay about suicide matches too.
 *
 * Written without Turkish letters, because plenty of people type without them.
 */
const CRISIS_PHRASES = [
  'intihar',
  'kendimi oldur',
  'canima kiy',
  'hayatima son ver',
  'olmek istiyorum',
  'yasamak istemiyorum',
  'kendime zarar ver',
  'kendimi kes',
  'suicid',
  'kill myself',
  'end my life',
  'want to die',
  'hurt myself',
  'harm myself',
  'self harm',
  'cut myself',
];

function simplified(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[^a-z]+/g, ' ');
}

export function looksLikeCrisis(text: string): boolean {
  const plain = simplified(text);
  return CRISIS_PHRASES.some((phrase) => plain.includes(phrase));
}
