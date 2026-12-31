import { describe, expect, it } from 'vitest';

import { parseAdminCharacterSheetStats } from '~admin/character-sheets/model';

/** Ответ обоих сайтов, 2024 и 2014, одной формы */
const SHEET_STATS = { active: 287, total: 312 };

describe('parseAdminCharacterSheetStats', () => {
  it('принимает всего и активных', () => {
    expect(parseAdminCharacterSheetStats(SHEET_STATS)).toEqual(SHEET_STATS);
  });

  it('не принимает страницу вместо чисел: сайт 2014 мог ответить не тем', () => {
    expect(() => parseAdminCharacterSheetStats('Страница сайта')).toThrow();
  });

  it('не принимает ответ без числа активных', () => {
    expect(() =>
      parseAdminCharacterSheetStats({ total: SHEET_STATS.total }),
    ).toThrow();
  });
});
