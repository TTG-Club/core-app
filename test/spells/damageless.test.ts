import type { SpellEffect } from '~spells/model';

import { describe, expect, it } from 'vitest';

import {
  applySpellDamageFormulaParts,
  createEmptySpellEffect,
  isSpellDamageless,
  normalizeLoadedSpell,
  normalizeSpellEffect,
} from '~spells/model';

/** Урон «Огненного шара». */
const FIREBALL_FORMULA = '8к6@dmg.fire';

/**
 * Формулы урона в теле запроса после открытия и сохранения записи без правок.
 *
 * @param rawEffect воздействие из ответа `/raw`.
 * @returns формулы; `undefined` — поле не отправлено.
 */
function saveUntouched(
  rawEffect: Record<string, unknown>,
): SpellEffect['damageFormulas'] {
  const { effect } = normalizeLoadedSpell({
    effect: { targetType: 'SELF', ...rawEffect },
  });

  return normalizeSpellEffect(effect)?.damageFormulas;
}

describe('«урона нет» у заклинания (effect.damageFormulas)', () => {
  it('отметка автора переживает открытие и сохранение', () => {
    expect(saveUntouched({ damageFormulas: [] })).toEqual([]);
  });

  it('незаполненный урон не становится «урона нет»', () => {
    expect(saveUntouched({ damageFormulas: null })).toBeUndefined();
    expect(saveUntouched({})).toBeUndefined();
  });

  it('удалённая последняя часть — это «урона нет»', () => {
    const effect = applySpellDamageFormulaParts(
      { ...createEmptySpellEffect(), damageFormulas: [FIREBALL_FORMULA] },
      [],
    );

    expect(isSpellDamageless(effect)).toBe(true);
    expect(normalizeSpellEffect(effect)).toEqual({ damageFormulas: [] });
  });

  it('добавленная, но пустая часть ничего не решает', () => {
    const effect = { ...createEmptySpellEffect(), damageFormulas: ['  '] };

    expect(isSpellDamageless(effect)).toBe(false);
    expect(normalizeSpellEffect(effect)).toBeUndefined();
  });

  it('новое заклинание и старая запись без урона — не заполнены', () => {
    expect(isSpellDamageless(createEmptySpellEffect())).toBe(false);
    expect(normalizeSpellEffect(createEmptySpellEffect())).toBeUndefined();

    const { effect } = normalizeLoadedSpell({ savingThrow: ['DEXTERITY'] });

    expect(isSpellDamageless(effect)).toBe(false);
  });

  it('заполненный урон сохраняется как прежде', () => {
    expect(saveUntouched({ damageFormulas: [FIREBALL_FORMULA] })).toEqual([
      FIREBALL_FORMULA,
    ]);
  });
});
