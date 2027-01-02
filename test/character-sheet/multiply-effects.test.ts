import type { ActiveEffect, EffectChange } from '~active-effects/model';
import type { Character } from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import { EFFECT_CARRIER_ARMOR_CONDITION_PREFIX } from '~active-effects/model';
import {
  DEFAULT_CHARACTER,
  getArmorClassValue,
  getEffectiveSpeed,
  parseCharacter,
  toInventoryBonusesFromEffects,
} from '~character-sheet/model';

import { createAddChange, createEffect } from '../active-effects/fixtures';

/** Идентификатор листа в тестах. */
const SHEET_ID = 'sheet';

/** Ключ изменения скорости ходьбы. */
const WALK_KEY = 'movement.walk';

/** Скорость персонажа из сообщения о баге. */
const BASE_WALK = 35;

/** «Большая форма»: +10 к скорости. */
const LARGE_FORM = createEffect({
  id: 'large-form',
  name: 'Большая форма',
  changes: [createAddChange(WALK_KEY, '10')],
});

/** Условие «без доспеха». */
const UNARMORED_CONDITION = `${EFFECT_CARRIER_ARMOR_CONDITION_PREFIX}"none"`;

/** Условие «в любом доспехе»: у персонажа теста доспеха нет. */
const ARMORED_CONDITION = `${EFFECT_CARRIER_ARMOR_CONDITION_PREFIX}"any"`;

/**
 * Эффект с умножением скорости ходьбы.
 *
 * @param value множитель.
 * @param overrides поля изменения поверх умножения.
 * @returns активный эффект.
 */
function createSpeedFactor(
  value: string,
  overrides: Partial<EffectChange> = {},
): ActiveEffect {
  return createEffect({
    id: `factor-${value}`,
    name: 'Ускорение',
    changes: [
      { ...createAddChange(WALK_KEY, value), mode: 'multiply', ...overrides },
    ],
  });
}

/**
 * Персонаж со скоростью 35 и своими эффектами листа.
 *
 * @param activeEffects свои эффекты.
 * @param itemEffects эффекты надетого предмета.
 * @returns персонаж, разобранный схемой листа.
 */
function createCharacter(
  activeEffects: ActiveEffect[],
  itemEffects: ActiveEffect[] = [],
): Character {
  const base = structuredClone(DEFAULT_CHARACTER);

  return parseCharacter(
    {
      ...base,
      speed: {
        ...base.speed,
        values: { ...base.speed.values, walk: BASE_WALK },
      },
      activeEffects,
      inventory: [
        {
          id: 'boots',
          name: 'Сапоги',
          equipped: true,
          bonuses: toInventoryBonusesFromEffects(itemEffects),
          activeEffects: itemEffects,
        },
      ],
    },
    SHEET_ID,
  );
}

/**
 * Итоговая скорость ходьбы.
 *
 * @param character персонаж.
 * @returns скорость в футах.
 */
function readWalk(character: Character): number {
  return getEffectiveSpeed(character).values.walk;
}

describe('режим «Умножить» на листе', () => {
  it('удваивает скорость', () => {
    expect(readWalk(createCharacter([createSpeedFactor('2')]))).toBe(70);
  });

  it('умножает вместе с прибавками при любом порядке эффектов', () => {
    const haste = createSpeedFactor('2');

    expect(readWalk(createCharacter([LARGE_FORM, haste]))).toBe(90);
    expect(readWalk(createCharacter([haste, LARGE_FORM]))).toBe(90);
  });

  it('явный приоритет важнее правила «умножение последним»', () => {
    const haste = createSpeedFactor('2', { priority: 1 });

    expect(readWalk(createCharacter([LARGE_FORM, haste]))).toBe(80);
  });

  it.each(['0.5', '0,5'])('множитель %s округляет итог вниз', (factor) => {
    expect(readWalk(createCharacter([createSpeedFactor(factor)]))).toBe(17);
  });

  it('незаполненный множитель ничего не меняет, а ноль обнуляет', () => {
    expect(readWalk(createCharacter([createSpeedFactor('')]))).toBe(BASE_WALK);
    expect(readWalk(createCharacter([createSpeedFactor('0')]))).toBe(0);
  });

  it('выключенный эффект не умножает', () => {
    const disabled = { ...createSpeedFactor('2'), disabled: true };

    expect(readWalk(createCharacter([disabled]))).toBe(BASE_WALK);
  });

  it('множитель формулой считается на лету', () => {
    expect(readWalk(createCharacter([createSpeedFactor('1+1')]))).toBe(70);
  });

  it.each([
    [UNARMORED_CONDITION, 17],
    [ARMORED_CONDITION, BASE_WALK],
  ])('множитель с условием «%s» даёт скорость %i', (condition, walk) => {
    const conditional = createSpeedFactor('0,5', { condition });

    expect(readWalk(createCharacter([conditional]))).toBe(walk);
  });

  it('множитель надетого предмета переживает чтение листа', () => {
    expect(readWalk(createCharacter([], [createSpeedFactor('2')]))).toBe(70);
  });

  it('умножает и класс доспеха', () => {
    const plain = getArmorClassValue(createCharacter([]));

    const doubled = createEffect({
      changes: [{ ...createAddChange('armorClass', '2'), mode: 'multiply' }],
    });

    expect(getArmorClassValue(createCharacter([doubled]))).toBe(plain * 2);
  });
});
