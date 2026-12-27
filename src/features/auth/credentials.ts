const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// The length of the code is a server setting; Auth allows 6 to 10 digits.
const RESET_CODE_PATTERN = /^\d{6,10}$/;

export const MIN_PASSWORD_LENGTH = 6;
/** Auth refuses a second e-mail to the same address within a minute. */
export const RESEND_WAIT_SECONDS = 60;

export function isEmailAddress(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

export function isPasswordLongEnough(value: string): boolean {
  return value.length >= MIN_PASSWORD_LENGTH;
}

/** A code copied from an e-mail often brings spaces along. */
export function cleanResetCode(value: string): string {
  return value.replace(/\D/g, '');
}

export function isResetCode(value: string): boolean {
  return RESET_CODE_PATTERN.test(value);
}

/** Whole seconds until another code may be asked for; 0 when it may be asked for now. */
export function secondsUntilResend(sentAt: number, now: number): number {
  const left = Math.ceil(RESEND_WAIT_SECONDS - (now - sentAt) / 1000);
  // A phone clock moved back would otherwise lock the button for as long as it was moved.
  return Math.min(RESEND_WAIT_SECONDS, Math.max(0, left));
}
