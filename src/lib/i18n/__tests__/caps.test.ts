import { toCaps } from '../caps';

describe('toCaps', () => {
  it('keeps English i plain, whatever the phone is set to', () => {
    expect(toCaps('Consistency', 'en')).toBe('CONSISTENCY');
    expect(toCaps('Quick access', 'en-US')).toBe('QUICK ACCESS');
  });

  it("gives Turkish its own pair of i's", () => {
    expect(toCaps('Bir sonraki adım', 'tr')).toBe('BİR SONRAKİ ADIM');
    expect(toCaps('İleri', 'tr-TR')).toBe('İLERİ');
    expect(toCaps('Hızlı erişim', 'tr')).toBe('HIZLI ERİŞİM');
  });

  it('leaves text that is already upper case as it is', () => {
    expect(toCaps('ADIM 2 / 4', 'tr')).toBe('ADIM 2 / 4');
    expect(toCaps(toCaps('İçgörüler', 'tr'), 'tr')).toBe('İÇGÖRÜLER');
  });
});
