import type { ActiveEffect } from '~active-effects/model';
import type { Character } from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CHARACTER,
  getAbilityModifier,
  getEffectiveAbilityScore,
  parseCharacter,
  toInventoryBonusesFromEffects,
} from '~character-sheet/model';

import { createAddChange, createEffect } from '../active-effects/fixtures';

/** Идентификатор листа в тестах. */
const SHEET_ID = 'sheet';

/** Ключ изменения Телосложения. */
const CONSTITUTION_KEY = 'ability.constitution';

/** «Пояс дварфов»: +2 к Телосложению, максимум до 20. */
const BELT_EFFECT = createEffect({
  id: 'belt',
  name: 'Пояс дварфов: Выносливость',
  changes: [createAddChange(CONSTITUTION_KEY, 'min(2, max(0, 20 - @con))')],
});

/** «Амулет здоровья»: Телосложение не ниже 19. */
const AMULET_EFFECT = createEffect({
  id: 'amulet',
  name: 'Амулет здоровья',
  changes: [{ ...createAddChange(CONSTITUTION_KEY, '19'), mode: 'upgrade' }],
});

/**
 * Персонаж с надетыми предметами, требующими настройки.
 *
 * @param constitution записанное Телосложение.
 * @param options отличия от настроенного пояса дварфов.
 * @param options.attuned настроены ли предметы.
 * @param options.effects эффекты — по предмету на каждый.
 * @returns персонаж, разобранный схемой листа.
 */
function createBeltOwner(
  constitution: number,
  {
    attuned = true,
    effects = [BELT_EFFECT],
  }: { attuned?: boolean; effects?: ActiveEffect[] } = {},
): Character {
  const base = structuredClone(DEFAULT_CHARACTER);

  return parseCharacter(
    {
      ...base,
      abilities: { ...base.abilities, constitution },
      inventory: effects.map((effect) => ({
        id: effect.id,
        name: effect.name,
        equipped: true,
        requiresAttunement: true,
        attuned,
        bonuses: toInventoryBonusesFromEffects([effect]),
        activeEffects: [effect],
      })),
    },
    SHEET_ID,
  );
}

describe('значение характеристики в формуле эффекта', () => {
  it.each([
    [14, 16],
    [18, 20],
    [19, 20],
    [20, 20],
    [22, 22],
  ])('пояс дварфов доводит Телосложение %i до %i', (score, expected) => {
    expect(
      getEffectiveAbilityScore(createBeltOwner(score), 'constitution'),
    ).toBe(expected);
  });

  it('поднимает и модификатор', () => {
    expect(getAbilityModifier(createBeltOwner(14), 'constitution')).toBe(3);
  });

  it('без настройки пояс не работает', () => {
    const character = createBeltOwner(14, { attuned: false });

    expect(getEffectiveAbilityScore(character, 'constitution')).toBe(14);
  });

  it('предел 20 учитывает амулет здоровья', () => {
    const character = createBeltOwner(14, {
      effects: [BELT_EFFECT, AMULET_EFFECT],
    });

    expect(getEffectiveAbilityScore(character, 'constitution')).toBe(20);
  });
});
