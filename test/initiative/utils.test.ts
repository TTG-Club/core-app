import type { Character, CharacterHealth } from '~character-sheet/model';
import type { ParticipantSheetLink } from '~initiative/model';

import { describe, expect, it } from 'vitest';

import {
  buildAbilityImprovementFeature,
  DEFAULT_CHARACTER,
} from '~character-sheet/model';
import {
  applyHitPointsDelta,
  applyTrackerHitPointsToHealth,
  buildSheetPlayerOption,
  mergeTemporaryHitPoints,
  resolveMaxHitPointsChange,
} from '~initiative/model';

describe('applyHitPointsDelta', () => {
  it('урон сначала снимает временные хиты', () => {
    expect(applyHitPointsDelta({ current: 20, temporary: 5 }, -3, 30)).toEqual({
      current: 20,
      temporary: 2,
    });
  });

  it('остаток урона после временных хитов снимает текущие', () => {
    expect(applyHitPointsDelta({ current: 20, temporary: 5 }, -8, 30)).toEqual({
      current: 17,
      temporary: 0,
    });
  });

  it('урон не опускает хиты ниже нуля', () => {
    expect(applyHitPointsDelta({ current: 4, temporary: 2 }, -50, 30)).toEqual({
      current: 0,
      temporary: 0,
    });
  });

  it('лечение не трогает временные хиты и упирается в максимум', () => {
    expect(applyHitPointsDelta({ current: 28, temporary: 5 }, 5, 30)).toEqual({
      current: 30,
      temporary: 5,
    });
  });

  it('без известного максимума лечение не ограничено', () => {
    expect(applyHitPointsDelta({ current: 10, temporary: 0 }, 5, 0)).toEqual({
      current: 15,
      temporary: 0,
    });
  });
});

describe('resolveMaxHitPointsChange', () => {
  it('без текущих хитов ставит игрока на полные', () => {
    expect(resolveMaxHitPointsChange(30)).toEqual({
      maxHitPoints: 30,
      currentHitPoints: 30,
    });
  });

  it('сохраняет текущие хиты, в том числе ноль', () => {
    expect(resolveMaxHitPointsChange(30, 12).currentHitPoints).toBe(12);
    expect(resolveMaxHitPointsChange(30, 0).currentHitPoints).toBe(0);
  });

  it('зажимает текущие хиты новым максимумом', () => {
    expect(resolveMaxHitPointsChange(20, 25)).toEqual({
      maxHitPoints: 20,
      currentHitPoints: 20,
    });
  });

  it('держит максимум в допустимых пределах', () => {
    expect(resolveMaxHitPointsChange(0).maxHitPoints).toBe(1);
    expect(resolveMaxHitPointsChange(5000).maxHitPoints).toBe(999);
  });
});

describe('mergeTemporaryHitPoints', () => {
  it('большее значение заменяет прежнее', () => {
    expect(mergeTemporaryHitPoints(5, 8)).toBe(8);
  });

  it('меньшее значение прежнее не меняет', () => {
    expect(mergeTemporaryHitPoints(8, 5)).toBe(8);
  });

  it('без прежних временных хитов ставится новое значение', () => {
    expect(mergeTemporaryHitPoints(0, 6)).toBe(6);
  });
});

/** Уровень персонажа с Телосложением, поднятым эффектом. */
const BOOSTED_LEVEL = 5;

/** Записанный максимум — по записанному Телосложению 10. */
const BOOSTED_RECORDED_MAX = 30;

/**
 * Персонаж, у которого эффект поднимает Телосложение 10 → 12: итоговый
 * максимум на хит за уровень выше записанного.
 * @param health Здоровье листа.
 */
function withBoostedConstitution(health: CharacterHealth): Character {
  return {
    ...DEFAULT_CHARACTER,
    level: BOOSTED_LEVEL,
    abilities: { ...DEFAULT_CHARACTER.abilities, constitution: 10 },
    features: [
      buildAbilityImprovementFeature({
        featureRowId: 'class:fighter-phb:ability-score-improvement:4',
        className: 'Воин',
        classLevel: 4,
        increases: { constitution: 2 },
      }),
    ],
    health,
  };
}

describe('applyTrackerHitPointsToHealth', () => {
  const health: CharacterHealth = {
    ...DEFAULT_CHARACTER.health,
    current: 10,
    max: 30,
    temporary: 0,
    exhaustion: 2,
  };

  const character: Character = { ...DEFAULT_CHARACTER, health };

  it('пишет в лист текущие и временные хиты, не трогая остальное', () => {
    expect(
      applyTrackerHitPointsToHealth(character, { current: 18, temporary: 7 }),
    ).toEqual({ ...health, current: 18, temporary: 7 });
  });

  it('снимает временные хиты листа нулём', () => {
    expect(
      applyTrackerHitPointsToHealth(
        { ...character, health: { ...health, temporary: 5 } },
        { current: 10, temporary: 0 },
      ).temporary,
    ).toBe(0);
  });

  it('зажимает текущие хиты максимумом листа, временные — нулём снизу', () => {
    expect(
      applyTrackerHitPointsToHealth(character, { current: 45, temporary: -3 }),
    ).toEqual({ ...health, current: 30, temporary: 0 });
  });

  it('зажимает текущие хиты итоговым максимумом, а не записанным', () => {
    const boosted = withBoostedConstitution({
      ...health,
      max: BOOSTED_RECORDED_MAX,
    });

    expect(
      applyTrackerHitPointsToHealth(boosted, { current: 34, temporary: 0 })
        .current,
    ).toBe(34);

    expect(
      applyTrackerHitPointsToHealth(boosted, { current: 99, temporary: 0 })
        .current,
    ).toBe(BOOSTED_RECORDED_MAX + BOOSTED_LEVEL);
  });

  it('не режет текущие хиты сверху, пока максимум листа неизвестен', () => {
    expect(
      applyTrackerHitPointsToHealth(
        { ...character, health: { ...health, max: 0 } },
        { current: 12, temporary: 0 },
      ).current,
    ).toBe(12);
  });
});

describe('buildSheetPlayerOption', () => {
  const link: Omit<ParticipantSheetLink, 'avatarUrl'> = {
    sheetId: 'sheet-id',
    source: 'own',
    shareToken: null,
    savedId: null,
  };

  it('берёт с листа временные хиты вместе с текущими', () => {
    const option = buildSheetPlayerOption(
      {
        ...DEFAULT_CHARACTER,
        health: {
          ...DEFAULT_CHARACTER.health,
          current: 12,
          max: 20,
          temporary: 6,
        },
      },
      link,
    );

    expect(option.currentHitPoints).toBe(12);
    expect(option.temporaryHitPoints).toBe(6);
  });

  it('берёт итоговый максимум хитов с учётом эффектов на Телосложение', () => {
    const option = buildSheetPlayerOption(
      withBoostedConstitution({
        ...DEFAULT_CHARACTER.health,
        current: 35,
        max: BOOSTED_RECORDED_MAX,
        temporary: 0,
      }),
      link,
    );

    expect(option.maxHitPoints).toBe(BOOSTED_RECORDED_MAX + BOOSTED_LEVEL);
    expect(option.currentHitPoints).toBe(35);
  });
});
