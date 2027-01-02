import type { Character } from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CHARACTER,
  getMulticlassRequirementWarning,
  MULTICLASS_REQUIREMENT_WARNING_PREFIX,
  parseCharacter,
} from '~character-sheet/model';

const WIZARD = 'Интеллект';

const PALADIN = 'Харизма и Сила';

const FIGHTER = 'Ловкость или Сила';

/**
 * Персонаж с заданными характеристиками; остальные — по умолчанию.
 *
 * @param scores значения характеристик.
 * @returns персонаж, разобранный схемой листа.
 */
function createCharacter(
  scores: Partial<Character['abilities']> = {},
): Character {
  return parseCharacter(
    {
      ...structuredClone(DEFAULT_CHARACTER),
      abilities: { ...DEFAULT_CHARACTER.abilities, ...scores },
    },
    'sheet',
  );
}

describe('требования мультиклассирования', () => {
  it('проверяет и взятый класс, и добавляемый', () => {
    expect(
      getMulticlassRequirementWarning(createCharacter(), [WIZARD, PALADIN]),
    ).toBe(
      `${MULTICLASS_REQUIREMENT_WARNING_PREFIX} Интеллект 13, Сила 13 и Харизма 13.`,
    );
  });

  it('называет только недостающие характеристики', () => {
    expect(
      getMulticlassRequirementWarning(
        createCharacter({ intelligence: 13, strength: 15 }),
        [WIZARD, PALADIN],
      ),
    ).toBe(`${MULTICLASS_REQUIREMENT_WARNING_PREFIX} Харизма 13.`);
  });

  it('при «или» хватает одной характеристики', () => {
    expect(
      getMulticlassRequirementWarning(createCharacter({ dexterity: 13 }), [
        FIGHTER,
      ]),
    ).toBe('');

    expect(getMulticlassRequirementWarning(createCharacter(), [FIGHTER])).toBe(
      `${MULTICLASS_REQUIREMENT_WARNING_PREFIX} Сила 13 или Ловкость 13.`,
    );
  });

  it('не повторяет одинаковые требования и пропускает пустые', () => {
    expect(
      getMulticlassRequirementWarning(createCharacter(), [
        'Харизма',
        'Харизма',
        '',
      ]),
    ).toBe(`${MULTICLASS_REQUIREMENT_WARNING_PREFIX} Харизма 13.`);
  });
});
