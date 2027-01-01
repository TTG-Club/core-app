import type {
  CatalogFacility,
  FacilitySetupDraft,
  PlayerBastionFacility,
  PlayerBastionMember,
} from '~bastion-game/model';

import { describe, expect, it } from 'vitest';

import {
  canAddSpecial,
  createSetupDraft,
  filterSpecialFacilities,
  getAvailableSpecialFacilities,
  getBasicFacilities,
  getBasicFacilityIcon,
  getFacilityOrderOptions,
  groupFacilitiesByLevel,
  limitChoiceOptions,
  toSetupRequest,
} from '~bastion-game/model';

/**
 * Сооружение справочника для экрана выбора.
 *
 * @param url адрес сооружения.
 * @param overrides отличающиеся поля.
 * @returns сооружение справочника.
 */
function catalogFacility(
  url: string,
  overrides: Partial<CatalogFacility> = {},
): CatalogFacility {
  return {
    url,
    name: { rus: url, eng: url },
    category: { value: 'SPECIAL', name: 'специализированное сооружение' },
    level: 5,
    repeatable: false,
    ...overrides,
  };
}

/**
 * Сооружение персонажа.
 *
 * @param url адрес сооружения.
 * @param category вид сооружения.
 * @param space пространство.
 * @returns сооружение персонажа.
 */
function ownedFacility(
  url: string,
  category: 'BASIC' | 'SPECIAL',
  space: 'CRAMPED' | 'ROOMY',
): PlayerBastionFacility {
  return {
    id: `id-${url}`,
    facilityUrl: url,
    name: url,
    category: { value: category, name: category },
    space: { value: space, name: space, squares: 4 },
    orders: [],
    prerequisiteConfirmed: true,
    status: 'READY',
    enlargeable: true,
    choices:
      url === 'garden' ? [{ name: 'Тип сада', options: ['Травяной'] }] : [],
  };
}

describe('черновик стартового выбора', () => {
  it('собирается из сооружений персонажа: базовые по пространству, остальные — списком', () => {
    const member: PlayerBastionMember = {
      id: 'member',
      userId: 'player',
      characterName: 'Дриззт',
      characterLevel: 5,
      specialFacilityLimit: 2,
      canEditFacilities: true,
      basicComplete: false,
      canGiveOrders: true,
      facilities: [
        ownedFacility('bedroom', 'BASIC', 'CRAMPED'),
        ownedFacility('garden', 'SPECIAL', 'ROOMY'),
      ],
    };

    expect(createSetupDraft(member)).toEqual({
      basic: { CRAMPED: 'bedroom', ROOMY: undefined },
      special: [
        { facilityUrl: 'garden', choices: { 'Тип сада': ['Травяной'] } },
      ],
    });
  });

  it('в запрос не уходят пустые слоты и пустые выборы', () => {
    const draft: FacilitySetupDraft = {
      basic: { CRAMPED: undefined, ROOMY: 'kitchen' },
      special: [
        {
          facilityUrl: 'garden',
          choices: { 'Тип сада': [], 'Лишний': [] },
        },
      ],
    };

    expect(toSetupRequest(draft, 3)).toEqual({
      basic: [{ facilityUrl: 'kitchen', space: 'ROOMY' }],
      special: [{ facilityUrl: 'garden', choices: [] }],
      version: 3,
    });
  });
});

describe('доступные сооружения', () => {
  const catalog = [
    catalogFacility('smithy'),
    catalogFacility('gaming-hall', { level: 9 }),
    catalogFacility('armory'),
    catalogFacility('kitchen', {
      category: { value: 'BASIC', name: 'базовое сооружение' },
      level: null,
    }),
  ];

  it('специализированные — не выше уровня персонажа, по уровню и алфавиту', () => {
    expect(
      getAvailableSpecialFacilities(catalog, 5).map((facility) => facility.url),
    ).toEqual(['armory', 'smithy']);

    expect(
      getAvailableSpecialFacilities(catalog, 9).map((facility) => facility.url),
    ).toEqual(['armory', 'smithy', 'gaming-hall']);
  });

  it('базовые — отдельным списком', () => {
    expect(getBasicFacilities(catalog).map((facility) => facility.url)).toEqual(
      ['kitchen'],
    );
  });
});

