import type { EffectChange } from '~active-effects/model';
import type { AbilityKey, Character } from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import { ALL_SAVES_KEY } from '~active-effects/model';
import {
  ABILITY_ORDER,
  DEFAULT_CHARACTER,
  getAbilityCheckValue,
  getSavingThrowValue,
  parseCharacter,
  toInventoryBonusesFromEffects,
} from '~character-sheet/model';

import { createAddChange, createEffect } from '../active-effects/fixtures';

/** Идентификатор листа в тестах. */
const SHEET_ID = 'sheet';

/** Прибавка «Камня удачи» ко всем спасброскам. */
const LUCKSTONE_BONUS = 1;

/** Бонус мастерства персонажа первого уровня. */
const FIRST_LEVEL_PROFICIENCY_BONUS = 2;

/** Значение спасбросков, которое ставит общая строка «Заменить на». */
const OVERRIDDEN_SAVE = 5;

/** Своя прибавка Мудрости, которая идёт после замены. */
const WISDOM_BONUS = 2;

/**
 * Персонаж с надетым предметом, чей эффект несёт эти строки.
 *
 * @param changes строки модификаторов; пусто — предмет ничего не даёт.
 * @returns персонаж, разобранный схемой листа.
 */
function createCharacter(changes: EffectChange[]): Character {
  const effect = createEffect({ changes });

  return parseCharacter(
    {
      ...structuredClone(DEFAULT_CHARACTER),
      inventory: [
        {
          id: 'magic-item:stone-of-good-luck-dmg',
          name: 'Камень удачи',
          equipped: true,
          requiresAttunement: false,
          bonuses: toInventoryBonusesFromEffects([effect]),
          activeEffects: [effect],
        },
      ],
    },
    SHEET_ID,
  );
}

/**
 * Значение спасброска персонажа.
 *
 * @param character персонаж.
 * @param ability характеристика спасброска.
 * @returns значение спасброска.
 */
function readSavingThrow(character: Character, ability: AbilityKey): number {
  const savingThrow = character.savingThrows.find(
    (candidate) => candidate.ability === ability,
  );

  if (!savingThrow) {
    throw new Error(`Спасбросок «${ability}» не найден`);
  }

  return getSavingThrowValue(character, savingThrow);
}

describe('строка «Все спасброски» на листе', () => {
  const plainCharacter = createCharacter([]);

  it.each(ABILITY_ORDER)('число прибавляется к спасброску %s', (ability) => {
    const character = createCharacter([
      createAddChange(ALL_SAVES_KEY, String(LUCKSTONE_BONUS)),
    ]);

    expect(readSavingThrow(character, ability)).toBe(
      readSavingThrow(plainCharacter, ability) + LUCKSTONE_BONUS,
    );
  });

  it.each(ABILITY_ORDER)('формула прибавляется к спасброску %s', (ability) => {
    const character = createCharacter([
      createAddChange(ALL_SAVES_KEY, '@prof'),
    ]);

    expect(readSavingThrow(character, ability)).toBe(
      readSavingThrow(plainCharacter, ability) + FIRST_LEVEL_PROFICIENCY_BONUS,
    );
  });

  it('проверки характеристик она не меняет', () => {
    const character = createCharacter([
      createAddChange(ALL_SAVES_KEY, String(LUCKSTONE_BONUS)),
    ]);

    for (const ability of ABILITY_ORDER) {
      expect(getAbilityCheckValue(character, ability), ability).toBe(
        getAbilityCheckValue(plainCharacter, ability),
      );
    }
  });

  it('общая замена и своя прибавка идут по приоритету', () => {
    const character = createCharacter([
      {
        key: ALL_SAVES_KEY,
        mode: 'override',
        value: String(OVERRIDDEN_SAVE),
        priority: 10,
      },
      {
        key: 'save.wisdom',
        mode: 'add',
        value: String(WISDOM_BONUS),
        priority: 20,
      },
    ]);

    expect(readSavingThrow(character, 'strength')).toBe(OVERRIDDEN_SAVE);

    expect(readSavingThrow(character, 'wisdom')).toBe(
      OVERRIDDEN_SAVE + WISDOM_BONUS,
    );
  });
});
