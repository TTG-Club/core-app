import { describe, expect, it } from 'vitest';

import {
  buildChoiceControl,
  getChoiceCount,
  parseFeatDetail,
} from '~character-sheet/model';

/**
 * Черта с выбором заклинаний из перечисленных, как «Ритуальный заклинатель».
 *
 * @param countEqualsProficiencyBonus количество равно бонусу мастерства.
 * @returns ответ справочника с деталью черты.
 */
function createRitualCasterResponse(countEqualsProficiencyBonus?: boolean) {
  return {
    url: 'ritual-caster',
    name: { rus: 'Ритуальный заклинатель' },
    category: 'GENERAL',
    description: [],
    mechanics: {
      choices: [
        {
          key: 'ritual-spells',
          type: 'SPELL',
          count: 1,
          countEqualsProficiencyBonus,
          options: [
            { value: 'find-familiar', name: 'Поиск фамильяра' },
            { value: 'illusory-script', name: 'Иллюзорные письмена' },
            { value: 'alarm', name: 'Тревога' },
            { value: 'detect-magic', name: 'Обнаружение магии' },
          ],
        },
      ],
    },
  };
}

/**
 * Выбор заклинаний из разобранной черты.
 *
 * @param countEqualsProficiencyBonus количество равно бонусу мастерства.
 * @returns выбор заклинаний.
 */
function getSpellChoice(countEqualsProficiencyBonus?: boolean) {
  const summary = parseFeatDetail(
    createRitualCasterResponse(countEqualsProficiencyBonus),
  );

  const choice = summary?.choices.find((entry) => entry.kind === 'spell');

  if (!choice) {
    throw new Error('Выбор заклинаний не разобран');
  }

  return choice;
}

describe('выбор с количеством по бонусу мастерства', () => {
  it('разбор черты сохраняет флаг', () => {
    expect(getSpellChoice(true).countEqualsProficiencyBonus).toBe(true);
    expect(getSpellChoice(false).countEqualsProficiencyBonus).toBeUndefined();
  });

  it('количество равно бонусу мастерства персонажа', () => {
    const choice = getSpellChoice(true);

    expect(getChoiceCount(choice, 2)).toBe(2);
    expect(getChoiceCount(choice, 3)).toBe(3);
  });

  it('без бонуса остаётся записанное количество', () => {
    expect(getChoiceCount(getSpellChoice(true))).toBe(1);
    expect(getChoiceCount(getSpellChoice(false), 3)).toBe(1);
  });

  it('пикер требует столько заклинаний, каков бонус', () => {
    const choice = getSpellChoice(true);

    const control = buildChoiceControl(choice, {
      names: [],
      spellPool: [],
      status: 'loading',
      proficiencyBonus: 2,
    });

    expect(control.requiredCount).toBe(2);
  });
});
