import type { ClassFeatureOption } from '~classes/model';

import { describe, expect, it } from 'vitest';

import { filterFeatureOptionsBySources } from '~classes/model';

/**
 * Собирает вариант умения из указанного источника.
 *
 * @param acronym Акроним источника, он же ключ варианта.
 * @param patch Признаки источника.
 * @returns Вариант умения.
 */
function createOption(
  acronym: string,
  patch: Partial<ClassFeatureOption> = {},
): ClassFeatureOption {
  return {
    key: acronym,
    name: { rus: acronym, eng: acronym },
    description: '',
    source: {
      name: { label: acronym, rus: acronym, eng: acronym },
      group: { label: 'basic', rus: 'Основные' },
      page: 0,
    },
    ...patch,
  };
}

const OWN = createOption('PHB');
const OTHER = createOption('WOW', { otherSource: true });

describe('filterFeatureOptionsBySources', () => {
  it('без выбранных источников показывает всё', () => {
    expect(filterFeatureOptionsBySources([OWN, OTHER])).toEqual({
      options: [OWN, OTHER],
      hiddenCount: 0,
    });
  });

  it('скрывает вариант книги, выключенной в профиле', () => {
    const disabled = { ...OTHER, sourceDisabled: true };

    expect(filterFeatureOptionsBySources([OWN, disabled], ['WOW'])).toEqual({
      options: [OWN],
      hiddenCount: 1,
    });
  });

  it('скрывает вариант книги, не выбранной в фильтре раздела', () => {
    expect(filterFeatureOptionsBySources([OWN, OTHER], ['PHB'])).toEqual({
      options: [OWN],
      hiddenCount: 1,
    });
  });

  it('варианты книги самого класса не скрывает', () => {
    expect(
      filterFeatureOptionsBySources([OWN, OTHER], ['WOW']).options,
    ).toEqual([OWN, OTHER]);
  });
});
