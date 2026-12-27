import {
  cleanResetCode,
  isEmailAddress,
  isPasswordLongEnough,
  isResetCode,
  secondsUntilResend,
} from '../credentials';

describe('credentials', () => {
  it('accepts an address and turns down what cannot be one', () => {
    expect(isEmailAddress('a@b.co')).toBe(true);
    expect(isEmailAddress('a@b')).toBe(false);
    expect(isEmailAddress('a b@c.co')).toBe(false);
  });

  it('asks for at least six characters', () => {
    expect(isPasswordLongEnough('12345')).toBe(false);
    expect(isPasswordLongEnough('123456')).toBe(true);
  });

  it('reads a code pasted with spaces', () => {
    expect(cleanResetCode(' 123 456\n')).toBe('123456');
    expect(isResetCode('123456')).toBe(true);
    expect(isResetCode('12345678')).toBe(true);
    expect(isResetCode('12345')).toBe(false);
  });

  it('counts down to the next code', () => {
    expect(secondsUntilResend(0, 0)).toBe(60);
    expect(secondsUntilResend(0, 30_500)).toBe(30);
    expect(secondsUntilResend(0, 61_000)).toBe(0);
  });

  it('never waits longer than a minute, even when the clock is moved back', () => {
    expect(secondsUntilResend(1_000_000, 0)).toBe(60);
  });
});