describe('добавление специализированного сооружения', () => {
  const draft: FacilitySetupDraft = {
    basic: { CRAMPED: undefined, ROOMY: undefined },
    special: [{ facilityUrl: 'smithy', choices: {} }],
  };

  it('каждое — один раз, если не «можно несколько»', () => {
    expect(canAddSpecial(draft, catalogFacility('smithy'), 2)).toBe(false);

    expect(
      canAddSpecial(draft, catalogFacility('smithy', { repeatable: true }), 2),
    ).toBe(true);
  });

  it('не больше лимита по уровню', () => {
    expect(canAddSpecial(draft, catalogFacility('armory'), 1)).toBe(false);
    expect(canAddSpecial(draft, catalogFacility('armory'), 2)).toBe(true);
  });
});

describe('отбор в каталоге специализированных сооружений', () => {
  const catalog = [
    catalogFacility('armory', {
      name: { rus: 'Арсенал', eng: 'Armory' },
      orders: [{ value: 'TRADE', name: 'Торговать' }],
    }),
    catalogFacility('morgue', {
      name: { rus: 'Морг', eng: 'Morgue' },
      orders: [{ value: 'RESEARCH', name: 'Изучать' }],
      prerequisite: { value: 'OTHER', name: 'Членство в Завете могилы' },
    }),
    catalogFacility('gaming-hall', {
      name: { rus: 'Игорное заведение', eng: 'Gaming Hall' },
      level: 9,
      orders: [{ value: 'TRADE', name: 'Торговать' }],
    }),
  ];

  /**
   * Адреса сооружений, прошедших отбор.
   *
   * @param filter отличия от пустого отбора.
   * @returns адреса сооружений.
   */
  function search(
    filter: Partial<Parameters<typeof filterSpecialFacilities>[1]>,
  ): Array<string> {
    return filterSpecialFacilities(catalog, {
      query: '',
      withoutPrerequisite: false,
      ...filter,
    }).map((facility) => facility.url);
  }

  it('пустой отбор пропускает всё', () => {
    expect(search({})).toEqual(['armory', 'morgue', 'gaming-hall']);
  });

  it('ищет по обоим названиям и требованию без учёта регистра', () => {
    expect(search({ query: ' АРС ' })).toEqual(['armory']);
    expect(search({ query: 'gaming' })).toEqual(['gaming-hall']);
    expect(search({ query: 'завет' })).toEqual(['morgue']);
  });

  it('уровень, приказ и отсутствие требований складываются', () => {
    expect(search({ level: 5 })).toEqual(['armory', 'morgue']);
    expect(search({ order: 'TRADE' })).toEqual(['armory', 'gaming-hall']);

    expect(search({ level: 5, withoutPrerequisite: true })).toEqual(['armory']);
    expect(search({ level: 9, order: 'RESEARCH' })).toEqual([]);
  });

  it('приказы для фильтра — без повторов и по алфавиту', () => {
    expect(getFacilityOrderOptions(catalog)).toEqual([
      { label: 'Изучать', value: 'RESEARCH' },
      { label: 'Торговать', value: 'TRADE' },
    ]);
  });

  it('группы идут по возрастанию уровня', () => {
    expect(
      groupFacilitiesByLevel([...catalog].reverse()).map((group) => [
        group.level,
        group.facilities.map((facility) => facility.url),
      ]),
    ).toEqual([
      [5, ['morgue', 'armory']],
      [9, ['gaming-hall']],
    ]);
  });
});

describe('варианты выбора', () => {
  it('единственный вариант заменяется новым', () => {
    expect(limitChoiceOptions(['Травяной', 'Ядовитый'], 1)).toEqual([
      'Ядовитый',
    ]);

    expect(limitChoiceOptions([], 1)).toEqual([]);
  });

  it('из нескольких лишний не добавляется', () => {
    expect(limitChoiceOptions(['а', 'б', 'в'], 2)).toEqual(['а', 'б']);
  });
});

describe('значок базового сооружения', () => {
  it('находится по адресу с хвостом источника, незнакомому — общий', () => {
    expect(getBasicFacilityIcon('kitchen-dmg')).toBe('tabler:tools-kitchen-2');
    expect(getBasicFacilityIcon('attic-dmg')).toBe('tabler:door');
  });
});
