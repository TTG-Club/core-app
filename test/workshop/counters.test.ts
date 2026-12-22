import { describe, expect, it } from 'vitest';

import {
  EMPTY_WORKSHOP_COUNTERS,
  getWorkshopSectionCounters,
  parseWorkshopCounters,
} from '~workshop/counters/model';

describe('счётчики мастерской', () => {
  it('раскладывает ответ по разделам, а null модерации и черновиков читает как 0', () => {
    const sectionCounters = parseWorkshopCounters([
      {
        type: 'magic-items',
        counters: { created: 7, moderation: null, draft: null },
      },
    ]);

    expect(getWorkshopSectionCounters(sectionCounters, 'magic-items')).toEqual({
      created: 7,
      moderation: 0,
      draft: 0,
    });
  });

  it('раздел вне ответа — нули, а незагруженный ответ — нет значения', () => {
    expect(getWorkshopSectionCounters({}, 'spells')).toEqual(
      EMPTY_WORKSHOP_COUNTERS,
    );

    expect(getWorkshopSectionCounters(undefined, 'spells')).toBeUndefined();
  });

  it('отклоняет ответ неожиданной формы', () => {
    expect(() => parseWorkshopCounters({ message: 'error' })).toThrow();
  });
});
