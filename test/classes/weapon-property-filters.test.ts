import type { WeaponProficiencyCreate } from '~classes/model';

import { describe, expect, it } from 'vitest';

import {
  normalizeLoadedClass,
  transformWeaponProficiency,
} from '~classes/model';

/**
 * Блок владений в ответе формы класса.
 *
 * @param weapon сырой блок владения оружием.
 * @returns блок владений.
 */
function createProficiency(weapon: Record<string, unknown>) {
  return {
    armor: { category: [], custom: null },
    weapon,
    tool: null,
    skill: { count: 0, skills: [] },
  };
}

describe('владение оружием «по свойству»', () => {
  it('старый класс без поля получает пустой список', () => {
    const loaded = normalizeLoadedClass({
      url: 'fighter-phb',
      proficiency: createProficiency({ category: ['MARTIAL'], custom: null }),
      multiclassProficiency: {
        armor: { category: [], custom: null },
        weapon: { category: [], custom: null },
      },
    });

    expect(loaded.proficiency).toMatchObject({
      weapon: { category: ['MARTIAL'], propertyFilters: [] },
    });

    expect(loaded.multiclassProficiency).toMatchObject({
      weapon: { propertyFilters: [] },
    });
  });

  it('строки разбираются, битые отбрасываются поштучно', () => {
    const loaded = normalizeLoadedClass({
      url: 'rogue-phb',
      proficiency: createProficiency({
        category: ['SIMPLE_MELEE'],
        propertyFilters: [
          { group: 'MARTIAL', property: 'FINESSE' },
          { group: 'EXOTIC', property: 'LIGHT' },
          { group: 'MARTIAL', property: 'LIGHT' },
        ],
        custom: null,
      }),
    });

    expect(loaded.proficiency).toMatchObject({
      weapon: {
        propertyFilters: [
          { group: 'MARTIAL', property: 'FINESSE' },
          { group: 'MARTIAL', property: 'LIGHT' },
        ],
      },
    });
  });

  it('недописанные строки не уходят на сервер', () => {
    const weapon: WeaponProficiencyCreate = {
      category: [],
      propertyFilters: [
        { group: 'MARTIAL', property: 'FINESSE' },
        { group: 'MARTIAL', property: undefined },
        { group: undefined, property: 'LIGHT' },
      ],
      custom: undefined,
    };

    expect(transformWeaponProficiency(weapon).propertyFilters).toEqual([
      { group: 'MARTIAL', property: 'FINESSE' },
    ]);
  });
});
