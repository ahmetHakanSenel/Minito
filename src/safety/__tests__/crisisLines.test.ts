import { crisisLineFor } from '../crisisLines';

describe('crisisLineFor', () => {
  it('knows the line of the region the phone is set to', () => {
    expect(crisisLineFor('US')?.phone).toBe('988');
    expect(crisisLineFor('gb')?.phone).toBe('116123');
  });

  it('offers nothing where no line has been checked, instead of a number that may be wrong', () => {
    expect(crisisLineFor('TR')).toBeNull();
    expect(crisisLineFor('DE')).toBeNull();
    expect(crisisLineFor(null)).toBeNull();
    expect(crisisLineFor(undefined)).toBeNull();
  });

  it('gives the dialler digits only', () => {
    for (const region of ['US', 'CA', 'GB', 'IE', 'AU', 'NZ']) {
      const line = crisisLineFor(region);
      expect(line?.phone).toMatch(/^\d+$/);
      expect(line?.display.replace(/\D/g, '')).toBe(line?.phone);
    }
  });
});
