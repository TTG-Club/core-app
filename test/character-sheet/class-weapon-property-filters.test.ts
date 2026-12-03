import type { ClassSummary } from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import { parseClassDetail } from '~character-sheet/model';

/**
 * Ответ класса с владением оружием: простое оружие категориями и строки
 * «группа + свойство».
 *
 * @param propertyFilters строки владения оружием «по свойству».
 * @returns разобранный класс листа.
 */
function parseClassWithWeapons(propertyFilters: unknown): ClassSummary {
  return parseClassDetail({
    url: 'test-class',
    name: { rus: 'Тестовый класс' },
    hasSubclasses: false,
    features: [],
    proficiency: {
      armor: '',
      weapon: '',
      tool: '',
      skill: '',
      armorData: null,
      weaponData: {
        category: ['SIMPLE_MELEE', 'SIMPLE_RANGED'],
        propertyFilters,
        custom: 'воинское оружие со свойством Фехтовальное',
      },
    },
  });
}

describe('владение оружием класса «по свойству»', () => {
  it('плут: воинское фехтовальное или лёгкое', () => {
    const summary = parseClassWithWeapons([
      { group: 'MARTIAL', property: 'FINESSE' },
      { group: 'MARTIAL', property: 'LIGHT' },
    ]);

    expect(summary.proficiencies?.weapons).toEqual([
      'Всё простое оружие',
      'Рапира',
      'Скимитар',
      'Короткий меч',
      'Кнут',
      'Ручной арбалет',
    ]);
  });

  it('монах: воинское лёгкое', () => {
    const summary = parseClassWithWeapons([
      { group: 'MARTIAL', property: 'LIGHT' },
    ]);

    expect(summary.proficiencies?.weapons).toEqual([
      'Всё простое оружие',
      'Скимитар',
      'Короткий меч',
      'Ручной арбалет',
    ]);
  });

  it('без строк — только категории, приписка текстом не разбирается', () => {
    expect(parseClassWithWeapons(undefined).proficiencies?.weapons).toEqual([
      'Всё простое оружие',
    ]);
  });

  it('незнакомая группа или свойство без списка пропускаются', () => {
    const summary = parseClassWithWeapons([
      { group: 'EXOTIC', property: 'FINESSE' },
      { group: 'MARTIAL', property: 'REACH' },
      'битая строка',
    ]);

    expect(summary.proficiencies?.weapons).toEqual(['Всё простое оружие']);
  });
});
