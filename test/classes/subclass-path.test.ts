import { describe, expect, it } from 'vitest';

import { getSubclassContextPath, getSubclassPath } from '~classes/model';

describe('getSubclassPath', () => {
  it('свой подкласс открывается по каноническому адресу', () => {
    expect(getSubclassPath({ url: 'oath-of-devotion' }, 'paladin')).toBe(
      '/classes/oath-of-devotion',
    );
  });

  it('привязанный подкласс несёт класс, из списка которого выбран', () => {
    expect(
      getSubclassPath({ url: 'silver-hand', linked: true }, 'paladin'),
    ).toBe('/classes/silver-hand?class=paladin');
  });
});

describe('getSubclassContextPath', () => {
  it('родительский класс контекста не требует', () => {
    expect(
      getSubclassContextPath('silver-hand', 'paladin-wow', 'paladin-wow'),
    ).toBe('/classes/silver-hand');
  });

  it('дополнительный класс задаёт контекст', () => {
    expect(
      getSubclassContextPath('silver-hand', 'paladin', 'paladin-wow'),
    ).toBe('/classes/silver-hand?class=paladin');
  });
});
