import type {
  Character,
  CharacterClassResource,
  CharacterFeature,
  FeatCounter,
} from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CHARACTER,
  getResourceMax,
  parseCharacter,
  parseResourceMaxFormula,
  withFeatResources,
} from '~character-sheet/model';

/** «Магическая защита» Оградителя — так её отдаёт справочник. */
const ARCANE_WARD_FORMULA = '2 * @classLevel + @mod.int';

/** Волшебник 3 уровня из баг-репорта: Интеллект 19, модификатор +4. */
const WIZARD: Character = {
  ...DEFAULT_CHARACTER,
  level: 3,
  abilities: { ...DEFAULT_CHARACTER.abilities, intelligence: 19, wisdom: 8 },
};

/**
 * Собирает ресурс листа из формулы максимума справочника.
 *
 * @param max формула максимума.
 * @param character лист персонажа.
 * @returns ресурс листа.
 */
function settleResource(
  max: string,
  character: Character = WIZARD,
): CharacterClassResource {
  const counter: FeatCounter = {
    key: 'arcane-ward',
    name: 'Магическая защита (хиты)',
    shortName: 'Защита',
    max,
    scaling: [],
    min: 0,
    recovery: 'long-rest',
  };

  const feature: CharacterFeature = {
    id: 'class:wizard-phb:arcane-ward',
    name: 'Магическая защита',
    description: [],
    origin: 'class',
    originName: 'Оградитель',
    level: 3,
    choice: null,
    counters: [counter],
  };

  const [resource] = withFeatResources([], [feature], character);

  if (!resource) {
    throw new Error('Ресурс не попал на лист');
  }

  return resource;
}

describe('максимум ресурса составной формулой', () => {
  it('«Магическая защита»: удвоенный уровень волшебника + Интеллект', () => {
    expect(settleResource(ARCANE_WARD_FORMULA)).toMatchObject({
      max: 10,
      current: 10,
    });
  });

  it.each([
    ['9 + max(1, @mod.wis)', 10],
    ['@mod.int + @prof', 6],
    ['ceil(@classLevel / 2)', 2],
    ['max(1, @mod.int + 1) + min(1, floor(@classLevel / 18))', 5],
    ['@classLevel / 2', 1],
  ])('%s → %i', (formula, expectedMax) => {
    expect(settleResource(formula).max).toBe(expectedMax);
  });

  it('максимум растёт вместе с уровнем и характеристикой', () => {
    const resource = settleResource(ARCANE_WARD_FORMULA);

    const grownWizard: Character = {
      ...WIZARD,
      level: 4,
      abilities: { ...WIZARD.abilities, intelligence: 20 },
    };

    expect(getResourceMax(grownWizard, resource)).toBe(13);
  });

  it('формула переживает сохранение и загрузку листа', () => {
    const savedSheet: unknown = JSON.parse(
      JSON.stringify({
        ...WIZARD,
        classResources: [settleResource(ARCANE_WARD_FORMULA)],
      }),
    );

    const [resource] = parseCharacter(savedSheet, 'sheet').classResources;

    expect(resource?.maxRule).toMatchObject({
      source: 'formula',
      formula: ARCANE_WARD_FORMULA.toLowerCase(),
    });
  });

  it('простая формула остаётся источником с множителем', () => {
    expect(parseResourceMaxFormula('@classLevel*5')).toMatchObject({
      source: 'class-level',
      multiplier: 5,
    });
  });

  it('незнакомая переменная и ошибка записи правила не дают', () => {
    expect(parseResourceMaxFormula('@mod.spell + @prof')).toBeNull();
    expect(parseResourceMaxFormula('2 * (@prof')).toBeNull();
  });
});
