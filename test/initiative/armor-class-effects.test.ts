import type { ParticipantCondition } from '~initiative/model';

import { describe, expect, it } from 'vitest';

import {
  formatArmorClassBreakdown,
  getArmorClassModifiers,
  getConditionArmorClass,
  sumArmorClassModifiers,
} from '~initiative/model';

function condition(
  key: ParticipantCondition['key'],
  value: number | null = null,
): ParticipantCondition {
  return { key, expiresAtRound: null, expiresOn: 'turn-start', value };
}

describe('getConditionArmorClass', () => {
  it('берёт поправку из справочника', () => {
    expect(getConditionArmorClass(condition('shielded'))).toBe(5);
    expect(getConditionArmorClass(condition('shield-of-faith'))).toBe(2);
  });

  it('у «Изменения КД» — поправку, вписанную мастером', () => {
    expect(getConditionArmorClass(condition('armor-class-modifier', -3))).toBe(
      -3,
    );

    expect(getConditionArmorClass(condition('armor-class-modifier'))).toBe(0);
  });

  it('у состояний без эффекта КД — 0, даже с числом', () => {
    expect(getConditionArmorClass(condition('poisoned', 4))).toBe(0);
  });
});

describe('getArmorClassModifiers', () => {
  it('складывает разные эффекты', () => {
    const modifiers = getArmorClassModifiers([
      condition('shielded'),
      condition('shield-of-faith'),
      condition('prone'),
    ]);

    expect(modifiers.map((modifier) => modifier.key)).toEqual([
      'shielded',
      'shield-of-faith',
    ]);

    expect(sumArmorClassModifiers(modifiers)).toBe(7);
  });

  it('из укрытий считает только наибольшее', () => {
    const modifiers = getArmorClassModifiers([
      condition('half-cover'),
      condition('three-quarters-cover'),
    ]);

    expect(modifiers).toHaveLength(1);
    expect(modifiers[0]?.key).toBe('three-quarters-cover');
    expect(sumArmorClassModifiers(modifiers)).toBe(5);
  });

  it('меньшее укрытие после большего не вытесняет его', () => {
    const modifiers = getArmorClassModifiers([
      condition('three-quarters-cover'),
      condition('half-cover'),
    ]);

    expect(sumArmorClassModifiers(modifiers)).toBe(5);
  });

  it('без эффектов КД — пусто', () => {
    expect(getArmorClassModifiers([condition('blinded')])).toEqual([]);
  });
});

describe('formatArmorClassBreakdown', () => {
  it('расписывает итог', () => {
    const modifiers = getArmorClassModifiers([
      condition('shielded'),
      condition('armor-class-modifier', -2),
    ]);

    expect(formatArmorClassBreakdown(15, modifiers)).toBe(
      '15 +5 Щит -2 Изменение КД = 18',
    );
  });
});
